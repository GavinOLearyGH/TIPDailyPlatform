import {EVENT,createEvent,recordAttempt,finishEvent,metrics,sampleLeaderboard,scoreShot,scenario,feetLabel} from './event-model.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {data} from '../tiplinks/back-nine-h16-phase-c.generated.mjs';
import {createRenderer,makeAtlas,Physics,Execution,fullBag} from '../engine/releases/0.1.0/index.mjs';
import {shotViewCamera} from '../gameplay/cameras.mjs';
const el=id=>document.getElementById(id), text=(id,value)=>el(id).textContent=value;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const entryUrl='https://gavinolearygh.github.io/TIPDailyPlatform/partner-event/index.html?entry=qr#player';
let state=createEvent(),catalog,active,renderer,atlas,phase='loading',view='3d',trace=[],ball,heading=0,frameId=0,attemptToken=0,timingStart=0,rendererFailed=false;
const formatUsd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const formatInt=new Intl.NumberFormat('en-US');
const clubs=fullBag.filter(c=>c!=='Putter');
for(const c of clubs){const opt=document.createElement('option');opt.value=c;opt.textContent=c+' · '+Physics.clubs[c].carry+' yd';el('club').append(opt)}
el('club').value='6 Iron';el('power').value='95';text('power-label','95%');
function setPhase(value){phase=value;document.documentElement.dataset.eventState=value}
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
function aimHeading(){const p=active.slot.pinPosition,t=active.slot.teePosition;return Math.atan2(p.z-t.z,p.x-t.x)+Number(el('aim').value)*Math.PI/180}
function wrapAngle(h){return Math.atan2(Math.sin(h),Math.cos(h))}
function labels(){text('power-label',el('power').value+'%');const a=Number(el('aim').value);text('aim-label',a===0?'At pin':Math.abs(a)+'° '+(a<0?'left':'right'))}
function readyControls(disabled){for(const id of ['club','power','aim','mode'])el(id).disabled=disabled}
function drawPlan(){
 if(!active||!ball)return;
 const c=el('plan'),w=c.clientWidth||el('course').clientWidth||360,h=c.clientHeight||el('course').clientHeight||260,dpr=Math.min(2,devicePixelRatio||1);
 c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
 const ctx=c.getContext('2d');ctx.scale(dpr,dpr);ctx.fillStyle='#496545';ctx.fillRect(0,0,w,h);const g=active.geometry,b=g.bounds;
 const pad=16,s=Math.min((w-pad*2)/(b.maxX-b.minX),(h-pad*2)/(b.maxZ-b.minZ)),ox=(w-s*(b.maxX-b.minX))/2,oz=(h-s*(b.maxZ-b.minZ))/2,px=x=>ox+(x-b.minX)*s,pz=z=>oz+(z-b.minZ)*s;
 ctx.fillStyle=g.palette.rough;ctx.fillRect(ox,oz,(b.maxX-b.minX)*s,(b.maxZ-b.minZ)*s);
 for(const k of ['fairway','surround','tee','water','green','sand','outOfBounds'])for(const ring of g.surfaces[k]??[]){
  ctx.beginPath();ring.forEach(([x,z],i)=>i?ctx.lineTo(px(x),pz(z)):ctx.moveTo(px(x),pz(z)));ctx.closePath();ctx.fillStyle=k==='outOfBounds'?'#b4b5ab':g.palette[k];ctx.fill();
 }
 const pin=active.slot.pinPosition,tee=active.slot.teePosition;
 const line=(points,color,width,dash=[])=>{if(points.length<2)return;ctx.beginPath();points.forEach((q,i)=>i?ctx.lineTo(px(q.x),pz(q.z)):ctx.moveTo(px(q.x),pz(q.z)));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])};
 if(trace.length)line(trace,'#fff4c9',2);else line([tee,{x:tee.x+Math.cos(heading)*Math.hypot(pin.x-tee.x,pin.z-tee.z),z:tee.z+Math.sin(heading)*Math.hypot(pin.x-tee.x,pin.z-tee.z)}],'#fff4c9',1.5,[5,4]);
 const dot=(p,color,r)=>{ctx.beginPath();ctx.arc(px(p.x),pz(p.z),r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#123c30';ctx.lineWidth=1.5;ctx.stroke()};
 dot(tee,'#e0c98e',5);dot(pin,'#e0c98e',6);dot(ball,'#fff',5);ctx.font='600 12px system-ui';ctx.fillStyle='#fff';ctx.fillText('TEE',px(tee.x)+7,pz(tee.z)-8);ctx.fillText('PIN',px(pin.x)+8,pz(pin.z)-9);
}
function useView(which){view=which;el('course').hidden=which!=='3d';el('plan').hidden=which!=='plan';text('view-label',which==='plan'?'True-scale hole plan':'Tee / shot view');text('toggle-view',which==='plan'?'Tee view':'Hole plan');el('toggle-view').hidden=rendererFailed;render(ball)}
function render(b=ball){
 if(!active||!b)return;
 if(view==='plan'||!renderer){drawPlan();return}
 try{
  const course=active.course,pin=active.slot.pinPosition;
  const camera=shotViewCamera({ball:b,visible:renderer.ballPosition(b),ground:course.ground,heading,putting:false,active:phase==='flying'});
  const aim={x:b.x+Math.cos(heading)*16,z:b.z+Math.sin(heading)*16};aim.y=course.ground(aim.x,aim.z);
  renderer.frame({...camera,ball:b,pin,aim:phase==='ready'||phase==='timing'?aim:null,trail:phase==='flying'?trace.slice(-25):[],time:0,flying:phase==='flying'});
 }catch(e){rendererFailed=true;renderer=null;useView('plan');text('game-status','Hole plan available · 3D graphics unavailable on this device.')}
}
function prepareRenderer(){
 if(rendererFailed){useView('plan');return}
 if(renderer)return;
 try{
  const canvas=el('course');atlas=makeAtlas(active.course);
  renderer=createRenderer(canvas,active.course,atlas,undefined,{sky:'clear',day:'2027-03-14'},{flagColor:active.geometry.flagColor});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();rendererFailed=true;renderer=null;useView('plan');text('game-status','3D unavailable · continue with the hole plan.')},{once:true});
 }catch(e){rendererFailed=true;renderer=null;view='plan'}
 useView(rendererFailed?'plan':'3d');
}
async function newAttempt(){
 if(state.finished||phase==='preparing'||phase==='flying'||phase==='timing')return;
 const token=++attemptToken;cancelAnimationFrame(frameId);setPhase('preparing');el('next').disabled=true;el('welcome').hidden=true;el('game').hidden=false;el('shot-result').hidden=true;el('completed').hidden=true;el('controls').hidden=false;el('shot').disabled=true;readyControls(true);text('game-status','Preparing the same tee and conditions…');
 try{
  const candidate=await catalog.open({...EVENT,sessionId:'partner-event-demo-'+(state.attempts.length+1)});
  if(token!==attemptToken)return;
  active=candidate;ball=active.session.snapshot().round.ball;trace=[];heading=aimHeading();
  setPhase('ready');prepareRenderer();readyControls(false);el('shot').disabled=false;el('next').disabled=false;el('timing').hidden=true;labels();setShotLabel();text('game-status','Attempt '+(state.attempts.length+1)+' of '+EVENT.attempts+' · Choose your shot.');render();el('club').focus({preventScroll:true});
 }catch(e){setPhase('error');el('game').hidden=true;el('welcome').hidden=false;el('enter').disabled=false;text('enter','Retry hole setup');text('load-status','Could not prepare the course. Try again.')}
}
function setShotLabel(){text('shot',el('mode').value==='timed'?'Begin swing':'Take shot')}
function controlsChanged(){labels();if(active&&phase==='ready'){heading=aimHeading();render()}}
for(const id of ['power','aim','club'])el(id).addEventListener('input',controlsChanged);
el('mode').addEventListener('change',setShotLabel);
el('toggle-view').addEventListener('click',()=>{if(!rendererFailed)useView(view==='3d'?'plan':'3d')});
function currentPosition(now){return Execution.strikePosition((now-timingStart)*Execution.strikeRate(Number(el('power').value)/100))}
function timingFrame(now){
 if(phase!=='timing')return;const ctx=el('meter').getContext('2d'),w=el('meter').width,h=el('meter').height,p=currentPosition(now),zone=Execution.executionWindow(el('club').value,Number(el('power').value)/100,'teed');
 ctx.fillStyle='#bb9062';ctx.fillRect(0,0,w,h);ctx.fillStyle='#6e9355';ctx.fillRect(w*(1-zone)/2,0,w*zone,h);ctx.fillStyle='#fff';ctx.fillRect((p+1)*w/2-2,0,4,h);
 frameId=requestAnimationFrame(timingFrame);
}
function activateShot(){
 if(phase==='ready'&&el('mode').value==='timed'){
  setPhase('timing');readyControls(true);el('timing').hidden=false;text('shot','Strike now');text('game-status','Tap Strike when the marker reaches the green.');timingStart=performance.now();frameId=requestAnimationFrame(timingFrame);return;
 }
 if(phase==='ready')takeShot(0);else if(phase==='timing')takeShot(currentPosition(performance.now()));
}
function takeShot(position){
 if(!['ready','timing'].includes(phase)||state.finished)return;
 cancelAnimationFrame(frameId);el('timing').hidden=true;readyControls(true);el('shot').disabled=true;setPhase('flying');text('game-status','Ball in flight…');
 const before=active.session.snapshot(),cmd={holeId:active.slot.holeId,club:el('club').value,power:Number(el('power').value)/100,heading:wrapAngle(aimHeading()),position,shotType:'',releaseTick:0};
 heading=cmd.heading;
 let result,after,frames=[];
 try{
  after=active.session.play(cmd);
  const outcome=after.shots.at(-1).outcome;
  result=scoreShot({outcome,pin:active.slot.pinPosition,surface:active.course.surface(outcome.to.x,outcome.to.z)});
  // Replay the exact same accepted input using the pinned engine; retain
  // actual sampled ball positions rather than inventing a ball trajectory.
  const replay=active.animationRound(before,cmd);frames=[{...replay.state.ball}];let ticks=0;
  while(['air','roll','drop'].includes(replay.state.ball.mode)&&ticks++<21600){replay.step();if(ticks%18===0)frames.push({...replay.state.ball})}
  if(JSON.stringify(replay.state)!==JSON.stringify(after.round))frames=[];
  else frames.push({...replay.state.ball});
 }catch(e){
  setPhase('error');text('game-status','Shot could not be verified. Please retry the attempt.');el('next').disabled=false;el('controls').hidden=true;el('shot-result').hidden=false;text('result-distance','No result');text('result-reason','No attempt recorded.');text('result-contact','');el('next').hidden=false;el('finish').hidden=state.attempts.length===0;return;
 }
 const token=attemptToken,started=performance.now(),duration=reduced.matches?0:Math.min(4500,Math.max(1600,frames.length*22));let last=-1;
 function finish(){
  if(token!==attemptToken||phase!=='flying')return;
  state=recordAttempt(state,result);ball={...after.round.ball};setPhase('result');render();
  el('controls').hidden=true;el('shot-result').hidden=false;el('next').hidden=state.finished;el('next').disabled=false;el('finish').hidden=false;text('finish',state.finished?'View final result':'Finish & see results');
  text('result-distance',result.ace?'Hole in one!':result.feet.toFixed(1)+' ft');text('result-reason',result.reason);text('result-contact',result.contact+' · '+result.travelYards.toFixed(1)+' yd total travel');
  text('game-status',result.reason);refresh();el('shot-result').scrollIntoView({block:'nearest'});el(state.finished?'finish':'next').focus({preventScroll:true});
 }
 function frame(now){
  if(token!==attemptToken||phase!=='flying')return;
  if(!frames.length||duration===0){finish();return}
  const index=Math.max(0,Math.min(frames.length-1,Math.floor((now-started)/duration*(frames.length-1))));
  if(index!==last){for(let j=last+1;j<=index;j++)trace.push({x:frames[j].x,y:frames[j].y,z:frames[j].z});ball=frames[index];last=index;render();}
  if(index===frames.length-1)finish();else frameId=requestAnimationFrame(frame);
 }
 frameId=requestAnimationFrame(frame);
}
function finish(){
 if(!state.attempts.length||!['result','error'].includes(phase))return;
 state=finishEvent(state);setPhase('finished');cancelAnimationFrame(frameId);el('game').hidden=true;el('completed').hidden=false;const m=metrics(state);
 text('completion-title',m.aces?'You made an ace!':m.best===null?'Thanks for playing.':'Your best: '+feetLabel(m.best));
 text('completion-copy',m.attempts+' of '+EVENT.attempts+' attempts played · '+m.greens+' valid result'+(m.greens===1?'':'s')+'. Find your local result on the example leaderboard.');refresh();el('completed').scrollIntoView({block:'nearest'});el('restart').focus({preventScroll:true});
}
el('enter').addEventListener('click',newAttempt);el('next').addEventListener('click',()=>{el('finish').hidden=false;newAttempt()});el('shot').addEventListener('click',activateShot);el('finish').addEventListener('click',finish);
el('restart').addEventListener('click',()=>{state=createEvent();setPhase('ready');el('aim').value='0';el('power').value='95';el('club').value='6 Iron';refresh();newAttempt()});
window.addEventListener('resize',()=>{if(active&&!el('game').hidden)render()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='timing'){cancelAnimationFrame(frameId);setPhase('ready');el('timing').hidden=true;readyControls(false);setShotLabel();text('game-status','Swing paused. Begin again when ready.')}});
const dialog=el('qr-dialog');
el('show-qr').addEventListener('click',()=>dialog.showModal());el('close-qr').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>el('show-qr').focus());el('print-qr').addEventListener('click',()=>{dialog.close();window.print()});
el('copy-link').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(entryUrl);text('entry-status','Event entry link copied.')}catch{ text('entry-status','Open the QR dialog for a direct entry link.')}});
refresh();updateProjection();
try{
 catalog=await createLabCatalog(data);
 if(catalog.list.length!==1||catalog.list[0].slug!==EVENT.slug||catalog.list[0].par!==3||catalog.list[0].tees[0].yardage!==155)throw Error('Event configuration mismatch');
 setPhase('ready');el('enter').disabled=false;text('enter','Enter free demo');text('load-status','Validated original TIPLinks Hole 16 · No signup.');
}catch(e){setPhase('error');text('load-status','Course validation failed. Reload to try again.');text('enter','Course unavailable');}
