import {createEvent,metrics,sampleLeaderboard,scenario,feetLabel} from './event-model-v13.mjs';
import {createEventStore} from './event-store-v13.mjs';
import {EVENT as DEFAULT_EVENT,configFromSearch,eventHref,eventKey,FORMATS,WINDS,holeFor,holeLabel,conditionsLabel,pinLabel} from './event-config.mjs';
import {qrImage} from './qr-code.mjs';
const el=id=>document.getElementById(id), text=(id,value)=>el(id).textContent=value;
let EVENT=DEFAULT_EVENT,entryUrl,configError=null;
try{EVENT=configFromSearch(location.search);entryUrl=new URL(eventHref(EVENT),location.href).href}catch(e){configError=e}
const formatUsd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const formatInt=new Intl.NumberFormat('en-US');
let store,state=createEvent();
function refresh(){
 const m=metrics(state,EVENT);text('remaining',state.finished?0:m.remaining);text('report-attempts',m.attempts);text('report-greens',m.greens);text('report-aces',m.aces);text('report-best',feetLabel(m.best));
 const list=el('attempt-list');list.replaceChildren();
 if(!state.attempts.length){const li=document.createElement('li');li.textContent='Your shots will appear here.';li.className='fine';list.append(li)}
 state.attempts.forEach((r,i)=>{const li=document.createElement('li'),left=document.createElement('strong'),right=document.createElement('span');left.textContent='Attempt '+(i+1);right.textContent=(r.valid?feetLabel(r.feet)+' · ':'')+r.reason;li.append(left,right);list.append(li)});
 const body=el('board');body.replaceChildren();
 for(const row of sampleLeaderboard(state,EVENT)){const tr=document.createElement('tr');if(!row.example)tr.className='you';for(const value of [row.rank,row.name,feetLabel(row.feet)]){const td=document.createElement('td');td.textContent=value;tr.append(td)}body.append(tr)}
 const ranked=EVENT.format==='ace'?m.aces>0:m.best!==null;
 text('board-note',ranked?'Your qualifying result is shown alongside fictional examples. This is not a real event ranking.':EVENT.format==='ace'?'No ace from this session yet. One fictional example is shown.':'No ranked result from this session yet. Four example entries shown.');
}
function updateProjection(){
 const p=scenario(Object.fromEntries(['participants','contribution','sponsor','costs'].map(id=>[id,el(id).value])),EVENT);
 text('proj-shots',formatInt.format(p.capacity));text('proj-gross',formatUsd.format(p.gross));text('proj-net',formatUsd.format(p.net));
}
for(const id of ['participants','contribution','sponsor','costs']){
 el(id).addEventListener('input',updateProjection);el(id).addEventListener('change',()=>{let n=Number(el(id).value);if(!Number.isFinite(n))n=0;n=Math.min(Number(el(id).max),Math.max(0,n));el(id).value=id==='participants'?Math.floor(n):Math.round(n*100)/100;updateProjection()});
}

