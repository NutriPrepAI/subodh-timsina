import {categories} from './words.js';
import {settings,newRoom,player,apply,view,GameError} from './supabase/functions/imposter-game/engine.js';
import {API_URL,PUBLIC_KEY} from './config.js';
const app=document.querySelector('#app'),help=document.querySelector('#help'),toastEl=document.querySelector('#toast');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ne=n=>String(n).replace(/\d/g,d=>'०१२३४५६७८९'[Number(d)]);
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
const initial=s=>[...s.trim()][0]?.toUpperCase()||'?';
const categoryName=key=>categories[key]?.name||'सबै विषय';
const categoryIcon=key=>categories[key]?.icon||'🎲';
const names=['','',''];let screen='home',setupMode='create',localNames=[...names],options=settings(),formName='',joinCode=new URLSearchParams(location.search).get('room')?.toUpperCase()||'',error='',busy=false,online=null,session=null,local=null,revealIndex=0,voteIndex=0,cardOpen=false,selected=null,showMyCard=false,pollTimer=null,toastTimer=null,requestSerial=0,connectionWarning=false;
const storeSession=()=>{try{if(session)sessionStorage.setItem('koho-session',JSON.stringify(session));else sessionStorage.removeItem('koho-session')}catch{}};
const showToast=s=>{toastEl.textContent=s;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2500)};
function nav(next){screen=next;error='';busy=false;render();window.scrollTo({top:0,behavior:'instant'})}
function heading(title,desc,back='home'){return `<button class="back" data-act="${back}">‹ पछाडि</button><div class="screen-title"><h2>${title}</h2><p>${desc}</p></div>`;}
function avatar(p,i){return `<span class="avatar a${i%6}">${esc(initial(p.name))}</span>`;}
function btn(text,act,cls='primary',disabled=false){return `<button class="btn ${cls} wide" data-act="${act}" ${disabled?'disabled':''}>${text}</button>`;}
function alert(){return error?`<p class="error" role="alert">${esc(error)}</p>`:''}
function busyLabel(s){return busy?'<span class="spinner"></span> केही क्षण...':s}
function home(){return `<section class="hero"><div><span class="eyebrow">नेपाली पार्टी खेल</span><h1>को हो<br>इम्पोस्टर<span class="accent">?</span></h1><p class="sub">एउटै शब्द, फरक भूमिका।<br>साथीहरूबीच लुकेको इम्पोस्टर पत्ता लगाउनुहोस्।</p></div><div class="hero-art" aria-hidden="true"><div class="playing-card card-one">✦</div><div class="playing-card card-two">●</div><div class="playing-card card-three">?</div></div></section><h3 class="section-heading">कसरी खेल्ने?</h3><div class="mode-grid"><button class="mode" data-act="localSetup"><span class="mode-icon">📱</span><span class="chev">›</span><strong>एउटै फोनमा</strong><small>साथीहरूलाई पालैपालो फोन दिनुहोस्। इन्टरनेट आवश्यक छैन।</small></button><button class="mode" data-act="onlineSetup"><span class="mode-icon">◎</span><span class="chev">›</span><strong>अनलाइन खेल</strong><small>आफ्नै फोनबाट कोठामा जोडिएर खेल्नुहोस्।</small></button></div><div class="mini-feats"><span class="pill">👥 ३–१२ खेलाडी</span><span class="pill">🎲 २५०+ नेपाली शब्द</span><span class="pill">🔒 गोप्य भूमिका</span></div>`;}
function configForm(opt, disabled=false){
 const cats=[['mix',{name:'सबै विषय',icon:'🎲'}],...Object.entries(categories)];
 return `<div class="label">शब्दको विषय</div><div class="cat-grid">${cats.map(([k,c])=>`<button class="cat ${opt.category===k?'selected':''}" data-act="category" data-key="${k}" ${disabled?'disabled':''}><span>${c.icon}</span><span>${c.name}</span></button>`).join('')}</div><div class="two"><div class="field"><label for="duration">छलफलको समय</label><select id="duration" ${disabled?'disabled':''}>${[60,90,120,180,300].map(n=>`<option value="${n}" ${opt.duration===n?'selected':''}>${n===90?'१.५ मिनेट':ne(n/60)+' मिनेट'}</option>`).join('')}</select></div><div class="field"><label for="imposters">इम्पोस्टर</label><select id="imposters" ${disabled?'disabled':''}><option value="1" ${opt.imposters===1?'selected':''}>१ जना</option><option value="2" ${opt.imposters===2?'selected':''}>२ जना</option></select></div></div>`;
}
function offlineSetup(){return heading('एउटै फोनमा खेल','३ देखि १२ जनाको नाम राख्नुहोस्।')+`<section class="panel"><div class="row spread"><h3>खेलाडीहरू</h3><span class="pill">${ne(localNames.length)} / १२</span></div><div>${localNames.map((n,i)=>`<div class="name-row">${avatar({name:n||ne(i+1)},i)}<input maxlength="24" data-player="${i}" aria-label="खेलाडी ${ne(i+1)}" value="${esc(n)}" placeholder="खेलाडी ${ne(i+1)}">${localNames.length>3?`<button class="remove" data-act="removePlayer" data-i="${i}" aria-label="खेलाडी हटाउनुहोस्">✕</button>`:''}</div>`).join('')}</div><button class="btn secondary wide" data-act="addPlayer" ${localNames.length===12?'disabled':''}>＋ अर्को खेलाडी</button></section><section class="panel"><h3>खेलको सेटिङ</h3>${configForm(options)}</section>${alert()}${btn('खेल सुरु गर्नुहोस्  ›','startLocal')}`;}
function onlineSetup(){return heading('अनलाइन खेल','साथीहरूसँग एउटै कोठामा खेल्नुहोस्।')+`<div class="seg"><button data-act="createTab" class="${setupMode==='create'?'selected':''}">नयाँ कोठा</button><button data-act="joinTab" class="${setupMode==='join'?'selected':''}">कोठामा जोडिनुहोस्</button></div><section class="panel"><div class="field"><label for="playerName">तपाईंको नाम</label><input id="playerName" maxlength="24" autocomplete="nickname" value="${esc(formName)}" placeholder="तपाईंको नाम"></div>${setupMode==='join'?`<div class="field"><label for="joinCode">कोठाको कोड</label><input id="joinCode" maxlength="6" autocapitalize="characters" autocomplete="off" value="${esc(joinCode)}" placeholder="ABC234" style="letter-spacing:.15em;text-transform:uppercase"></div>`:configForm(options)}${alert()}${btn(busyLabel(setupMode==='create'?'कोठा बनाउनुहोस्  ›':'जोडिनुहोस्  ›'),'enterOnline','primary',busy)}</section><p class="help-note center">पासवर्ड वा खाता आवश्यक छैन। कोठाको कोड साथीलाई मात्र पठाउनुहोस्।</p>`;}
function listPlayers(state,mode='normal'){
 return `<div class="player-list">${state.players.map((p,i)=>`<div class="player">${avatar(p,i)}<div class="name">${esc(p.name)}${p.id===state.me?'<span class="me-label">तपाईं</span>':''}<div class="detail">${p.id===state.host?'होस्ट':''}${mode==='ready'?(p.ready?' · तयार':' · पर्खँदै'):mode==='vote'?(p.voted?' · मत दिइयो':' · बाँकी'):''}</div></div>${mode==='score'?'<span class="score">'+ne(p.score)+' अङ्क</span>':mode==='ready'&&p.ready||mode==='vote'&&p.voted?'<span class="check">✓</span>':''}</div>`).join('')}</div>`;
}
function roleCard(role,open){
 if(!open)return `<div class="role-card backside"><div class="big-icon">🔒</div><div class="word">गोप्य कार्ड</div><p>अरू कसैलाई नदेखाउनुहोस्।</p></div>`;
 return `<div class="role-card ${role.imposter?'imposter':''}"><div class="big-icon">${role.imposter?'🕵️':categoryIcon(role.category)}</div><div class="card-label">${role.imposter?'तपाईंको भूमिका':'तपाईंको गोप्य शब्द'}</div><div class="word">${role.imposter?'इम्पोस्टर!':esc(role.word)}</div><p>${role.imposter?'शब्द थाहा छैन। सङ्केत सुनेर आफ्नो भूमिका लुकाउनुहोस्।':'शब्द नभन्नुहोस्। यससँग मिल्ने एउटा सङ्केत दिनुहोस्।'}</p><p class="secret">विषय: ${categoryName(role.category)}</p></div>`;
}
function roleForLocal(p){return {imposter:local.imposters.includes(p.id),word:local.word,category:local.category}}
function localReveal(){
 const p=local.players[revealIndex];
 return `<div class="row spread"><span class="pill">राउन्ड ${ne(local.round)}</span><span class="pill">${ne(revealIndex+1)} / ${ne(local.players.length)}</span></div><div class="progress"><div style="width:${revealIndex/local.players.length*100}%"></div></div><div class="screen-title center"><h2>${esc(p.name)} को पालो</h2><p>${cardOpen?'आफ्नो भूमिका याद गर्नुहोस्।':'फोन केवल यो खेलाडीलाई दिनुहोस्।'}</p></div>${roleCard(roleForLocal(p),cardOpen)}${btn(cardOpen?'बन्द गर्नुहोस् र फोन दिनुहोस्  ›':'मेरो कार्ड देखाउनुहोस्','localRevealAction')}<p class="help-note center">अर्को खेलाडीले अघिल्लो कार्ड हेर्न सक्दैन।</p>`;
}
function clockPanel(state){const seconds=Math.max(0,Math.ceil((state.endsAt-Date.now())/1000));return `<div class="panel timer"><div class="timer-label">छलफलको बाँकी समय</div><div class="clock" id="clock">${formatTime(seconds)}</div><div class="progress"><div id="timerBar" style="width:${Math.min(100,seconds/state.settings.duration*100)}%"></div></div><p>एक–एक गरी आफ्नो सङ्केत दिनुहोस्।<br>शब्द नभन्नुहोस्!</p></div>`;}
function formatTime(sec){return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')}
function voterList(players,me){return `<div class="player-list">${players.filter(p=>p.id!==me).map((p,i)=>`<button class="player vote-card ${selected===p.id?'selected':''}" data-act="selectVote" data-id="${esc(p.id)}">${avatar(p,i)}<span class="name">${esc(p.name)}</span><span class="check">${selected===p.id?'✓':'○'}</span></button>`).join('')}</div>`}
function resultPanel(state){
 const r=state.result;
 return `<div class="result-banner ${r.caught?'':'lost'}"><div class="big-icon">${r.caught?'🎉':'🕵️'}</div><h2>${r.caught?'समूह विजयी!':'इम्पोस्टर विजयी!'}</h2><p>${r.tie?'मत बराबर भयो।':r.caught?'इम्पोस्टर पत्ता लाग्यो!':'इम्पोस्टरले सबैलाई झुक्यायो!'}</p><div class="secret-word">${esc(r.word)}</div><span class="pill">गोप्य शब्द · ${categoryName(r.category)}</span></div><section class="panel"><h3>खेलको परिणाम</h3><div class="player-list">${[...state.players].sort((a,b)=>(r.counts[b.id]||0)-(r.counts[a.id]||0)).map((p,i)=>`<div class="player">${avatar(p,i)}<div class="name">${esc(p.name)} <div class="detail">${r.imposters.includes(p.id)?'<span class="pill hot">इम्पोस्टर</span>':'<span class="pill good">समूह</span>'} ${ne(r.counts[p.id]||0)} मत</div></div><span class="score">${ne(p.score)} अङ्क</span></div>`).join('')}</div></section>`;
}
function offlineGame(){
 if(local.phase==='reveal')return localReveal();
 if(local.phase==='discuss')return `<div class="screen-title center"><span class="eyebrow">राउन्ड ${ne(local.round)}</span><h2>अब छलफल गर्नुहोस्!</h2><p>इम्पोस्टर को हो?</p></div>${clockPanel(local)}${btn('मतदान सुरु गर्नुहोस्  ›','localVoteNow')}`;
 if(local.phase==='vote'){
  const p=local.players[voteIndex];
  return `<div class="row spread"><span class="pill">मतदान</span><span class="pill">${ne(voteIndex+1)} / ${ne(local.players.length)}</span></div><div class="progress"><div style="width:${voteIndex/local.players.length*100}%"></div></div><div class="screen-title center"><h2>${esc(p.name)} को पालो</h2><p>${cardOpen?'कसलाई इम्पोस्टर ठान्नुहुन्छ?':'फोन केवल यो खेलाडीलाई दिनुहोस्।'}</p></div>${cardOpen?voterList(local.players,p.id)+btn('मत पक्का गर्नुहोस्','castLocal','primary',!selected):'<div class="role-card backside"><div class="big-icon">🗳️</div><div class="word">गोप्य मतदान</div></div>'+btn('मेरो मतदान सुरु गर्नुहोस्','openLocalVote')}`;
 }
 if(local.phase==='result')return resultPanel({players:local.players,result:{...local.result,word:local.word,category:local.category,imposters:local.imposters}})+btn('अर्को राउन्ड  ›','nextLocal')+btn('नयाँ खेल','localSetup','secondary');
 return '';
}
function onlineGame(){
 if(!online)return '<div class="loading"><span class="spinner"></span> कोठासँग जोडिँदै...</div>';
 const s=online,host=s.me===s.host,header=`<div class="room-head"><div><small>कोठा कोड · राउन्ड ${ne(s.round)}</small><div class="room-code">${esc(s.code)}</div></div><button class="btn secondary copy" data-act="share">↗ साझेदारी</button></div>`;
 let content='';
 if(s.phase==='lobby'){
  content=`<div class="screen-title"><h2>खेल कोठा</h2><p>कोड साथीहरूसँग साझेदारी गर्नुहोस्।</p></div>${header}<section class="panel"><div class="row spread"><h3>खेलाडीहरू</h3><span class="pill">${ne(s.players.length)} / १२</span></div>${listPlayers(s)}</section><section class="panel"><h3>खेलको सेटिङ</h3>${host?configForm(s.settings,busy):`<p>${categoryIcon(s.settings.category)} ${categoryName(s.settings.category)} · ${ne(s.settings.duration/60)} मिनेट · ${ne(s.settings.imposters)} इम्पोस्टर</p>`}</section>${alert()}${host?btn(busyLabel('खेल सुरु गर्नुहोस्  ›'),'startOnline','primary',busy||s.players.length<(s.settings.imposters===2?6:3))+'<p class="status">कम्तीमा '+ne(s.settings.imposters===2?6:3)+' खेलाडी चाहिन्छ।</p>':'<div class="loading"><span class="spinner"></span> होस्टले खेल सुरु गर्ने प्रतीक्षा...</div>'}${btn('कोठा छोड्नुहोस्','leave','ghost',busy)}`;
 }else if(s.phase==='reveal'){
  content=`<div class="screen-title center"><span class="eyebrow">राउन्ड ${ne(s.round)}</span><h2>आफ्नो गोप्य कार्ड हेर्नुहोस्</h2><p>आफ्नो फोन अरूलाई नदेखाउनुहोस्।</p></div>${roleCard(s.privateCard,cardOpen&&!s.myReady)}${s.myReady?'<p class="status">अरू खेलाडी तयार हुने प्रतीक्षा...</p>':btn(busyLabel(cardOpen?'म तयार छु ✓':'मेरो कार्ड देखाउनुहोस्'),cardOpen?'readyOnline':'openCard','primary',busy)}<section class="panel"><div class="row spread"><h3>तयारी</h3><span class="pill">${ne(s.players.filter(x=>x.ready).length)} / ${ne(s.players.length)}</span></div>${listPlayers(s,'ready')}</section>`;
 }else if(s.phase==='discuss'){
  content=`<div class="screen-title center"><span class="eyebrow">राउन्ड ${ne(s.round)}</span><h2>अब छलफल गर्नुहोस्!</h2><p>इम्पोस्टर को हो?</p></div>${clockPanel(s)}${btn(showMyCard?'मेरो कार्ड लुकाउनुहोस्':'मेरो कार्ड फेरि हेर्नुहोस्','toggleCard','secondary')}${showMyCard?roleCard(s.privateCard,true):''}${host?btn('मतदान सुरु गर्नुहोस्  ›','voteNow','primary',busy):'<p class="status">समय सकिएपछि मतदान सुरु हुन्छ।</p>'}`;
 }else if(s.phase==='vote'){
  content=`<div class="screen-title"><span class="eyebrow">राउन्ड ${ne(s.round)}</span><h2>इम्पोस्टर छान्नुहोस्</h2><p>मत गोप्य रहन्छ। आफूलाई मत दिन मिल्दैन।</p></div>${s.myVote?'<div class="panel center"><h2>✓ मत दिइयो</h2><p>अरू खेलाडीको मत पर्खँदै...</p></div>':voterList(s.players,s.me)+btn(busyLabel('मत पक्का गर्नुहोस्'),'castOnline','primary',!selected||busy)}<section class="panel"><h3>मतदानको अवस्था</h3>${listPlayers(s,'vote')}</section>`;
 }else if(s.phase==='result'){
  content=resultPanel(s)+(host?btn('अर्को राउन्ड  ›','nextOnline','primary',busy)+btn('कोठामा फर्कनुहोस्','lobbyOnline','secondary',busy):'<p class="status">अर्को राउन्डका लागि होस्टको प्रतीक्षा...</p>')+btn('कोठा छोड्नुहोस्','leave','ghost',busy);
 }
 if(host&&['reveal','discuss','vote'].includes(s.phase))content+=btn('राउन्ड रद्द गर्नुहोस्','cancelRound','ghost',busy);
 return (connectionWarning?'<p class="error center">जडान कमजोर छ। पुनः जडान हुँदैछ...</p>':'')+content+(s.phase==='lobby'?'':alert());
}
function render(){
 app.innerHTML=screen==='home'?home():screen==='localSetup'?offlineSetup():screen==='onlineSetup'?onlineSetup():screen==='localGame'?offlineGame():onlineGame();
}
async function api(action,extra={},current=session){
 const response=await fetch(API_URL,{method:'POST',headers:{apikey:PUBLIC_KEY,Authorization:'Bearer '+PUBLIC_KEY,'Content-Type':'application/json'},body:JSON.stringify({action,token:current?.token,code:current?.code,...extra})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(data.error||data.message||'जडान भएन। फेरि प्रयास गर्नुहोस्।'),{status:response.status});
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
 if(!formName.trim()){error='तपाईंको नाम राख्नुहोस्।';render();return}
 if(setupMode==='join'&&!/^[A-Z2-9]{6}$/.test(joinCode)){error='६ अक्षरको कोठा कोड राख्नुहोस्।';render();return}
 busy=true;error='';render();
 const newSession={token:token(),code:setupMode==='join'?joinCode:''};
 try{const data=await api(setupMode,{name:formName,settings:options},newSession);session={...newSession,code:data.code};online=data;storeSession();cardOpen=false;connectionWarning=false;nav('onlineGame');startPolling()}
 catch(e){error=e.message}finally{busy=false;render()}
}
function startLocal(){
 try{
  let trimmed=localNames.map(n=>n.trim());
  if(trimmed.some(n=>!n))throw new Error('सबै खेलाडीको नाम राख्नुहोस्।');
  if(new Set(trimmed.map(n=>n.toLowerCase())).size!==trimmed.length)throw new Error('सबै खेलाडीको नाम फरक हुनुपर्छ।');
  const host=player(trimmed[0],'local0');local=newRoom(host,options);
  trimmed.slice(1).forEach((n,i)=>apply(local,'local'+(i+1),'join',{name:n}));
  apply(local,host.tokenHash,'start');revealIndex=0;voteIndex=0;cardOpen=false;selected=null;nav('localGame');
 }catch(e){error=e.message;render()}
}
function localNext(){apply(local,local.players[0].tokenHash,'next');revealIndex=0;voteIndex=0;cardOpen=false;selected=null;render()}
function localVoteNow(){if(local.phase==='discuss'){apply(local,local.players[0].tokenHash,'voteNow');voteIndex=0;cardOpen=false;selected=null;render()}}
function goHome(){
 if(busy)return;
 if(screen==='onlineGame'&&session){if(!confirm('कोठाबाट बाहिरिनुहुन्छ? पछि यही फोनबाट फेरि जोडिन सक्नुहुन्छ।'))return;clearInterval(pollTimer);online=null;nav('home');return}
 if(screen==='localGame'&&local?.phase!=='result'&&!confirm('अहिलेको खेल छोड्नुहुन्छ?'))return;
 local=null;nav('home');
}
async function share(){
 const url=new URL(location.href);url.search='';url.searchParams.set('room',online.code);
 if(navigator.share){try{await navigator.share({title:'को हो? — नेपाली इम्पोस्टर',text:'कोठा कोड: '+online.code,url:url.href});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(url.href);showToast('कोठाको लिङ्क कपी भयो ✓')}catch{showToast('कोठा कोड: '+online.code)}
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
   case 'cancelRound':if(confirm('यो राउन्ड रद्द गरेर कोठामा फर्कने?'))await onlineAction('cancel');break;
   case 'leave':if(confirm('कोठा छोड्नुहुन्छ?'))await onlineAction('leave');break;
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
