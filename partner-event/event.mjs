import {EVENT,createEvent,metrics,sampleLeaderboard,scenario,feetLabel} from './event-model.mjs';
import {createEventStore} from './event-store.mjs';
const el=id=>document.getElementById(id), text=(id,value)=>el(id).textContent=value;
const entryUrl='https://gavinolearygh.github.io/TIPDailyPlatform/partner-event/index.html?entry=qr#player';
const formatUsd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const formatInt=new Intl.NumberFormat('en-US');
let store,state=createEvent();
function refresh(){
 const m=metrics(state);text('remaining',state.finished?0:m.remaining);text('report-attempts',m.attempts);text('report-greens',m.greens);text('report-aces',m.aces);text('report-best',feetLabel(m.best));
 const list=el('attempt-list');list.replaceChildren();
 if(!state.attempts.length){const li=document.createElement('li');li.textContent='Your shots will appear here.';li.className='fine';list.append(li)}
 state.attempts.forEach((r,i)=>{const li=document.createElement('li'),left=document.createElement('strong'),right=document.createElement('span');left.textContent='Attempt '+(i+1);right.textContent=(r.valid?feetLabel(r.feet)+' · ':'')+r.reason;li.append(left,right);list.append(li)});
 const body=el('board');body.replaceChildren();
 for(const row of sampleLeaderboard(state)){const tr=document.createElement('tr');if(!row.example)tr.className='you';for(const value of [row.rank,row.name,feetLabel(row.feet)]){const td=document.createElement('td');td.textContent=value;tr.append(td)}body.append(tr)}
 text('board-note',m.best===null?'No ranked result from this session yet. Four example entries shown.':'Your best valid shot is shown alongside four fictional examples. This is a comparison preview, not a real event ranking.');
}
function updateProjection(){
 const p=scenario(Object.fromEntries(['participants','contribution','sponsor','costs'].map(id=>[id,el(id).value])));
 text('proj-shots',formatInt.format(p.capacity));text('proj-gross',formatUsd.format(p.gross));text('proj-net',formatUsd.format(p.net));
}
for(const id of ['participants','contribution','sponsor','costs']){
 el(id).addEventListener('input',updateProjection);el(id).addEventListener('change',()=>{let n=Number(el(id).value);if(!Number.isFinite(n))n=0;n=Math.min(Number(el(id).max),Math.max(0,n));el(id).value=id==='participants'?Math.floor(n):Math.round(n*100)/100;updateProjection()});
}

function show(){
 const value=store.read();state=value.state;const m=metrics(state),last=state.attempts.at(-1);
 refresh();el('welcome').hidden=!!last||state.finished;el('shot-result').hidden=!last;
 el('completed').hidden=!state.finished;el('enter').disabled=state.finished;
 text('enter',value.pending?'Resume attempt':'Enter free demo');
 el('next').hidden=state.finished;el('finish').hidden=state.finished;
 text('next',value.pending?'Resume attempt':'Next attempt');
 if(last){text('result-distance',last.ace?'Hole in one!':last.feet.toFixed(1)+' ft');text('result-reason','Attempt '+m.attempts+' · '+last.reason);text('result-contact',last.contact+' · '+last.travelYards.toFixed(1)+' yd total travel')}
 if(state.finished){
  text('completion-title',m.aces?'You made an ace!':m.best===null?'Thanks for playing.':'Your best: '+feetLabel(m.best));
  text('completion-copy',m.attempts+' of '+EVENT.attempts+' attempts played · '+m.greens+' valid result'+(m.greens===1?'':'s')+'. Find your local result on the example leaderboard.');
 }
 document.documentElement.dataset.eventState=state.finished?'finished':last?'result':'ready';
}
function fail(){el('welcome').hidden=false;el('enter').disabled=true;el('next').disabled=true;el('finish').disabled=true;text('load-status','Tab-local demo storage is unavailable. Open a new browser tab to try again.');document.documentElement.dataset.eventState='error'}
function play(){
 try{store.begin(crypto.randomUUID());el('enter').disabled=true;el('next').disabled=true;location.assign('play.html')}catch{fail()}
}
el('enter').addEventListener('click',play);el('next').addEventListener('click',play);
el('finish').addEventListener('click',()=>{try{store.finish();show();el('completed').scrollIntoView({block:'nearest'})}catch{fail()}});
el('restart').addEventListener('click',()=>{try{store.reset();show();play()}catch{fail()}});
function restoreProjection(){
 try{const values=JSON.parse(sessionStorage.getItem('tip.partner-event.projection')||'null');if(values)for(const id of ['participants','contribution','sponsor','costs'])if(Number.isFinite(values[id])&&values[id]>=0&&values[id]<=Number(el(id).max))el(id).value=values[id]}catch{}
}
for(const id of ['participants','contribution','sponsor','costs'])el(id).addEventListener('change',()=>{try{sessionStorage.setItem('tip.partner-event.projection',JSON.stringify(Object.fromEntries(['participants','contribution','sponsor','costs'].map(k=>[k,Number(el(k).value)]))))}catch{}});
const dialog=el('qr-dialog');
el('show-qr').addEventListener('click',()=>dialog.showModal());el('close-qr').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>el('show-qr').focus());el('print-qr').addEventListener('click',()=>{dialog.close();window.print()});
el('copy-link').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(entryUrl);text('entry-status','Event entry link copied.')}catch{ text('entry-status','Open the QR dialog for a direct entry link.')}});

function initialize(){try{store=createEventStore(sessionStorage);el('next').disabled=false;el('finish').disabled=false;show()}catch{fail()}restoreProjection();updateProjection()}
window.addEventListener('pageshow',initialize);
initialize();
