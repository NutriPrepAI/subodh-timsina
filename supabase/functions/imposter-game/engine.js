import {categories, pickWord, shuffle} from './words.js';
export const MAX_PLAYERS=12;
export class GameError extends Error { constructor(message, status=400){super(message);this.status=status} }
const fail=(message,status)=>{throw new GameError(message,status)};
export function settings(input={}) {
  let category=input.category==='mix'||Object.hasOwn(categories,input.category) ? input.category:'mix';
  return {category, duration:[60,90,120,180,300].includes(Number(input.duration))?Number(input.duration):120,imposters:Number(input.imposters)===2?2:1};
}
export function player(name, tokenHash) {
  name=String(name||'').trim();
  if(!name||[...name].length>24||/[\p{Cc}\p{Cf}]/u.test(name))fail('1 dekhi 24 akshar samma ko naam rakhnuhos.');
  return {id:crypto.randomUUID(),name,tokenHash,score:0,ready:false,vote:null};
}
export function newRoom(host, input) {
  return {host:host.id,phase:'lobby',round:0,settings:settings(input),players:[host],word:null,category:null,imposters:[],endsAt:null,result:null};
}
export function member(room, hash) { return room.players.find(p=>p.tokenHash===hash); }
function begin(room) {
  if(room.players.length<3)fail('Kamtima 3 jana kheladi chahinchha.');
  if(room.settings.imposters===2&&room.players.length<6)fail('2 Imposter ko lagi kamtima 6 jana chahinchha.');
  const chosen=pickWord(room.settings.category,room.word);
  room.word=chosen.word;room.category=chosen.category;room.round++;
  room.imposters=shuffle(room.players.map(p=>p.id)).slice(0,room.settings.imposters);
  room.players.forEach(p=>{p.ready=false;p.vote=null});
  room.phase='reveal';room.endsAt=null;room.result=null;
}
function tally(room) {
  const counts={};
  room.players.forEach(p=>{counts[p.id]=0});
  for(const p of room.players)if(p.vote&&p.vote in counts)counts[p.vote]++;
  const ordered=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  const top=ordered[room.imposters.length-1][1],cut=ordered[room.imposters.length]?.[1]??-1;
  const tie=top===cut;
  const accused=ordered.slice(0,room.imposters.length).map(a=>a[0]);
  const caught=!tie&&room.imposters.every(id=>accused.includes(id));
  for(const p of room.players)if(caught?!room.imposters.includes(p.id):room.imposters.includes(p.id))p.score++;
  room.phase='result';room.result={caught,tie,accused:tie?[]:accused,counts};room.endsAt=null;
}
export function advanceClock(room, now=Date.now()){
  if(room.phase==='discuss'&&room.endsAt<=now){room.phase='vote';room.endsAt=null;return true}return false;
}
export function apply(room, hash, action, body={}, now=Date.now()) {
  let p=member(room,hash);
  if(action==='join'){
    if(p)return false;
    if(room.phase!=='lobby')fail('Khel suru bhaisakeko chha.');
    if(room.players.length>=MAX_PLAYERS)fail('Room bharieko chha.');
    let entrant=player(body.name,hash);
    if(room.players.some(q=>q.name.toLocaleLowerCase()===entrant.name.toLocaleLowerCase()))fail('Yo naam prayog bhaisakeko chha.');
    room.players.push(entrant);return true;
  }
  if(!p)fail('Kheladi bhetiyena. Room ma feri join garnuhos.',403);
  const isHost=room.host===p.id;
  const clockChanged=advanceClock(room,now);
  if(action==='state')return clockChanged;
  if(action==='leave'){
    if(room.phase!=='lobby'&&room.phase!=='result')fail('Khel sakiepachi matra room chhodnuhos.');
    room.players=room.players.filter(x=>x.id!==p.id);
    if(isHost)room.host=room.players[0]?.id||null;
    return true;
  }
  if(action==='settings'){
    if(!isHost||room.phase!=='lobby')fail('Yo settings Host le matra badalna sakchha.',403);
    room.settings=settings(body);return true;
  }
  if(action==='start'||action==='next'){
    if(!isHost)fail('Host le matra khel suru garna sakchha.',403);
    if((action==='start'&&room.phase!=='lobby')||(action==='next'&&room.phase!=='result'))fail('Ahile yo garna mildaina.');
    begin(room);return true;
  }
  if(action==='lobby'){
    if(!isHost||room.phase!=='result')fail('Yo kaam Host le matra garna sakchha.',403);
    room.phase='lobby';room.result=null;room.word=null;room.category=null;room.imposters=[];room.endsAt=null;
    room.players.forEach(x=>{x.ready=false;x.vote=null});return true;
  }
  if(action==='ready'){
    if(room.phase!=='reveal')return clockChanged;
    if(p.ready)return clockChanged;
    p.ready=true;
    if(room.players.every(x=>x.ready)){room.phase='discuss';room.endsAt=now+room.settings.duration*1000}
    return true;
  }
  if(action==='voteNow'){
    if(isHost&&clockChanged)return true;
    if(!isHost||room.phase!=='discuss')fail('Host le matra voting suru garna sakchha.',403);
    room.phase='vote';room.endsAt=null;return true;
  }
  if(action==='vote'){
    if(room.phase!=='vote')fail('Ahile voting garna mildaina.');
    const target=String(body.target||'');
    if(target===p.id||!room.players.some(x=>x.id===target))fail('Arko kheladi chhannuhos.');
    if(p.vote)return clockChanged;
    p.vote=target;
    if(room.players.every(x=>x.vote))tally(room);
    return true;
  }
  if(action==='cancel'){
    if(!isHost||!['reveal','discuss','vote'].includes(room.phase))fail('Host le matra yo round rokna sakchha.',403);
    room.phase='lobby';room.word=null;room.category=null;room.imposters=[];room.endsAt=null;room.result=null;
    room.players.forEach(x=>{x.ready=false;x.vote=null});return true;
  }
  fail('Yo kaam garna mildaina.');
}
export function view(room, hash, code, revision) {
  let p=member(room,hash);
  if(!p)fail('Kheladi bhetiyena.',403);
  const playing=['reveal','discuss','vote'].includes(room.phase);
  const result=room.phase==='result';
  return {
    code,revision,phase:room.phase,round:room.round,settings:room.settings,host:room.host,me:p.id,endsAt:room.endsAt,
    players:room.players.map(q=>({id:q.id,name:q.name,score:q.score,ready:q.ready,voted:!!q.vote,...(result?{imposter:room.imposters.includes(q.id)}:{})})),
    myReady:p.ready,myVote:p.vote,
    privateCard:playing?{imposter:room.imposters.includes(p.id),category:room.category,word:room.imposters.includes(p.id)?null:room.word}:null,
    result:result?{...room.result,word:room.word,category:room.category,imposters:room.imposters}:null
  };
}
