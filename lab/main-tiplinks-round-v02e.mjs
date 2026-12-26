import {currentWeather,setupWeatherControls,weatherTitle} from '../weather/preview.mjs';
import {lockedRoundWeather,noForecast,reviewRequested,launchDayMatches} from '../tiplinks-player/locked-round-weather.mjs';
import {mountTipLinksHeader} from '../tiplinks-player/header.mjs';
import {courseDay,roundPlan,requestedFormat,holeRange} from '../tiplinks-player/round-formats.mjs';
import {holes as approvedHoles} from '../tiplinks-player/scorecard.generated.mjs';
import {createRoundExperience,relativeScore} from '../tiplinks-player/round-session.mjs';
import {renderRoundSummary} from '../tiplinks-player/round-view.mjs';
import {ROUND_SEAL} from '../tiplinks-player/round-persistence-config.mjs';
import {newJournal,appendAccepted,replayJournal,journalSessionId,JOURNAL_KEY} from '../tiplinks-player/round-journal.mjs';
import {store,mountSavedRound} from '../tiplinks-player/round-resume-ui.mjs';
import {newPublicRoundId,isPublicJournal,captureLinksCompletion,reportLinksCompletion} from '../tiplinks-player/daily-touch-v02e.mjs';
import {labData} from './data.generated.mjs';
const connected=/\/connected\/(?:index\.html)?$/.test(location.pathname);
const opening=/\/tiplinks-round\/(?:index\.html)?$/.test(location.pathname);
let buildConnectedView,tiplinksPlan,tiplinksFlagMount,flagIdentity;
import {createLabCatalog,ENGINE} from '../construction/provider-valentia.mjs';
import {createRenderer,makeAtlas,createRound,Controls,Physics,Execution,ClubLie,ShortGame,ShotHUD,ViewControls,Wind,canPlayShortShot,estimateShortCarry,fullBag} from '../engine/releases/0.1.0/index.mjs';
import {swingClock,fitPull,wrapHeading,frameClock} from '../gameplay/swing.mjs';
import {puttingRead,landingRead,caddieMessage,patchmanDistances,patchmanShotDetail,greenGridRegion} from '../gameplay/reads.mjs';
import {nextShotRead,shotGreenGrid,nearGreenEdge} from '../gameplay/green-guidance-v1.mjs';
import {coastalFlyoverCamera} from '../tiplinks/estate-vegetation-cluster-v10.mjs';
import {flyoverPath,flyoverCamera,puttingGreenCamera,shotViewCamera} from '../gameplay/cameras.mjs';
const playerHeader=mountTipLinksHeader(document.querySelector('#header'));
const el=id=>document.getElementById(id),text=(id,v)=>el(id).textContent=v;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),bearing=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x),yards=m=>Math.round(m/.9144),feet=m=>(m/.3048).toFixed(1);
let catalog,selected,active,renderer,canvas,atlas,gridRegion,current,readRound,wind,heading=0,charge=0,swing,drag,turnDrag,keyStarted,keyOverdrive=false,animationId,generation=0,animating=false,contextLost=false,lastSetup,shotCount=0,view='shot',tour,anchor,facePulse,trajectory=[],mapTrail=[],orangeTrail=false,clockTick=0,lastClock=0,lastRender=0,lastMapRender=0,shotCameraState=null,shotCameraTime=0;
let format=requestedFormat(location.search),planDay=courseDay(),plan=format?roundPlan(format,planDay,approvedHoles):null;
let roundExperience=null,checkpoint=null,restoring=false,savedPanel,roundPublic=false,dailyTouchAdmission;
const resumeRequested=new URLSearchParams(location.search).getAll('resume').length===1&&new URLSearchParams(location.search).get('resume')==='1';
const developerReview=reviewRequested(location.search)&&!resumeRequested;
document.body.dataset.reviewMode=String(developerReview);
function directHelp(message){
 text('setup-status',message);el('direct-round-help').hidden=false;
 document.documentElement.dataset.labState='ready';
}
async function launchDailyRound(){
 if(savedPanel.info.kind!=='empty'){directHelp('Resume or discard your saved round before starting another.');return}
 if(resumeRequested){directHelp('There is no saved round to restore.');return}
 if(!launchDayMatches(location.search,planDay)||courseDay()!==planDay){directHelp('The course day has changed. Choose today’s round.');return}
 text('setup-status','Preparing your round with today’s playing conditions…');
 const weather=await lockedRoundWeather(planDay);
 if(courseDay()!==planDay){directHelp('The course day has changed. Choose today’s round.');return}
 if(!weather){directHelp(noForecast);return}
 if(store.read().kind!=='empty'){savedPanel.refresh();directHelp('Resume or discard your saved round before starting another.');return}
 // Same immutable day and validated record as the player homepage.
 startRound(weather,true);
 if(!checkpoint)el('direct-round-help').hidden=false;
}
function paintRound(){renderRoundSummary(roundExperience.state())}
function showRoundResults(){
 if(!roundExperience?.state().complete||animating)return;
 let notice='Round results are not posted or kept as a history.';
 if(checkpoint){try{store.remove(checkpoint.raw);checkpoint=null}catch{notice='Results are ready. The saved round could not be cleared; check it from the homepage.'}}
 cleanup();playerHeader.setSessionActive(false);el('setup').hidden=true;el('game').hidden=true;el('round-recovery').hidden=true;el('round-finished').hidden=false;paintRound();text('round-result-note',notice);
 document.documentElement.dataset.labState='round-complete';window.scrollTo(0,0);el('round-finished-title').focus({preventScroll:true});
}
function recoverRound(message){
 cleanup();roundExperience?.cancelOpening();restoring=false;el('setup').hidden=true;el('game').hidden=true;el('round-recovery').hidden=false;
 text('round-recovery-status',message+' Resume from the last verified device checkpoint, or return to TIPLinks.');
 text('round-retry','Resume saved round');el('round-retry').hidden=false;el('round-abandon').hidden=false;el('round-retry').focus();
 document.documentElement.dataset.labState='error';
}
function leaveRound(){
 cleanup();roundExperience=null;checkpoint=null;restoring=false;playerHeader.setSessionActive(false);location.href='../tiplinks-estate-vegetation/';
}
function discardActive(){
 if(!checkpoint||!confirm('Discard this round? Its saved progress cannot be recovered.'))return;
 try{store.remove(checkpoint.raw);leaveRound()}catch(e){recoverRound('This round could not be discarded: '+e.message)}
}
function startRound(weather,publicLaunch=false){
 try{
  const info=store.read();
  if(info.kind!=='empty')throw Error(info.kind==='unavailable'?'Device storage is unavailable. Use Practice to play without saving.':'A saved round already exists. Resume or discard it first.');
  const journal=newJournal(format,planDay,weather,approvedHoles,ROUND_SEAL,publicLaunch&&!developerReview&&weather.source==='Met Éireann'?{id:newPublicRoundId()}:{});
  const experience=createRoundExperience(format,planDay,approvedHoles,weather,catalog.list);
  checkpoint=store.write(null,journal);roundPublic=isPublicJournal(checkpoint.value);roundExperience=experience;
  paintRound();void start(roundExperience.nextConfig());
 }catch(e){
  savedPanel?.refresh();const status=el('round-finished').hidden?'setup-status':'round-result-note';text(status,'Could not start: '+e.message);
 }
}
async function resumeSavedRound(){
 if(restoring)return;
 const info=store.read();
 if(info.kind!=='valid'){recoverRound('No compatible saved round is available.');return}
 if(info.value.format!==format){recoverRound('A different round is saved. Return to TIPLinks to resume it.');return}
 restoring=true;cleanup();const epoch=generation;playerHeader.setSessionActive(true);
 el('setup').hidden=true;el('game').hidden=true;el('round-finished').hidden=true;el('round-recovery').hidden=false;el('round-retry').hidden=true;el('round-abandon').hidden=false;
 text('round-recovery-status','Restoring and verifying your saved round…');
 try{
  checkpoint=store.write(info.raw,info.value);
  format=checkpoint.value.format;planDay=checkpoint.value.day;plan=roundPlan(format,planDay,approvedHoles);
  const isCurrent=()=>{if(epoch!==generation)return false;try{store.assertOwned(checkpoint.raw);return true}catch{return false}};
  const restored=await replayJournal(checkpoint.value,approvedHoles,ROUND_SEAL,catalog,{isCurrent,onProgress:n=>text('round-recovery-status','Verifying Hole '+n+'…')});
  if(!isCurrent())throw Error('The saved round changed during restoration');
  roundExperience=restored.experience;roundPublic=isPublicJournal(checkpoint.value);restoring=false;
  if(roundExperience.state().complete){showRoundResults();return}
  await start(roundExperience.nextConfig(),restored.candidate);
 }catch(e){if(epoch===generation)recoverRound('Could not restore: '+e.message)}
}
function persistShot(cmd,after,before,completedAt,directUserAction){
 const prior=checkpoint;
 const next=appendAccepted(checkpoint.value,cmd,after,approvedHoles,ROUND_SEAL);
 checkpoint=store.write(checkpoint.raw,next);
 if(completedAt)try{
  const facts=captureLinksCompletion({prior,saved:checkpoint,before,after,cmd,candidate:active,plan:roundExperience.plan,admission:dailyTouchAdmission,store,holes:approvedHoles,seal:ROUND_SEAL,completedAt,directUserAction,developerReview});
  if(facts)void reportLinksCompletion(facts);
 }catch{/* The golf checkpoint is already saved; reporting is best effort. */}
}
function ensureOwnership(){
 try{if(!checkpoint)throw Error('No saved checkpoint');store.assertOwned(checkpoint.raw);return true}
 catch(e){recoverRound('Your saved round is no longer controlled by this tab.');return false}
}
function checkOtherTab(){if(checkpoint&&(active||restoring)){try{store.assertOwned(checkpoint.raw)}catch{recoverRound('The saved round changed in another tab.')}}}
window.addEventListener('storage',e=>{if(e.key===JOURNAL_KEY||e.key===null)checkOtherTab()});
window.addEventListener('pageshow',checkOtherTab);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function drawPlan(canvas,g,marker=null,ball=null){const w=canvas.clientWidth||300,h=canvas.clientHeight||110,dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.fillStyle=g.palette.rough;ctx.fillRect(0,0,w,h);const b=g.bounds,s=Math.min((w-12)/(b.maxX-b.minX),(h-12)/(b.maxZ-b.minZ)),ox=(w-s*(b.maxX-b.minX))/2,oz=(h-s*(b.maxZ-b.minZ))/2,px=x=>ox+(x-b.minX)*s,pz=z=>oz+(z-b.minZ)*s;
 const shape=(ring,color)=>{ctx.beginPath();ring.forEach(([x,z],i)=>i?ctx.lineTo(px(x),pz(z)):ctx.moveTo(px(x),pz(z)));ctx.closePath();ctx.fillStyle=color;ctx.fill()};
 for(const key of ['fairway','surround','tee','water','green','sand','outOfBounds'])for(const ring of g.surfaces[key])shape(ring,key==='outOfBounds'?'#aeb1aa':g.palette[key]);
 for(const p of g.paths){ctx.strokeStyle='#c1b7a4';ctx.lineWidth=Math.max(1,p.width*s);ctx.beginPath();p.points.forEach(([x,z],i)=>i?ctx.lineTo(px(x),pz(z)):ctx.moveTo(px(x),pz(z)));ctx.stroke()}
 for(const t of g.trees){ctx.fillStyle='#234d30';ctx.beginPath();ctx.arc(px(t.x),pz(t.z),Math.max(2,t.height*.28*s),0,Math.PI*2);ctx.fill()}
 for(const p of [marker,ball])if(p){ctx.fillStyle=p===marker?'#fff4c4':'#fff';ctx.strokeStyle='#073e28';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(px(p.x),pz(p.z),4,0,Math.PI*2);ctx.fill();ctx.stroke()}
}
function option(select,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o)}
function choose(slug){selected=catalog.list.find(x=>x.slug===slug);if(!selected)throw Error('Unknown hole');el('configuration').hidden=false;text('configuration-title',selected.name+' · Par '+selected.par);el('tee').replaceChildren();el('pin').replaceChildren();for(const t of selected.tees)option(el('tee'),t.teeId,t.name+' · '+t.yardage+' yds');for(const p of selected.pins)option(el('pin'),p.pinId,p.name);el('pin').value='centre';el('holes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.slug===slug)));drawSetupPlan()}
function drawSetupPlan(){if(selected){const p=selected.pins.find(p=>p.pinId===el('pin').value);drawPlan(el('setup-plan'),catalog.overview(selected.slug),p?.position)}}
function selectCards(){for(const entry of catalog.list){const b=document.createElement('button');b.type='button';b.className='hole-choice';b.dataset.slug=entry.slug;b.setAttribute('aria-pressed','false');const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');const label=document.createElement('span');label.textContent=entry.name.replace(/^TIPLinks — /,'');b.setAttribute('aria-label',entry.name+' · Par '+entry.par+' · '+entry.tees[0].yardage+' yards');const sub=document.createElement('small');sub.textContent='Par '+entry.par+' · '+entry.tees[0].yardage+' yds';label.append(sub);b.append(cv,label);b.addEventListener('click',()=>choose(entry.slug));el('holes').append(b);drawPlan(cv,catalog.overview(entry.slug),entry.pins.find(p=>p.pinId==='centre').position)}}
// General-purpose presentation/controller; no hole slug, geometry coordinates,
// gameplay calibration or official play policy is hard-coded in the player.
const club=()=>el('club').value, type=()=>el('shot-type').value;
const pin=()=>active.slot.pinPosition, ball=()=>current.round.ball;
const distance=()=>Math.hypot(pin().x-ball().x,pin().z-ball().z);
const lie=()=>readRound.getLie();
const putting=()=>club()==='Putter', overdrive=()=>active.setup.allowDriverOverdrive&&Execution.canDriverOverdrive(club(),lie().id)&&!type();
const ready=()=>!!active&&!!renderer&&!animating&&!contextLost&&!current.complete&&view==='shot';
const busy=()=>!!swing||!!turnDrag||keyStarted!==undefined;
const terrainNames={tee:'Tee',fairway:'Fairway',rough:'Rough',green:'Green',sand:'Bunker',surround:'Fringe',path:'Path'};
const marker=(id,point)=>{const node=el(id);node.hidden=!point;if(point){node.style.left=point.x+'px';node.style.top=point.y+'px'}};
const relative=n=>n===0?'E':(n>0?'+':'')+n;
for(const name of fullBag)option(el('club'),name,name==='Putter'?name:name+' · '+Physics.clubs[name].carry+' yd');
function refreshRound(){
 readRound=createRound(active.course,{...active.setup,windTick:current.round.windTick});
 Object.assign(readRound.state,structuredClone(current.round));clockTick=current.round.windTick;lastClock=performance.now();
}
function startHeading(face=false){
 heading=bearing(ball(),face?pin():active.course.aimTarget(ball()));
}
function recommend(){
 el('club').value=ClubLie.recommendClub(distance()/.9144,lie(),fullBag);
 el('shot-type').value='';updateControls();
}
function updateWind(tick=clockTick){
 if(!active)return;
 ShotHUD.drawWindIndicator(el('wind-arrow'),el('wind-text'),wind.sample(tick*Physics.stepTime,active.course.bearing??0),heading);
}
function updateHud(){
 if(!active)return;
 const l=lie(),metres=distance(),hint=nextShotRead(active.course,active.geometry,{ball:ball(),pin:pin(),club:club(),shortShot:type(),texasWedge:putting()&&readRound.texasWedgeReady(l),firmness:readRound.settings.firmness,nearGreen:metres<20,lastShot:current.round.history.at(-1)?.metrics});
 text('hud-hole','Hole '+active.slot.localNumber+' · Par '+active.slot.par);
 text('lie',l.teed?'Tee':terrainNames[l.surface]??l.surface);text('distance','Pin '+(metres<27?feet(metres)+' ft':yards(metres)+' yd'));
 const score=relativeScore(roundExperience.state().relative);text('score-value',score);el('score-label').setAttribute('aria-label','Round score through completed holes: '+score);
 text('caddie-read',hint);el('caddie-read').hidden=!hint||animating||current.complete;
 text('strokes',current.round.strokes);el('stroke-label').lastChild.textContent=' '+(current.round.strokes===1?'stroke':'strokes')+(current.round.penalties?' · '+current.round.penalties+' penalty':'');
 text('diagnostics','Geometry '+active.geometry.geometryRevision+' · '+active.pkg.manifest.packageVersion+' · '+ENGINE.buildId+' · '+current.revision+' accepted shots · '+active.conditions.snapshot.windModel.id);
 updateWind();
}
function updateControls(){
 if(!active)return;
 const l=lie(),name=club(),near=canPlayShortShot(name,l,ball(),pin(),true),available=near&&ShortGame.chipTypes.some(t=>!ShortGame.chipUnavailable(t,name,l)),disabled=!ready()||busy();
 for(const o of el('shot-type').options)if(o.value)o.disabled=!available||!!ShortGame.chipUnavailable(o.value,name,l);
 if(el('shot-type').selectedOptions[0]?.disabled||!available)el('shot-type').value='';
 el('shot-type-control').hidden=!available;
 const putter=el('club').querySelector('option[value=Putter]');putter.textContent=readRound.texasWedgeReady(l)?'Texas Wedge':'Putter';
 const risk=ClubLie.clubLie(name,l).note;text('club-risk',risk);el('club-risk').hidden=!risk||animating;
 for(const id of ['club','shot-type','face-pin','flyover','green-view','plan-view','manual','contact','test-power','manual-strike'])el(id).disabled=disabled;
 el('reset').disabled=animating;
 el('flyover').textContent=distance()<20?'Green view':'Flyover';
 el('green-view').hidden=!(active.slot.par===3&&l.teed);
 el('last-shot-toggle').hidden=animating||!current.round.history.length||view!=='shot';
 el('test-power').max=overdrive()?'110':'100';
 updatePower();
}
function updatePower(){
 ShotHUD.updatePowerRail(el,charge);
 // The engine owns the perfect timing window; only expose its full-power
 // state on the rail while a qualifying driver swing is being held.
 el('power').classList.toggle('full-power',!!swing&&ready()&&!type()&&Execution.perfectTimingWindow(club(),charge,lie().id)>0);
 let read='';
 if(active&&ready()&&charge>=.025){
  if(putting())read=readRound.texasWedgeReady(lie())?(Physics.estimateTexasWedge(charge,lie().surface,readRound.settings.wetness)/.9144).toFixed(1)+' yd flat':feet(Physics.estimatePutt(charge,1))+' ft flat';
  else if(type())read=(estimateShortCarry(club(),charge,lie(),type())/.9144).toFixed(1)+' yd carry';
 }
 text('putt-roll',read);
}
function shotRead(now){
 if(!active)return;
 const chip=swing&&ShortGame.chipTiming(type(),charge,lie());
 ShotHUD.drawStrikeMeter(el,!!swing&&!putting()&&ready(),club(),charge,lie().id,swing?.clock(now)??0,!type(),readRound.precisionShot(club(),type()),chip&&{...chip,label:ShortGame.chipProfile(type()).label});
}
function updateMap(b){
 const a=animating?null:{x:b.x+Math.cos(heading)*Math.min(distance(),40),z:b.z+Math.sin(heading)*Math.min(distance(),40)};
 (tiplinksPlan??ShotHUD.drawShotMap)(el('map'),atlas,active.course,{ball:b,trail:mapTrail,orangeTrail,aim:a,targets:[pin()],start:active.slot.teePosition});
}
function hideMarkers(){
 for(const id of ['ball-ring','aim-ring','face-pin-pulse','pull-line','pull-handle','pull-aim'])el(id).hidden=true;
}
function shotGridVisible(b=ball()){return shotGreenGrid(active.geometry,b,animating)}
function render(b=ball(),now=performance.now(),tick=clockTick){
 if(!renderer||contextLost||!active)return;
 lastRender=now;
 if(view==='plan'){flagIdentity?.hide();canvas.dataset.flightTrailPoints='0';drawFullPlan(b);return}
 const course=active.course,p=pin(),isPutt=putting(),near=shotGridVisible(b),gridTime=reduced.matches?0:now;
 let camera;
 if(view==='green'||view==='flyover'){
  const aspect=Math.max(.25,canvas.clientWidth/canvas.clientHeight);
  if(view==='flyover'){
   const progress=reduced.matches?1:clamp((now-tour.start)/tour.duration,0,1);
   camera=coastalFlyoverCamera(active.slot.localNumber,course,tour.path,progress,aspect);
   if(progress===1){view='green';el('stage').dataset.view='green';tour.read=landingRead(b,p,course.ground,{bounds:course.greenBounds,contains:(x,z)=>course.surface(x,z)==='green'});text('green-read-text','Green View · '+Physics.greenSpeedLabel(active.setup.greenSpeed));}
  }else if(tour.near)camera=puttingGreenCamera(b,p,course.ground,aspect,heading);
  else camera=flyoverCamera(course,tour.path,1,aspect);
  canvas.dataset.flightTrailPoints='0';
  renderer.frame({...camera,ball:b,pin:p,time:gridTime,greenGrid:view==='green',gridRegion,puttingView:!!tour.near});
  flagIdentity?.draw(renderer,camera,p,b);hideMarkers();drawSlopes();return;
 }
 camera=shotViewCamera({ball:b,visible:renderer.ballPosition(b),ground:course.ground,heading,putting:isPutt,
  active:animating,previous:shotCameraState,elapsed:(now-shotCameraTime)/1000});
 shotCameraState=camera;shotCameraTime=now;
 const aimDist=isPutt?Math.min(4,distance()):16,aim={x:b.x+Math.cos(heading)*aimDist,z:b.z+Math.sin(heading)*aimDist};
 aim.y=course.ground(aim.x,aim.z);
 // Flight trail is temporary 3D ink; the plan retains its independent shot trace.
 const flightTrail=animating?trajectory:[];
 canvas.dataset.flightTrailPoints=String(flightTrail.length);canvas.dataset.greenGridVisible=String(near&&!animating);
 const opacity=renderer.frame({...camera,ball:b,pin:p,aim:animating?null:{...aim,near:isPutt},trail:flightTrail,orangeTrail,greenGrid:near&&!animating,gridRegion,puttingView:isPutt,time:gridTime,flying:animating});
 flagIdentity?.draw(renderer,camera,p,b);
 // The shot renderer has priority. The miniature plan and wind HUD need
 // only a 10Hz refresh; avoid per-frame DOM projection and large 2D copies.
 if(animating){if(now-lastMapRender>=100){updateMap(b);updateWind(tick);lastMapRender=now}return}
 anchor=ready()?renderer.project({...renderer.ballPosition(b),y:renderer.ballPosition(b).y+.022}):null;
 marker('ball-ring',anchor);el('ball-ring').classList.toggle('grabbed',!!drag);
 const aimPoint=ready()&&opacity>.02?renderer.projectVisible({...aim,y:aim.y+.06}):null;marker('aim-ring',aimPoint);el('aim-ring').style.opacity=String(opacity??1);
 Controls.drawShotPullGuide(el,anchor,drag,renderer,b,heading,Math.min(charge,1),isPutt,canvas);
 if(facePulse&&ready()&&!drag){
  const t=(now-facePulse)/950,pt=t<1?renderer.projectVisible({...p,y:course.ground(p.x,p.z)+.9}):null;
  marker('face-pin-pulse',pt);el('face-pin-pulse').style.opacity=String(Math.max(0,1-t));el('face-pin-pulse').style.transform='translate(-50%,-50%) scale('+(1+Math.min(t,1)*.7)+')';if(t>=1)facePulse=null;
 }else marker('face-pin-pulse',null);
 updateMap(b);lastMapRender=now;
}
function drawFullPlan(b){
 const cv=el('hole-plan'),dpr=Math.min(2,devicePixelRatio||1);
 if(!tiplinksPlan){cv.width=Math.max(1,Math.round(cv.clientWidth*dpr));cv.height=Math.max(1,Math.round(cv.clientHeight*dpr))}
 const target=pin(),aim={x:b.x+Math.cos(heading)*Math.min(45,distance()),z:b.z+Math.sin(heading)*Math.min(45,distance())};
 (tiplinksPlan??ShotHUD.drawShotMap)(cv,atlas,active.course,{ball:b,trail:mapTrail,orangeTrail,aim,targets:[target],start:active.slot.teePosition});
}
function drawSlopes(){
 const layer=el('slope-markers');
 if(view!=='green'||!tour?.read?.slopes.length){layer.hidden=true;return}
 // Green View's camera is stationary. The moving grid is drawn in WebGL;
 // project the unchanged slope labels only when the canvas layout changes.
 const layout=canvas.clientWidth+':'+canvas.clientHeight;
 if(tour.slopeLayout===layout&&!layer.hidden)return;
 tour.slopeLayout=layout;layer.replaceChildren();layer.hidden=false;
 for(const slope of tour.read.slopes){
  const pt=renderer.project({...slope.at,y:slope.at.y+.07});
  if(!pt||pt.x<18||pt.x>canvas.clientWidth-18||pt.y<48||pt.y>canvas.clientHeight-18)continue;
  const node=document.createElement('span');node.className='slope';node.style.left=pt.x+'px';node.style.top=pt.y+'px';node.setAttribute('aria-label',slope.label+' '+slope.degrees+' degrees');
  const end=slope.downhill&&renderer.project({...slope.downhill,y:slope.downhill.y+.07});if(end){const arrow=document.createElement('b');arrow.textContent='➜';arrow.style.transform='rotate('+Math.atan2(end.y-pt.y,end.x-pt.x)+'rad)';node.append(arrow)}
  node.append(slope.degrees+'°');layer.append(node);
 }
}
function cancelSwing(restoreTurn=false){
 if(restoreTurn&&turnDrag)heading=turnDrag.heading;
 swing=null;drag=null;turnDrag=null;keyStarted=undefined;keyOverdrive=false;charge=0;
 el('strike-panel').hidden=true;el('strike-panel').classList.remove('full-power','overdrive');el('ball-ring').classList.remove('grabbed');
 for(const id of ['pull-line','pull-handle','pull-aim'])el(id).hidden=true;
 if(active)updateControls();
}
function closeSummary(restoreFocus=false){
 const wasOpen=!el('shot-summary').hidden;
 el('shot-summary').hidden=true;el('last-shot-toggle').setAttribute('aria-expanded','false');
 if(wasOpen&&restoreFocus&&!el('last-shot-toggle').hidden)el('last-shot-toggle').focus({preventScroll:true});
}
function summary(last){
 closeSummary();const m=last?.metrics,d=patchmanDistances(m);
 for(const [id,key] of [['shot-carry','carry'],['shot-roll','bounceRoll'],['shot-total','total']])text(id,d[key]);
 text('last-shot-distance',m?d.total:'');
 if(m)text('shot-summary-detail',patchmanShotDetail({...m,count:current.revision,startingLie:m.startingLieLabel??terrainNames[m.startingLie],outcome:{out:'Out of bounds · 1 penalty stroke',water:'Water · 1 penalty stroke',holed:'Holed'}[last.outcome]}));
 el('last-shot-toggle').hidden=!m;
}
function setView(next){
 cancelSwing();closeSummary();view=next;el('stage').dataset.view=next;
 el('plan-overlay').hidden=next!=='plan';el('plan-view').setAttribute('aria-pressed',String(next==='plan'));el('green-readout').hidden=!['green','flyover'].includes(next);el('slope-markers').hidden=true;
 if(next==='shot')tour=null;updateControls();render();
}
function openGreen(fly=false){
 if(!ready()||busy())return;
 const course=active.course,b=ball(),p=pin(),near=distance()<20||course.surface(b.x,b.z)==='green',path=near?null:flyoverPath(course,b,{direct:false});
 const read=near?puttingRead(b,p,course.ground,q=>course.surface(q.x,q.z)==='green'):landingRead(b,p,course.ground,{bounds:course.greenBounds,contains:(x,z)=>course.surface(x,z)==='green'});
 tour={path,near,read,start:performance.now(),duration:clamp((path?.length??0)/55,3,10)*1000};
 text('green-read-text',(near?read.summary:'Green View · Contours')+' · '+Physics.greenSpeedLabel(active.setup.greenSpeed));
 setView(fly&&!near?'flyover':'green');el('shot-view').focus({preventScroll:true});
}
function expand(value){
 el('stage').classList.toggle('expanded',value);el('expand-course').setAttribute('aria-pressed',String(value));el('expand-course').setAttribute('aria-label',value?'Exit fullscreen':'Fullscreen');el('expand-course').title=value?'Exit fullscreen':'Fullscreen';document.body.classList.toggle('game-expanded',value);if(active&&renderer)render();
}
function cleanup(){
 generation++;cancelAnimationFrame(animationId);swing=null;drag=null;turnDrag=null;keyStarted=undefined;charge=0;animating=false;contextLost=false;facePulse=null;trajectory=[];mapTrail=[];orangeTrail=false;anchor=null;shotCameraState=null;shotCameraTime=0;lastMapRender=0;view='shot';tour=null;
 const old=el('course-view'),gl=old.dataset.initialized==='true'?old.getContext('webgl'):null,fresh=old.cloneNode(false);
 flagIdentity?.dispose();flagIdentity=null;delete fresh.dataset.initialized;old.replaceWith(fresh);renderer=null;gridRegion=null;gl?.getExtension('WEBGL_lose_context')?.loseContext();expand(false);active=null;
}
function initRenderer(){
 canvas=el('course-view');atlas=makeAtlas(active.course);
 // Reuse a stable region for the engine's raised, cached grid geometry,
 // clipped to the actual playable green rather than its bounding rectangle.
 const course=active.course;
 gridRegion=greenGridRegion(course,pin());
 const scene=connected||opening?buildConnectedView(active,catalog):undefined;
 renderer=createRenderer(canvas,scene?.renderCourse??active.course,scene?makeAtlas(course,scene):atlas,scene,{sky:active.weatherRecord.sky,day:active.weatherRecord.day},{flagColor:active.geometry.flagColor});
 if(opening&&tiplinksFlagMount)flagIdentity=tiplinksFlagMount(canvas,scene);
 canvas.dataset.initialized='true';
 if(scene){canvas.dataset.landscapeLayers=String(scene.layers.length);if(scene.vegetation){canvas.dataset.vegetation='phase-d';canvas.dataset.marram=String(scene.vegetation.stats.marram);canvas.dataset.fescue=String(scene.vegetation.stats.fescue);canvas.dataset.gorse=String(scene.vegetation.stats.nearGorse);}}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(e.target!==el('course-view'))return;contextLost=true;flagIdentity?.hide();animating=false;cancelSwing();document.documentElement.dataset.labState='error';text('shot-status','Graphics context lost. Reset the hole to restart practice.')});
 bindCanvas();
}
function idleFrame(now){
 if(!active||contextLost||animating)return;
 if(document.hidden){lastClock=now;animationId=requestAnimationFrame(idleFrame);return}
 if(view==='shot'&&!current.complete)clockTick=Math.min(current.round.windTick+240*3600*6,clockTick+Math.max(0,now-lastClock)/1000/Physics.stepTime);
 lastClock=now;
 if(keyStarted!==undefined&&swing){charge=swing.setPower(Controls.keyboardPower(now-keyStarted,keyOverdrive&&overdrive()),now);updatePower()}
 shotRead(now);updateWind();
 // The engine computes its slope-flow phase at 50 ms intervals. Keep the
 // stationary Green View and near-green shot grid live at that cadence.
 // Don't animate static reading views for reduced-motion users.
 const movingCue=!!drag||!!turnDrag||!!facePulse||view==='flyover';
 const liveGrid=!reduced.matches&&(view==='green'||(view==='shot'&&shotGridVisible()));
 const interval=movingCue?32:liveGrid?50:!reduced.matches&&view==='shot'?100:Infinity;
 if(now-lastRender>=interval)render(ball(),now);
 animationId=requestAnimationFrame(idleFrame);
}
async function start(config,restoredCandidate=null){
 cleanup();playerHeader.setSessionActive(true);const epoch=generation;el('start').disabled=true;el('round-finished').hidden=true;el('round-recovery').hidden=true;text('setup-status','Preparing the validated hole…');
 try{
  const candidate=restoredCandidate??await catalog.open({...config,sessionId:journalSessionId(checkpoint.value,roundExperience.state().rows[roundExperience.state().completed].number)});if(epoch!==generation)return;store.assertOwned(checkpoint.raw);
  roundExperience.openedHole(candidate);active=candidate;lastSetup=config;current=active.session.snapshot();wind=Wind.createWind(active.setup.windProfile);refreshRound();
  el('setup').hidden=true;el('game').hidden=false;window.scrollTo(0,0);el('result').hidden=true;el('next-hole').hidden=true;el('next-hole').disabled=false;el('controls').hidden=false;el('technical').open=false;el('manual').checked=false;el('manual-controls').hidden=true;el('contact').value='0';text('contact-value','0');el('test-power').value='100';text('test-power-value','100%');
  el('stage').dataset.view='shot';el('plan-overlay').hidden=true;el('green-readout').hidden=true;el('slope-markers').hidden=true;el('strike-panel').hidden=true;el('shot-summary').hidden=true;
  text('hole-title',candidate.pkg.manifest.displayName);text('game-weather',roundExperience.plan.title);el('round-scorecard').open=false;paintRound();initRenderer();startHeading();recommend();updateHud();summary(current.shots.at(-1)?.outcome??null);render();
  text('shot-status',current.revision?'Round resumed · Ball at rest.':'Ready. Pull back from the ball to play your tee shot.');canvas.focus({preventScroll:true});document.documentElement.dataset.labState='playing';lastClock=performance.now();animationId=requestAnimationFrame(idleFrame);
 }catch(e){recoverRound('Could not open the next hole: '+e.message)}
 finally{el('start').disabled=false}
}
function startSwing(now){
 closeSummary();swing=swingClock({club:club(),lie:lie(),shotType:type(),precision:readRound.precisionShot(club(),type()),overdrive:overdrive()},now);
 charge=0;updateControls();
}
function changePower(value,now){if(!swing)return;charge=swing.setPower(value,now);updatePower()}
function previewDrag(e){
 heading=Controls.dragHeading(drag.heading,bearing(ball(),pin()),e.clientX-drag.x);
 drag.depth=Controls.pullDepth(drag,e.clientY);changePower(Controls.ballPullPower(drag,e.clientY,putting(),drag.overdrive&&overdrive()),performance.now());
}
function bindCanvas(){
 canvas.addEventListener('pointerdown',e=>{
  closeSummary();if(!ready()||busy()||e.button>0||e.isPrimary===false)return;
  const rect=canvas.getBoundingClientRect(),viewport=window.visualViewport,vh=viewport?.height??innerHeight;
  const pull=Controls.startBallPull(e,rect,anchor,vh,heading);
  e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  if(!pull){turnDrag={id:e.pointerId,x:e.clientX,heading};updateControls();return;}
  drag=fitPull(pull,Math.min(rect.bottom,(viewport?.offsetTop??0)+vh),overdrive());
  startSwing(performance.now());render();
 });
 canvas.addEventListener('pointermove',e=>{
  if(turnDrag?.id===e.pointerId){e.preventDefault();heading=ViewControls.turnHeading(turnDrag.heading,e.clientX-turnDrag.x);render();return}
  if(drag?.id===e.pointerId){e.preventDefault();previewDrag(e);render()}
 });
 canvas.addEventListener('pointerup',e=>{
  if(turnDrag?.id===e.pointerId){heading=ViewControls.turnHeading(turnDrag.heading,e.clientX-turnDrag.x);turnDrag=null;updateControls();render();return}
  if(drag?.id!==e.pointerId)return;
  previewDrag(e);if(e.clientY-drag.y<8){cancelSwing();render();return}
  const position=swing.position(performance.now()),power=charge;drag=null;shoot(power,position,e.isTrusted);
 });
 for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(turnDrag?.id===e.pointerId||drag?.id===e.pointerId){cancelSwing(true);if(active)render()}});
 canvas.addEventListener('keydown',e=>{
  if(!ready()||drag||turnDrag)return;
  if(e.code==='Space'){
   e.preventDefault();if(keyStarted===undefined){startSwing(performance.now());keyStarted=performance.now();keyOverdrive=e.shiftKey;}
  }else if(e.key==='Shift'&&keyStarted!==undefined)keyOverdrive=true;
  else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();heading+=(e.code==='ArrowLeft'?-1:1)*(putting()?.007:.005);render()}
 });
 canvas.addEventListener('keyup',e=>{
  if(e.key==='Shift'&&keyStarted!==undefined){keyOverdrive=e.shiftKey;if(!keyOverdrive&&charge>1)changePower(1,performance.now())}
  if(e.code==='Space'&&keyStarted!==undefined&&swing){
   e.preventDefault();const now=performance.now();changePower(Controls.keyboardPower(now-keyStarted,keyOverdrive&&e.shiftKey&&overdrive()),now);
   const power=charge,position=swing.position(now);keyStarted=undefined;shoot(power,position,e.isTrusted);
  }
 });
}
function shoot(power,position,directUserAction=false){
 if(roundPublic&&!directUserAction){cancelSwing();return}
 if(!ready()||power<.025){cancelSwing();return}
 if(!ensureOwnership())return;
 const before=current,releaseTick=Math.floor(clamp(clockTick,before.round.windTick,before.round.windTick+240*3600*6));
 const cmd={holeId:before.holeId,club:club(),power,heading:wrapHeading(heading),position,shotType:type(),releaseTick};
 const perfect=Execution.isPerfectOverdrive(cmd.club,power,lie().id,position);
 const perfectNormal=Math.abs(position)<Execution.perfectTimingWindow(cmd.club,power,lie().id),perfectChip=ShortGame.isPerfectChip(type(),power,position,lie());
 cancelSwing();closeSummary();
 try{
  const after=active.session.play(cmd);const completedAt=after.complete?new Date().toISOString():null;persistShot(cmd,after,before,completedAt,directUserAction);const r=active.animationRound(before,cmd);
  cancelAnimationFrame(animationId);animating=true;orangeTrail=perfect;trajectory=[];mapTrail=[{...before.round.ball}];hideMarkers();updateControls();
  if((perfectNormal||perfectChip)&&!reduced.matches)el('power').animate([{boxShadow:'0 0 12px 3px #efd58a'},{boxShadow:'none'}],450);
  text('shot-status',perfect?'Overdrive · Perfect timing.':perfectNormal?'Perfect timing · Ball in play.':perfectChip?'Perfect chip · Ball in play.':power>1?'Overdrive · Ball in play.':'Ball in play…');document.documentElement.dataset.labState='shot';
  animateShot(r,after);
 }catch(e){
  if(active.session.snapshot().revision!==before.revision){recoverRound('The shot could not be saved or displayed. Only the last successfully saved checkpoint will be restored.')}
  else{updateControls();text('shot-status','Shot rejected: '+e.message)}
 }
}
function animateShot(r,expected){
 const epoch=generation;let ticks=0;const clock=frameClock(performance.now(),Physics.stepTime,21600);
 function finish(){
  animating=false;trajectory=[];
  if(JSON.stringify(r.state)!==JSON.stringify(expected.round)){contextLost=true;updateControls();text('shot-status','Engine replay mismatch — reset practice.');document.documentElement.dataset.labState='error';return}
  current=expected;refreshRound();const lastShot=expected.shots.at(-1).outcome;summary(lastShot);
  text('shot-status',lastShot.metrics.contact+' · '+({out:'Out of bounds · One penalty',water:'Water · One penalty',holed:'Holed'}[lastShot.outcome]??'Ball at rest'));
  if(current.complete){
   let state;try{state=roundExperience.recordCompletion(current)}catch(e){recoverRound(e.message);return}paintRound();
   text('result-score',current.round.strokes+(current.round.strokes===1?' stroke · ':' strokes · ')+relative(current.round.strokes-active.slot.par)+' this hole · Round '+relativeScore(state.relative));
   el('result').hidden=false;el('next-hole').hidden=false;text('next-hole',state.complete?'View round results':'Next hole · '+state.rows[state.completed].number);
   text('result-heading',state.complete?'Round complete':'Hole complete');if(el('stage').classList.contains('expanded'))expand(false);el('result').scrollIntoView({block:'nearest'});el('next-hole').focus({preventScroll:true});document.documentElement.dataset.labState='complete';
  }else {startHeading();recommend();document.documentElement.dataset.labState='playing'}
  updateHud();updateControls();render();lastClock=performance.now();animationId=requestAnimationFrame(idleFrame);
 }
 function frame(now){
  if(epoch!==generation||contextLost)return;
  if(document.hidden){clock.pause(now);animationId=requestAnimationFrame(frame);return}
  let budget=reduced.matches?21600:clock.advance(now,lastClock);
  while(budget-->0&&['air','roll','drop'].includes(r.state.ball.mode)&&ticks<21600){
   r.step();ticks++;if(ticks%10===0){
    if(r.state.ball.mode==='air')trajectory.push({...r.state.ball});
    if(trajectory.length>34)trajectory.shift();
   }
   if(ticks%18===0){mapTrail.push({...r.state.ball});if(mapTrail.length>300)mapTrail.shift()}
  }
  if(!['air','roll','drop'].includes(r.state.ball.mode)){finish();return}
  if(ticks>=21600||r.state.windTick>expected.round.windTick+1){animating=false;contextLost=true;updateControls();text('shot-status','Replay exceeded verified duration. Reset hole.');document.documentElement.dataset.labState='error';return}
  render(r.state.ball,now,r.state.windTick);animationId=requestAnimationFrame(frame);
 }
 animationId=requestAnimationFrame(frame);
}
el('start').onclick=()=>{if(!plan||roundExperience||el('start').disabled)return;try{startRound(currentWeather())}catch(e){text('setup-status',e.message)}};
el('leave').onclick=leaveRound;el('round-discard').onclick=discardActive;
el('next-hole').onclick=()=>{if(animating||!current?.complete||!roundExperience||el('next-hole').disabled||!ensureOwnership())return;el('next-hole').disabled=true;if(roundExperience.state().complete){showRoundResults();return}void start(roundExperience.nextConfig())};
el('round-retry').onclick=()=>{if(!el('round-recovery').hidden)void resumeSavedRound()};
new MutationObserver(()=>{if(document.documentElement.dataset.labState==='error'&&roundExperience&&!el('game').hidden)recoverRound('The hole was interrupted.')}).observe(document.documentElement,{attributes:true,attributeFilter:['data-lab-state']});
el('round-abandon').onclick=leaveRound;
el('round-play-again').onclick=()=>{if(roundExperience?.state().complete&&!el('round-finished').hidden)startRound(roundExperience.weather,roundPublic&&!developerReview)};
el('pin').onchange=drawSetupPlan;el('tee').onchange=drawSetupPlan;
el('plan-view').onclick=()=>{if(!ready()||busy())return;setView('plan');el('close-plan').focus({preventScroll:true})};
for(const id of ['close-plan','shot-view'])el(id).onclick=()=>{setView('shot');canvas.focus({preventScroll:true})};
el('face-pin').onclick=()=>{if(!ready()||busy())return;startHeading(true);facePulse=performance.now();updateHud();render()};
el('flyover').onclick=()=>openGreen(true);el('green-view').onclick=()=>openGreen(false);
el('expand-course').onclick=()=>{cancelSwing();expand(!el('stage').classList.contains('expanded'));canvas.focus({preventScroll:true})};
el('club').onchange=()=>{cancelSwing();updateHud();render()};el('shot-type').onchange=()=>{cancelSwing();updateHud();render()};
el('last-shot-toggle').onclick=()=>{
 if(el('last-shot-toggle').hidden)return;
 if(!el('shot-summary').hidden){closeSummary(true);return}
 el('shot-summary').hidden=false;el('last-shot-toggle').setAttribute('aria-expanded','true');
};
el('stage').addEventListener('pointerdown',e=>{
 if(!e.target.closest('#shot-summary,#last-shot-toggle'))closeSummary();
});
el('manual').onchange=()=>{el('manual-controls').hidden=!el('manual').checked;cancelSwing()};el('contact').oninput=()=>text('contact-value',el('contact').value);el('test-power').oninput=()=>text('test-power-value',el('test-power').value+'%');
el('manual-strike').onclick=()=>{if(!el('manual').checked)return;shoot(Controls.shotPower(Number(el('test-power').value)/100,overdrive()),Number(el('contact').value))};
window.addEventListener('keydown',e=>{if(e.code!=='Escape'||!active)return;if(!el('shot-summary').hidden)closeSummary(true);else if(view!=='shot')setView('shot');else if(busy())cancelSwing(true);else if(el('stage').classList.contains('expanded'))expand(false);if(renderer&&!animating)render()});
window.addEventListener('resize',()=>{if(active&&!animating)render();else if(!active)drawSetupPlan()});
window.addEventListener('blur',()=>{if(active&&busy())cancelSwing(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active&&busy())cancelSwing(true);lastClock=performance.now()});
// The connected proof selects only the two sealed packages by pathname.
 // Shared/mobile link decorations are inert; never use query or fragment
 // values to select a course, hole, pin, mode or configuration.