function show(){
 const value=store.read();state=value.state;const m=metrics(state,EVENT),last=state.attempts.at(-1);
 refresh();el('welcome').hidden=!!last||state.finished;el('shot-result').hidden=!last;
 el('completed').hidden=!state.finished;el('enter').disabled=state.finished;
 text('enter',value.pending?'Resume attempt':'Enter free demo');
 el('next').hidden=state.finished;el('finish').hidden=state.finished;
 text('next',value.pending?'Resume attempt':'Next attempt');
 if(last){text('result-distance',last.ace?'Hole in one!':last.feet.toFixed(1)+' ft');text('result-reason','Attempt '+m.attempts+' · '+(EVENT.format==='ace'&&last.valid&&!last.ace?'On the green · not an ace':last.reason));text('result-contact',last.contact+' · '+last.travelYards.toFixed(1)+' yd total travel')}
 if(state.finished){
  text('completion-title',m.aces?'You made an ace!':m.best===null?'Thanks for playing.':'Your best proximity: '+feetLabel(m.best));
  text('completion-copy',m.attempts+' of '+EVENT.attempts+' attempts played · '+m.greens+' green or ace result'+(m.greens===1?'':'s')+'. '+(EVENT.format==='ace'&&!m.aces?'No ace recorded.':'Review the example leaderboard.'));
 }
 document.documentElement.dataset.eventState=state.finished?'finished':last?'result':'ready';
}
function fail(){el('welcome').hidden=false;el('enter').disabled=true;el('next').disabled=true;el('finish').disabled=true;text('load-status','Tab-local demo storage is unavailable. Open a new browser tab to try again.');document.documentElement.dataset.eventState='error'}
function play(){
 try{store.begin(crypto.randomUUID());el('enter').disabled=true;el('next').disabled=true;location.assign(eventHref(EVENT,'play-v13.html',''))}catch{fail()}
}
el('enter').addEventListener('click',play);el('next').addEventListener('click',play);
el('finish').addEventListener('click',()=>{try{store.finish();show();el('completed').scrollIntoView({block:'nearest'})}catch{fail()}});
el('restart').addEventListener('click',()=>{try{store.reset();show();play()}catch{fail()}});
function restoreProjection(){
 try{const values=JSON.parse(sessionStorage.getItem('tip.partner-event.projection:'+eventKey(EVENT))||'null');if(values)for(const id of ['participants','contribution','sponsor','costs'])if(Number.isFinite(values[id])&&values[id]>=0&&values[id]<=Number(el(id).max))el(id).value=values[id]}catch{}
}
for(const id of ['participants','contribution','sponsor','costs'])el(id).addEventListener('change',()=>{try{sessionStorage.setItem('tip.partner-event.projection:'+eventKey(EVENT),JSON.stringify(Object.fromEntries(['participants','contribution','sponsor','costs'].map(k=>[k,Number(el(k).value)]))))}catch{}});
function presentConfig(){
 const h=holeFor(EVENT),custom=eventKey(EVENT)!==eventKey(DEFAULT_EVENT);
 if(custom)text('hero-title','One hole. One challenge.');
 document.title=EVENT.name+' | The Irish Par';text('event-name',EVENT.name);
 const credits=[EVENT.organiser&&'Hosted by '+EVENT.organiser,EVENT.cause&&'Supporting '+EVENT.cause,EVENT.sponsor&&'Presented by '+EVENT.sponsor].filter(Boolean).join(' · ');
 text('event-credit',credits);el('event-credit').hidden=!credits;
 text('event-intro-copy','Take '+EVENT.attempts+' virtual tee shot'+(EVENT.attempts===1?'':'s')+' at TIPLinks. '+(EVENT.format==='ace'?'Chase a hole in one.':'Chase the ace — or finish closest to the pin.'));
 text('hero-hole','TIPLinks · '+h.name);text('hero-conditions','Hole '+h.number+' · Par 3 · '+h.yards+' yards');
 text('play-hole',holeLabel(EVENT));text('play-conditions',conditionsLabel(EVENT));
 text('rule-attempts',EVENT.attempts+' free tee shot'+(EVENT.attempts===1?'':'s')+' per demo session.');
 text('rule-conditions','Standard tee · '+pinLabel(EVENT)+' pin · '+WINDS[EVENT.wind]+' · Stimp '+EVENT.stimp+' · '+EVENT.precipitation+' ground.');
 text('rule-scoring',EVENT.format==='ace'?'Only a hole in one ranks. Other proximity is recorded for review.':'Closest valid shot ranks; an ace is 0 ft. Ball must finish on the green or be holed.');
 text('rule-nonrank','Every accepted shot uses one attempt, including water and out of bounds.');
 text('board-title',FORMATS[EVENT.format]+'.');text('attempt-rule',EVENT.format==='ace'?'Only an ace ranks.':'Best valid result counts.');
 text('projection-attempts',EVENT.attempts);text('print-name',EVENT.name);text('print-credits',credits);el('print-credits').hidden=!credits;text('print-hole','TIPLinks · '+holeLabel(EVENT)+' · '+conditionsLabel(EVENT));text('print-attempts',EVENT.attempts+' free virtual golf shot'+(EVENT.attempts===1?'':'s')+' · no installation');
 el('configure-link').href=eventHref(EVENT,'configure.html','');el('dialog-link').href=entryUrl;
 try{const src=qrImage(entryUrl);for(const id of ['entry-qr','dialog-qr','print-qr-image'])el(id).src=src}catch(e){for(const id of ['entry-qr','dialog-qr','print-qr-image'])el(id).hidden=true;el('print-qr').disabled=true;text('entry-status','QR unavailable. Use the entry link.')}
}
const dialog=el('qr-dialog');
el('show-qr').addEventListener('click',()=>dialog.showModal());el('close-qr').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>el('show-qr').focus());el('print-qr').addEventListener('click',()=>{dialog.close();window.print()});
el('copy-link').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(entryUrl);text('entry-status','Event entry link copied.')}catch{ text('entry-status','Open the QR dialog for a direct entry link.')}});

function initialize(){if(configError){fail();text('load-status','Invalid event link. Open Configure your own event to create a new preview.');for(const id of ['show-qr','copy-link'])el(id).disabled=true;el('entry-qr').hidden=true;return}try{store=createEventStore(sessionStorage,EVENT);el('next').disabled=false;el('finish').disabled=false;show()}catch{fail()}restoreProjection();updateProjection()}
window.addEventListener('pageshow',initialize);
if(!configError)presentConfig();
initialize();
