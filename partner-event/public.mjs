import {metrics,sampleLeaderboard,feetLabel} from './event-model-v13.mjs';
import {PUBLIC_EVENT,createPublicStore} from './public-config.mjs';
const el=id=>document.getElementById(id),text=(id,value)=>el(id).textContent=value;
let store;
function fail(){
 el('welcome').hidden=false;
 for(const id of ['enter','next','finish','restart'])el(id).disabled=true;
 text('load-status','Demo storage is unavailable in this tab. Open the showcase in a new tab to try again.');
 document.documentElement.dataset.eventState='error';
}
function show(){
 const value=store.read(),state=value.state,last=state.attempts.at(-1),m=metrics(state,PUBLIC_EVENT);
 text('remaining',state.finished?0:m.remaining);el('welcome').hidden=!!last||state.finished;
 el('shot-result').hidden=!last;el('completed').hidden=!state.finished;el('enter').disabled=state.finished;el('next').disabled=false;el('finish').disabled=false;
 el('next').hidden=state.finished;el('finish').hidden=state.finished;
 text('enter',value.pending?'Resume attempt':'Enter free demo');text('next',value.pending?'Resume attempt':'Next attempt');
 text('load-status','Ready to play.');
 if(last){text('result-distance',last.ace?'Hole in one!':feetLabel(last.feet));text('result-reason','Attempt '+m.attempts+' · '+last.reason);text('result-contact',last.contact+' · '+last.travelYards.toFixed(1)+' yd total travel')}
 const list=el('attempt-list');list.replaceChildren();
 if(!m.attempts){const li=document.createElement('li');li.className='fine';li.textContent='Your shots will appear here.';list.append(li)}
 state.attempts.forEach((shot,i)=>{const li=document.createElement('li'),left=document.createElement('strong'),right=document.createElement('span');left.textContent='Attempt '+(i+1);right.textContent=(shot.valid?feetLabel(shot.feet)+' · ':'')+shot.reason;li.append(left,right);list.append(li)});
 const board=el('board');board.replaceChildren();
 for(const row of sampleLeaderboard(state,PUBLIC_EVENT)){const tr=document.createElement('tr');if(!row.example)tr.className='you';for(const value of [row.rank,row.name,feetLabel(row.feet)]){const td=document.createElement('td');td.textContent=value;tr.append(td)}board.append(tr)}
 text('board-note',m.best!==null?'Your qualifying result is shown alongside fictional examples.':'No ranked result from this session yet. Four fictional entries shown.');
 if(state.finished){text('completion-title',m.aces?'You made an ace!':m.best===null?'Thanks for playing.':'Your best proximity: '+feetLabel(m.best));text('completion-copy',m.attempts+' of '+PUBLIC_EVENT.attempts+' attempts played · '+m.greens+' green or ace result'+(m.greens===1?'':'s')+'.')}
 document.documentElement.dataset.eventState=state.finished?'finished':last?'result':'ready';
}
function play(){try{store.begin(crypto.randomUUID());el('enter').disabled=true;el('next').disabled=true;location.assign('./play-public.html')}catch{fail()}}
el('enter').onclick=play;el('next').onclick=play;
el('finish').onclick=()=>{try{store.finish();show();el('completed').scrollIntoView({block:'nearest'})}catch{fail()}};
el('restart').onclick=()=>{try{store.reset();show();play()}catch{fail()}};
function initialize(){try{store=createPublicStore(sessionStorage);show()}catch{fail()}}
window.addEventListener('pageshow',initialize);initialize();
