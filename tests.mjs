import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRoom,player,apply,view,advanceClock} from './supabase/functions/imposter-game/engine.js';
import {categories,pickWord} from './words.js';
function room(n=4,imposters=1){
 let r=newRoom(player('Kheladi 1','token0'),{imposters,duration:60,category:'food'});
 for(let i=1;i<n;i++)apply(r,'token'+i,'join',{name:'Kheladi '+(i+1)});
 return r;
}
test('minimum players and host authorization',()=>{
 const r=room(2);assert.throws(()=>apply(r,'token0','start'),/Kamtima/);
 assert.throws(()=>apply(r,'token1','start'),/Host/);
 assert.throws(()=>apply(r,'unknown','state'),/Kheladi/);
});
test('only own role or word is visible; readiness and timer',()=>{
 const r=room();apply(r,'token0','start');assert.equal(r.imposters.length,1);
 for(let i=0;i<r.players.length;i++){let p=r.players[i],v=view(r,'token'+i,'ABC234',1);assert.equal(v.privateCard.word,r.imposters.includes(p.id)?null:r.word);assert.equal(v.privateCard.imposter,r.imposters.includes(p.id));assert.ok(v.players.every(x=>!('tokenHash'in x)&&!('imposter'in x)));assert.equal(v.result,null);apply(r,'token'+i,'ready',{},1000);}
 assert.equal(r.phase,'discuss');assert.equal(r.endsAt,61000);
 assert.equal(advanceClock(r,61000),true);assert.equal(r.phase,'vote');
});
test('host can enter vote after timer expires',()=>{
 let r=room();apply(r,'token0','start');for(let i=0;i<4;i++)apply(r,'token'+i,'ready',{},1000);
 apply(r,'token0','voteNow',{},61001);assert.equal(r.phase,'vote');
});
test('correct voting yields group victory and scores; round restarts',()=>{
 const r=room();apply(r,'token0','start');
 for(let i=0;i<4;i++)apply(r,'token'+i,'ready',{},1000);
 apply(r,'token0','voteNow',{},2000);
 const imp=r.imposters[0];const other=r.players.find(p=>p.id!==imp).id;
 for(let i=0;i<4;i++)apply(r,'token'+i,'vote',{target:r.players[i].id===imp?other:imp});
 assert.equal(r.phase,'result');assert.equal(r.result.caught,true);assert.equal(r.players.filter(p=>p.score===1).length,3);
 const previous=r.word;apply(r,'token0','next');assert.equal(r.round,2);assert.notEqual(r.word,previous);
});
test('vote only once, no self vote, no leaking other selections',()=>{
 const r=room();apply(r,'token0','start');for(let i=0;i<4;i++)apply(r,'token'+i,'ready',{},1000);
 apply(r,'token0','voteNow',{},2000);
 assert.throws(()=>apply(r,'token0','vote',{target:r.players[0].id}));
 apply(r,'token0','vote',{target:r.players[1].id});
 apply(r,'token0','vote',{target:r.players[2].id});
 assert.equal(r.players[0].vote,r.players[1].id);
 assert.equal(view(r,'token1','ABC234',1).myVote,null);
 assert.ok(!('vote' in view(r,'token1','ABC234',1).players[0]));
});
test('tie awards impostor and host transfer on leaving',()=>{
 const r=room();apply(r,'token0','start');for(let i=0;i<4;i++)apply(r,'token'+i,'ready',{},1000);
 apply(r,'token0','voteNow',{},2000);
 for(let i=0;i<4;i++)apply(r,'token'+i,'vote',{target:r.players[(i+1)%4].id});
 assert.equal(r.result.tie,true);assert.equal(r.result.caught,false);assert.equal(r.players.filter(p=>p.score===1).length,1);
 const newHost=r.players[1].id;apply(r,'token0','leave');assert.equal(r.host,newHost);
});
test('two impostors need six players and are distinct',()=>{
 const small=room(5,2);assert.throws(()=>apply(small,'token0','start'));
 const r=room(6,2);apply(r,'token0','start');assert.equal(new Set(r.imposters).size,2);
});
test('all categories have useful word lists',()=>{assert.ok(Object.values(categories).reduce((sum,c)=>sum+c.words.length,0)>=250);for(const key of Object.keys(categories))assert.ok(categories[key].words.includes(pickWord(key).word))});
test('all secret words and category labels use Roman Nepali consistently', async()=>{
 const {categories:serverCategories}=await import('./supabase/functions/imposter-game/words.js');
 assert.deepEqual(serverCategories,categories);
 for(const c of Object.values(categories)){
  assert.match(c.name,/^[A-Za-z ]+$/);
  for(const word of c.words)assert.match(word,/^[A-Za-z0-9 '-]+$/);
 }
 const r=room();apply(r,'token0','start');assert.match(r.word,/^[A-Za-z0-9 '-]+$/);
});