try{if(!opening||!plan)throw Error('Choose a valid round format on the Play TIPLinks page');if(opening){const [{clusterData},world,plan,flags]=await Promise.all([import('../tiplinks/cluster-v38.generated.mjs'),import('../tiplinks/estate-vegetation-cluster-v10.mjs'),import('../tiplinks/plan-v2.mjs'),import('../tiplinks/flag-identity-v1.mjs')]);tiplinksFlagMount=flags.mountFlagIdentity;tiplinksPlan=plan.drawProportionalShotMap;el('plan-overlay').classList.add('true-scale-plan');for(const pkg of clusterData.packages){const src=world.sources.find(s=>s.holeId===pkg.manifest.holes[0]?.holeId);if(!src||pkg.manifest.packageVersion!==src.packageVersion||pkg.manifest.holes[0].geometryRevision!==src.geometryRevision)throw Error('TIPLinks geometry and landscape revisions differ')}buildConnectedView=world.clusterView;dailyTouchAdmission=clusterData;catalog=await createLabCatalog(clusterData)}else if(connected){const [{connectedData},world]=await Promise.all([import('../connected/data.generated.mjs'),import('../connected/world.mjs')]);buildConnectedView=world.connectedView;catalog=await createLabCatalog(connectedData)}else catalog=await createLabCatalog(labData);selectCards();choose('tiplinks-hole-'+plan.start);el('round-preview').hidden=false;text('round-preview-title',plan.title+' · '+holeRange(plan));text('round-preview-detail','Par '+plan.par+' · '+plan.yards.toLocaleString('en-US')+' yards · '+plan.day+' UTC');text('setup-status','Validated · Standard tees · Centre pins');savedPanel=mountSavedRound(el('setup').querySelector('[data-saved-round]'),{showUnavailable:true,onChange:info=>{document.body.dataset.savedBlocked=String(info.kind!=='empty')}});if(resumeRequested&&savedPanel.info.kind==='valid'&&savedPanel.info.value.format===format){await resumeSavedRound()}else if(developerReview){await setupWeatherControls();document.documentElement.dataset.labState='ready'}else await launchDailyRound()}catch(e){text('setup-status','Course validation failed: '+e.message);el('start').disabled=true;document.documentElement.dataset.labState='error'}
