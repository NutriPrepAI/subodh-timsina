import {categories} from './words.js';
import {settings,newRoom,player,apply,view,GameError} from './supabase/functions/imposter-game/engine.js';
import {API_URL,PUBLIC_KEY} from './config.js';
const app=document.querySelector('#app'),help=document.querySelector('#help'),toastEl=document.querySelector('#toast');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ne=n=>String(n);
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
const initial=s=>[...s.trim()][0]?.toUpperCase()||'?';
const categoryName=key=>categories[key]?.name||'Sabai bishaya';
const categoryIcon=key=>categories[key]?.icon||'🎲';
const names=['','',''];let screen='home',setupMode='create',localNames=[...names],options=settings(),formName='',joinCode=new URLSearchParams(location.search).get('room')?.toUpperCase()||'',error='',busy=false,online=null,session=null,local=null,revealIndex=0,voteIndex=0,cardOpen=false,selected=null,showMyCard=false,pollTimer=null,toastTimer=null,requestSerial=0,connectionWarning=false;
const storeSession=()=>{try{if(session)sessionStorage.setItem('koho-session',JSON.stringify(session));else sessionStorage.removeItem('koho-session')}catch{}};
const showToast=s=>{toastEl.textContent=s;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2500)};
function nav(next){screen=next;error='';busy=false;render();window.scrollTo({top:0,behavior:'instant'})}
function heading(title,desc,back='home'){return `<button class="back" data-act="${back}">‹ Pachhadi</button><div class="screen-title"><h2>${title}</h2><p>${desc}</p></div>`;}
function avatar(p,i){return `<span class="avatar a${i%6}">${esc(initial(p.name))}</span>`;}
function btn(text,act,cls='primary',disabled=false){return `<button class="btn ${cls} wide" data-act="${act}" ${disabled?'disabled':''}>${text}</button>`;}
function alert(){return error?`<p class="error" role="alert">${esc(error)}</p>`:''}
function busyLabel(s){return busy?'<span class="spinner"></span> Kehi chin...':s}
function home(){return `<section class="hero"><div><span class="eyebrow">Nepali party khel</span><h1>Ko ho<br>Imposter<span class="accent">?</span></h1><p class="sub">Eutai shabda, Farak bhumika.<br>Sathi haru bich lukeko Imposter patta lagaunuhos.</p></div><div class="hero-art" aria-hidden="true"><div class="playing-card card-one">✦</div><div class="playing-card card-two">●</div><div class="playing-card card-three">?</div></div></section><h3 class="section-heading">Kasari khelne?</h3><div class="mode-grid"><button class="mode" data-act="localSetup"><span class="mode-icon">📱</span><span class="chev">›</span><strong>Eutai phone ma</strong><small>Sathi harulai palaipalo phone dinuhos. Internet chahidaina.</small></button><button class="mode" data-act="onlineSetup"><span class="mode-icon">◎</span><span class="chev">›</span><strong>Online khel</strong><small>Afnai phone bata room ma join garera khelnuhos.</small></button></div><div class="mini-feats"><span class="pill">👥 3–12 Kheladi</span><span class="pill">🎲 250+ Nepali shabda</span><span class="pill">🔒 Gopya bhumika</span></div>`;}
function configForm(opt, disabled=false){
 const cats=[['mix',{name:'Sabai bishaya',icon:'🎲'}],...Object.entries(categories)];
 return `<div class="label">Shabda ko bishaya</div><div class="cat-grid">${cats.map(([k,c])=>`<button class="cat ${opt.category===k?'selected':''}" data-act="category" data-key="${k}" ${disabled?'disabled':''}><span>${c.icon}</span><span>${c.name}</span></button>`).join('')}</div><div class="two"><div class="field"><label for="duration">Chhalphal ko samaya</label><select id="duration" ${disabled?'disabled':''}>${[60,90,120,180,300].map(n=>`<option value="${n}" ${opt.duration===n?'selected':''}>${n===90?'1.5 minute':ne(n/60)+' minute'}</option>`).join('')}</select></div><div class="field"><label for="imposters">Imposter</label><select id="imposters" ${disabled?'disabled':''}><option value="1" ${opt.imposters===1?'selected':''}>1 jana</option><option value="2" ${opt.imposters===2?'selected':''}>2 jana</option></select></div></div>`;
}
function offlineSetup(){return heading('Eutai phone ma khel','3 dekhi 12 jana ko naam rakhnuhos.')+`<section class="panel"><div class="row spread"><h3>Kheladi haru</h3><span class="pill">${ne(localNames.length)} / 12</span></div><div>${localNames.map((n,i)=>`<div class="name-row">${avatar({name:n||ne(i+1)},i)}<input maxlength="24" data-player="${i}" aria-label="Kheladi ${ne(i+1)}" value="${esc(n)}" placeholder="Kheladi ${ne(i+1)}">${localNames.length>3?`<button class="remove" data-act="removePlayer" data-i="${i}" aria-label="Kheladi hataunuhos">✕</button>`:''}</div>`).join('')}</div><button class="btn secondary wide" data-act="addPlayer" ${localNames.length===12?'disabled':''}>＋ Arko kheladi</button></section><section class="panel"><h3>Khel ko settings</h3>${configForm(options)}</section>${alert()}${btn('Khel suru garnuhos  ›','startLocal')}`;}
function onlineSetup(){return heading('Online khel','Sathi haru sanga eutai room ma khelnuhos.')+`<div class="seg"><button data-act="createTab" class="${setupMode==='create'?'selected':''}">Naya room</button><button data-act="joinTab" class="${setupMode==='join'?'selected':''}">Room ma join garnuhos</button></div><section class="panel"><div class="field"><label for="playerName">Tapai ko naam</label><input id="playerName" maxlength="24" autocomplete="nickname" value="${esc(formName)}" placeholder="Tapai ko naam"></div>${setupMode==='join'?`<div class="field"><label for="joinCode">Room ko code</label><input id="joinCode" maxlength="6" autocapitalize="characters" autocomplete="off" value="${esc(joinCode)}" placeholder="ABC234" style="letter-spacing:.15em;text-transform:uppercase"></div>`:configForm(options)}${alert()}${btn(busyLabel(setupMode==='create'?'Room banaunuhos  ›':'Join garnuhos  ›'),'enterOnline','primary',busy)}</section><p class="help-note center">Password wa account chahidaina. Room ko code sathi lai matra pathaunuhos.</p>`;}
function listPlayers(state,mode='normal'){
 return `<div class="player-list">${state.players.map((p,i)=>`<div class="player">${avatar(p,i)}<div class="name">${esc(p.name)}${p.id===state.me?'<span class="me-label">Tapai</span>':''}<div class="detail">${p.id===state.host?'Host':''}${mode==='ready'?(p.ready?' · Tayar':' · Parkhandai'):mode==='vote'?(p.voted?' · Vote diyo':' · Baki'):''}</div></div>${mode==='score'?'<span class="score">'+ne(p.score)+' anka</span>':mode==='ready'&&p.ready||mode==='vote'&&p.voted?'<span class="check">✓</span>':''}</div>`).join('')}</div>`;
}
function roleCard(role,open){
 if(!open)return `<div class="role-card backside"><div class="big-icon">🔒</div><div class="word">Gopya card</div><p>Aru kasailai nadekhaunuhos.</p></div>`;
 return `<div class="role-card ${role.imposter?'imposter':''}"><div class="big-icon">${role.imposter?'🕵️':categoryIcon(role.category)}</div><div class="card-label">${role.imposter?'Tapai ko bhumika':'Tapai ko gopya shabda'}</div><div class="word">${role.imposter?'Imposter!':esc(role.word)}</div><p>${role.imposter?'Shabda thaha chhaina. Sanket sunera afno bhumika lukaunuhos.':'Shabda nabhannuhos. Yesanga milne euta sanket dinuhos.'}</p><p class="secret">Bishaya: ${categoryName(role.category)}</p></div>`;
}
function roleForLocal(p){return {imposter:local.imposters.includes(p.id),word:local.word,category:local.category}}
function localReveal(){
 const p=local.players[revealIndex];
 return `<div class="row spread"><span class="pill">Round ${ne(local.round)}</span><span class="pill">${ne(revealIndex+1)} / ${ne(local.players.length)}</span></div><div class="progress"><div style="width:${revealIndex/local.players.length*100}%"></div></div><div class="screen-title center"><h2>${esc(p.name)} ko palo</h2><p>${cardOpen?'Afno bhumika yaad garnuhos.':'Phone yo kheladi lai matra dinuhos.'}</p></div>${roleCard(roleForLocal(p),cardOpen)}${btn(cardOpen?'Banda garnuhos ra phone dinuhos  ›':'Mero card dekhaunuhos','localRevealAction')}<p class="help-note center">Arko kheladi le aghillo card herna sakdaina.</p>`;
}
function clockPanel(state){const seconds=Math.max(0,Math.ceil((state.endsAt-Date.now())/1000));return `<div class="panel timer"><div class="timer-label">Chhalphal ko baki samaya</div><div class="clock" id="clock">${formatTime(seconds)}</div><div class="progress"><div id="timerBar" style="width:${Math.min(100,seconds/state.settings.duration*100)}%"></div></div><p>Ek-ek gari afno sanket dinuhos.<br>Shabda nabhannuhos!</p></div>`;}
function formatTime(sec){return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')}
function voterList(players,me){return `<div class="player-list">${players.filter(p=>p.id!==me).map((p,i)=>`<button class="player vote-card ${selected===p.id?'selected':''}" data-act="selectVote" data-id="${esc(p.id)}">${avatar(p,i)}<span class="name">${esc(p.name)}</span><span class="check">${selected===p.id?'✓':'○'}</span></button>`).join('')}</div>`}
function resultPanel(state){
 const r=state.result;
 return `<div class="result-banner ${r.caught?'':'lost'}"><div class="big-icon">${r.caught?'🎉':'🕵️'}</div><h2>${r.caught?'Samuha le jityo!':'Imposter le jityo!'}</h2><p>${r.tie?'Vote barabari bhayo.':r.caught?'Imposter patta lagyo!':'Imposter le sabailai jhukyayo!'}</p><div class="secret-word">${esc(r.word)}</div><span class="pill">Gopya shabda · ${categoryName(r.category)}</span></div><section class="panel"><h3>Khel ko natija</h3><div class="player-list">${[...state.players].sort((a,b)=>(r.counts[b.id]||0)-(r.counts[a.id]||0)).map((p,i)=>`<div class="player">${avatar(p,i)}<div class="name">${esc(p.name)} <div class="detail">${r.imposters.includes(p.id)?'<span class="pill hot">Imposter</span>':'<span class="pill good">Samuha</span>'} ${ne(r.counts[p.id]||0)} vote</div></div><span class="score">${ne(p.score)} anka</span></div>`).join('')}</div></section>`;
}
function offlineGame(){
 if(local.phase==='reveal')return localReveal();
 if(local.phase==='discuss')return `<div class="screen-title center"><span class="eyebrow">Round ${ne(local.round)}</span><h2>Aba chhalphal garnuhos!</h2><p>Imposter ko ho?</p></div>${clockPanel(local)}${btn('Voting suru garnuhos  ›','localVoteNow')}`;
 if(local.phase==='vote'){
  const p=local.players[voteIndex];
  return `<div class="row spread"><span class="pill">Voting</span><span class="pill">${ne(voteIndex+1)} / ${ne(local.players.length)}</span></div><div class="progress"><div style="width:${voteIndex/local.players.length*100}%"></div></div><div class="screen-title center"><h2>${esc(p.name)} ko palo</h2><p>${cardOpen?'Kaslai Imposter thannuhunchha?':'Phone yo kheladi lai matra dinuhos.'}</p></div>${cardOpen?voterList(local.players,p.id)+btn('Vote pakka garnuhos','castLocal','primary',!selected):'<div class="role-card backside"><div class="big-icon">🗳️</div><div class="word">Gopya voting</div></div>'+btn('Mero voting suru garnuhos','openLocalVote')}`;
 }
 if(local.phase==='result')return resultPanel({players:local.players,result:{...local.result,word:local.word,category:local.category,imposters:local.imposters}})+btn('Arko round  ›','nextLocal')+btn('Naya khel','localSetup','secondary');
 return '';
}
function onlineGame(){
 if(!online)return '<div class="loading"><span class="spinner"></span> Room ma join hudai...</div>';
 const s=online,host=s.me===s.host,header=`<div class="room-head"><div><small>Room code · Round ${ne(s.round)}</small><div class="room-code">${esc(s.code)}</div></div><button class="btn secondary copy" data-act="share">↗ Share</button></div>`;
 let content='';
 if(s.phase==='lobby'){
  content=`<div class="screen-title"><h2>Khel ko room</h2><p>Code sathi haru sanga share garnuhos.</p></div>${header}<section class="panel"><div class="row spread"><h3>Kheladi haru</h3><span class="pill">${ne(s.players.length)} / 12</span></div>${listPlayers(s)}</section><section class="panel"><h3>Khel ko settings</h3>${host?configForm(s.settings,busy):`<p>${categoryIcon(s.settings.category)} ${categoryName(s.settings.category)} · ${ne(s.settings.duration/60)} minute · ${ne(s.settings.imposters)} Imposter</p>`}</section>${alert()}${host?btn(busyLabel('Khel suru garnuhos  ›'),'startOnline','primary',busy||s.players.length<(s.settings.imposters===2?6:3))+'<p class="status">Kamtima '+ne(s.settings.imposters===2?6:3)+' kheladi chahinchha.</p>':'<div class="loading"><span class="spinner"></span> Host le khel suru garne parkhai...</div>'}${btn('Room chhodnuhos','leave','ghost',busy)}`;
 }else if(s.phase==='reveal'){
  content=`<div class="screen-title center"><span class="eyebrow">Round ${ne(s.round)}</span><h2>Afno gopya card hernuhos</h2><p>Afno phone arulai nadekhaunuhos.</p></div>${roleCard(s.privateCard,cardOpen&&!s.myReady)}${s.myReady?'<p class="status">Aru kheladi tayar hune parkhai...</p>':btn(busyLabel(cardOpen?'Ma tayar chhu ✓':'Mero card dekhaunuhos'),cardOpen?'readyOnline':'openCard','primary',busy)}<section class="panel"><div class="row spread"><h3>Tayari</h3><span class="pill">${ne(s.players.filter(x=>x.ready).length)} / ${ne(s.players.length)}</span></div>${listPlayers(s,'ready')}</section>`;
 }else if(s.phase==='discuss'){
  content=`<div class="screen-title center"><span class="eyebrow">Round ${ne(s.round)}</span><h2>Aba chhalphal garnuhos!</h2><p>Imposter ko ho?</p></div>${clockPanel(s)}${btn(showMyCard?'Mero card lukaunuhos':'Mero card feri hernuhos','toggleCard','secondary')}${showMyCard?roleCard(s.privateCard,true):''}${host?btn('Voting suru garnuhos  ›','voteNow','primary',busy):'<p class="status">Samaya sakiepachi voting suru hunchha.</p>'}`;
 }else if(s.phase==='vote'){
  content=`<div class="screen-title"><span class="eyebrow">Round ${ne(s.round)}</span><h2>Imposter chhannuhos</h2><p>Vote gopya rahanchha. Afulai vote dina mildaina.</p></div>${s.myVote?'<div class="panel center"><h2>✓ Vote diyo</h2><p>Aru kheladi ko vote parkhandai...</p></div>':voterList(s.players,s.me)+btn(busyLabel('Vote pakka garnuhos'),'castOnline','primary',!selected||busy)}<section class="panel"><h3>Voting ko awastha</h3>${listPlayers(s,'vote')}</section>`;
 }else if(s.phase==='result'){
  content=resultPanel(s)+(host?btn('Arko round  ›','nextOnline','primary',busy)+btn('Room ma farkinuhos','lobbyOnline','secondary',busy):'<p class="status">Arko round ko lagi Host ko parkhai...</p>')+btn('Room chhodnuhos','leave','ghost',busy);
 }
 if(host&&['reveal','discuss','vote'].includes(s.phase))content+=btn('Round radda garnuhos','cancelRound','ghost',busy);
 return (connectionWarning?'<p class="error center">Connection kamjor chha. Feri jodidai chha...</p>':'')+content+(s.phase==='lobby'?'':alert());
}
function render(){
 app.innerHTML=screen==='home'?home():screen==='localSetup'?offlineSetup():screen==='onlineSetup'?onlineSetup():screen==='localGame'?offlineGame():onlineGame();
}
async function api(action,extra={},current=session){
 const response=await fetch(API_URL,{method:'POST',headers:{apikey:PUBLIC_KEY,Authorization:'Bearer '+PUBLIC_KEY,'Content-Type':'application/json'},body:JSON.stringify({action,token:current?.token,code:current?.code,...extra})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(data.error||data.message||'Connection bhayena. Feri prayas garnuhos.'),{status:response.status});
 return data;
}
function updateOnline(data){
 if(data.left)return;
 const changed=!online||data.revision!==online.revision||data.phase!==online.phase||connectionWarning;
 if(online?.phase!==data.phase){cardOpen=false;selected=null;showMyCard=false}
 if(!online||data.revision>=online.revision)online=data;
 connectionWarning=false;if(changed)render();
}
function startPolling(){
 clearInterval(pollTimer);
 pollTimer=setInterval(async()=>{
  if(screen!=='onlineGame'||!session||busy||document.visibilityState==='hidden')return;
  const current=session;
  try{let data=await api('state',{},current);if(session===current&&screen==='onlineGame')updateOnline(data)}
  catch(e){if(session!==current)return;if([403,404].includes(e.status)){session=null;online=null;storeSession();clearInterval(pollTimer);nav('onlineSetup');error=e.message;render()}else if(!connectionWarning){connectionWarning=true;render()}}
 },2400);
}
async function onlineAction(action,extra={}){
 if(busy||!session)return;busy=true;error='';render();const current=session;
 try{
  const data=await api(action,extra,current);if(session!==current)return;
  if(data.left){session=null;online=null;storeSession();clearInterval(pollTimer);nav('home');return}
  updateOnline(data);
 }catch(e){error=e.message;}
 finally{busy=false;render()}
}
async function enterOnline(){
 if(busy)return;
 if(!formName.trim()){error='Tapai ko naam rakhnuhos.';render();return}
 if(setupMode==='join'&&!/^[A-Z2-9]{6}$/.test(joinCode)){error='6 akshar ko room code rakhnuhos.';render();return}
 busy=true;error='';render();
 const newSession={token:token(),code:setupMode==='join'?joinCode:''};
 try{const data=await api(setupMode,{name:formName,settings:options},newSession);session={...newSession,code:data.code};online=data;storeSession();cardOpen=false;connectionWarning=false;nav('onlineGame');startPolling()}
 catch(e){error=e.message}finally{busy=false;render()}
}
function startLocal(){
 try{
  let trimmed=localNames.map(n=>n.trim());
  if(trimmed.some(n=>!n))throw new Error('Sabai kheladi ko naam rakhnuhos.');
  if(new Set(trimmed.map(n=>n.toLowerCase())).size!==trimmed.length)throw new Error('Sabai kheladi ko naam farak hunuparchha.');
  const host=player(trimmed[0],'local0');local=newRoom(host,options);
  trimmed.slice(1).forEach((n,i)=>apply(local,'local'+(i+1),'join',{name:n}));
  apply(local,host.tokenHash,'start');revealIndex=0;voteIndex=0;cardOpen=false;selected=null;nav('localGame');
 }catch(e){error=e.message;render()}
}
function localNext(){apply(local,local.players[0].tokenHash,'next');revealIndex=0;voteIndex=0;cardOpen=false;selected=null;render()}
function localVoteNow(){if(local.phase==='discuss'){apply(local,local.players[0].tokenHash,'voteNow');voteIndex=0;cardOpen=false;selected=null;render()}}
function goHome(){
 if(busy)return;
 if(screen==='onlineGame'&&session){if(!confirm('Room bata bahirinuhunchha? Pachi yehi phone bata feri join garna saknuhunchha.'))return;clearInterval(pollTimer);online=null;nav('home');return}
 if(screen==='localGame'&&local?.phase!=='result'&&!confirm('Ahile ko khel chhodnuhunchha?'))return;
 local=null;nav('home');
}
async function share(){
 const url=new URL(location.href);url.search='';url.searchParams.set('room',online.code);
 if(navigator.share){try{await navigator.share({title:'Ko ho? — Nepali Imposter',text:'Room code: '+online.code,url:url.href});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(url.href);showToast('Room ko link copy bhayo ✓')}catch{showToast('Room code: '+online.code)}
}
function changeSetting(key,value){
 if(screen==='onlineGame'&&online?.phase==='lobby')onlineAction('settings',{...online.settings,[key]:value});
 else{options=settings({...options,[key]:value});render()}
}
app.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
 const act=el.dataset.act;
 try{
  switch(act){
   case 'home':goHome();break;
   case 'localSetup': local=null; options=settings();nav('localSetup');break;
   case 'onlineSetup':if(session){online=null;nav('onlineGame');try{updateOnline(await api('state'));startPolling()}catch{session=null;storeSession();nav('onlineSetup')}}else nav('onlineSetup');break;
   case 'createTab':setupMode='create';error='';render();break;
   case 'joinTab':setupMode='join';error='';render();break;
   case 'category':changeSetting('category',el.dataset.key);break;
   case 'addPlayer':if(localNames.length<12){localNames.push('');render();app.querySelector('[data-player="'+(localNames.length-1)+'"]')?.focus()}break;
   case 'removePlayer':if(localNames.length>3){localNames.splice(Number(el.dataset.i),1);render()}break;
   case 'startLocal':startLocal();break;
   case 'localRevealAction':if(!cardOpen){cardOpen=true;render()}else{apply(local,local.players[revealIndex].tokenHash,'ready');revealIndex++;cardOpen=false;render()}break;
   case 'localVoteNow':localVoteNow();break;
   case 'openLocalVote':cardOpen=true;render();break;
   case 'selectVote':selected=el.dataset.id;render();break;
   case 'castLocal':apply(local,local.players[voteIndex].tokenHash,'vote',{target:selected});voteIndex++;selected=null;cardOpen=false;render();break;
   case 'nextLocal':localNext();break;
   case 'enterOnline':await enterOnline();break;
   case 'share':await share();break;
   case 'startOnline':await onlineAction('start');break;
   case 'openCard':cardOpen=true;render();break;
   case 'readyOnline':cardOpen=false;await onlineAction('ready');break;
   case 'toggleCard':showMyCard=!showMyCard;render();break;
   case 'voteNow':await onlineAction('voteNow');break;
   case 'castOnline':await onlineAction('vote',{target:selected});break;
   case 'nextOnline':await onlineAction('next');break;
   case 'lobbyOnline':await onlineAction('lobby');break;
   case 'cancelRound':if(confirm('Yo round radda garera room ma farkine?'))await onlineAction('cancel');break;
   case 'leave':if(confirm('Room chhodnuhunchha?'))await onlineAction('leave');break;
  }
 }catch(e){error=e.message;render()}
});
app.addEventListener('input',e=>{const t=e.target;if(t.matches('[data-player]'))localNames[Number(t.dataset.player)]=t.value;else if(t.id==='playerName')formName=t.value;else if(t.id==='joinCode'){joinCode=t.value.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,6);t.value=joinCode}});
app.addEventListener('change',e=>{if(e.target.id==='duration'||e.target.id==='imposters')changeSetting(e.target.id,Number(e.target.value))});
document.querySelector('#brand').addEventListener('click',goHome);
document.querySelector('#helpBtn').addEventListener('click',()=>help.showModal());
help.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>help.close()));
setInterval(()=>{
 const state=screen==='localGame'?local:screen==='onlineGame'?online:null;
 if(state?.phase!=='discuss')return;
 const remaining=Math.max(0,Math.ceil((state.endsAt-Date.now())/1000));
 const c=document.querySelector('#clock'),bar=document.querySelector('#timerBar');if(c){c.textContent=formatTime(remaining);c.classList.toggle('urgent',remaining<=15)}if(bar)bar.style.width=Math.min(100,remaining/state.settings.duration*100)+'%';
 if(remaining===0&&screen==='localGame')localVoteNow();
},250);
if(joinCode){setupMode='join';screen='onlineSetup'}
try{const s=JSON.parse(sessionStorage.getItem('koho-session')||'null');if(s?.token&&s?.code&&(!joinCode||joinCode===s.code)){session=s;screen='onlineGame';api('state').then(data=>{updateOnline(data);startPolling()}).catch(e=>{session=null;storeSession();nav('onlineSetup');error=e.message;render()})}}catch{}
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
