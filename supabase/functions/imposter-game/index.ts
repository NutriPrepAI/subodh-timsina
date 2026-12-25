// Game requests are authenticated by an unguessable player credential. The database
// service key is only used inside this edge function. Never return raw room JSON.
import {newRoom, player, member, apply, view, GameError} from './engine.js';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json; charset=utf-8'}});
const endpoint=Deno.env.get('SUPABASE_URL')+'/rest/v1/imposter_rooms';
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const headers={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json',Prefer:'return=representation'};
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>alphabet[v%32]).join('');
async function digest(token:string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,'0')).join('');
}
async function db(path='',method='GET',data?:unknown) {
  const res=await fetch(endpoint+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data)});
  const json=await res.json().catch(()=>({}));
  if(!res.ok) {console.error('database request failed',res.status,json.code);throw new Error('db');}
  return json;
}
Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return reply({error:'POST only'},405);
  try{
    const text=await req.text();
    if(text.length>10000)return reply({error:'Request dherai lamo bhayo.'},413);
    const b=JSON.parse(text);
    if(b.action==='health')return reply({ok:true});
    if(typeof b.token!=='string'||!/^[0-9a-f]{64}$/i.test(b.token))return reply({error:'Kheladi session valid chhaina.'},400);
    const hash=await digest(b.token);
    if(b.action==='create'){
      const room=newRoom(player(b.name,hash),b.settings);
      // Remove expired rooms in the background, no other project/table is touched.
      await fetch(endpoint+'?expires_at=lt.'+encodeURIComponent(new Date().toISOString()),{method:'DELETE',headers:{...headers,Prefer:'return=minimal'}}).catch(()=>{});
      for(let attempt=0;attempt<5;attempt++){
        const code=makeCode();
        const res=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({code,state:room})});
        if(res.status===409)continue;
        if(!res.ok){console.error('create failed',res.status);throw new Error('db')}
        return reply(view(room,hash,code,0));
      }
      throw new Error('code');
    }
    const code=String(b.code||'').trim().toUpperCase();
    if(!/^[A-Z2-9]{6}$/.test(code))return reply({error:'6 akshar ko code rakhnuhos.'},400);
    for(let attempt=0;attempt<5;attempt++){
      const rows=await db('?code=eq.'+code+'&expires_at=gt.'+encodeURIComponent(new Date().toISOString())+'&select=code,state,revision');
      const row=rows[0];if(!row)return reply({error:'Room bhetiyena wa samaya sakiyo.'},404);
      const room=row.state;
      const modified=apply(room,hash,b.action,b,Date.now());
      if(!modified)return reply(view(room,hash,code,row.revision));
      const rev=Number(row.revision)+1;
      if(!room.players.length){
        const deleted=await db('?code=eq.'+code+'&revision=eq.'+row.revision,'DELETE');
        if(deleted.length)return reply({left:true});continue;
      }
      const updated=await db('?code=eq.'+code+'&revision=eq.'+row.revision,'PATCH',{state:room,revision:rev});
      if(updated.length)return reply(b.action==='leave'?{left:true}:view(room,hash,code,rev));
    }
    return reply({error:'Dherai request aayo. Feri prayas garnuhos.'},409);
  }catch(e){if(e instanceof GameError)return reply({error:e.message},e.status);if(e instanceof SyntaxError)return reply({error:'Request valid chhaina.'},400);console.error('game error',String(e));return reply({error:'Server ma samasya bhayo. Feri prayas garnuhos.'},500);}
});
