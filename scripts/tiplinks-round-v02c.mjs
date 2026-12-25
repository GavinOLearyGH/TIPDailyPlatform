import {copyFile,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {replaceExactly} from './tiplinks-player-preview-v01.mjs';
export const persistenceAddedPaths=['lab/main-tiplinks-round-v02c.mjs','tiplinks-player/round-journal.mjs','tiplinks-player/round-resume-ui.mjs','tiplinks-player/round-persistence.css','tiplinks-player/round-persistence-config.mjs'];
const card='<section class="saved-round" data-saved-round hidden aria-labelledby="saved-round-heading"><h2 id="saved-round-heading">Saved round</h2><p data-saved-status role="status"></p><a class="tip-button tip-button--primary tip-button--block" data-saved-resume hidden href="../tiplinks-play/">Resume round</a><button class="saved-discard" data-saved-discard hidden type="button">Discard saved round</button></section>';
const css='<link rel="stylesheet" href="../tiplinks-player/round-persistence.css">';
export function persistenceController(source){
 const r=(a,b)=>{source=replaceExactly(source,a,b)};
 r("import {renderRoundSummary} from '../tiplinks-player/round-view.mjs';",`import {renderRoundSummary} from '../tiplinks-player/round-view.mjs';
import {ROUND_SEAL} from '../tiplinks-player/round-persistence-config.mjs';
import {newJournal,appendAccepted,replayJournal,journalSessionId,JOURNAL_KEY} from '../tiplinks-player/round-journal.mjs';
import {store,mountSavedRound} from '../tiplinks-player/round-resume-ui.mjs';`);
 r('const format=requestedFormat(location.search),planDay=courseDay(),plan=format?roundPlan(format,planDay,approvedHoles):null;','let format=requestedFormat(location.search),planDay=courseDay(),plan=format?roundPlan(format,planDay,approvedHoles):null;');
 const a=source.indexOf('let roundExperience=null;'),b=source.indexOf("const reduced=matchMedia",a);
 if(a<0||b<a)throw Error('Round lifecycle hooks changed');
 source=source.slice(0,a)+`let roundExperience=null,checkpoint=null,restoring=false,savedPanel;
const resumeRequested=new URLSearchParams(location.search).getAll('resume').length===1&&new URLSearchParams(location.search).get('resume')==='1';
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
function startRound(weather){
 try{
  const info=store.read();
  if(info.kind!=='empty')throw Error(info.kind==='unavailable'?'Device storage is unavailable. Use Practice to play without saving.':'A saved round already exists. Resume or discard it first.');
  const journal=newJournal(format,planDay,weather,approvedHoles,ROUND_SEAL);
  const experience=createRoundExperience(format,planDay,approvedHoles,weather,catalog.list);
  checkpoint=store.write(null,journal);roundExperience=experience;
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
  roundExperience=restored.experience;restoring=false;
  if(roundExperience.state().complete){showRoundResults();return}
  await start(roundExperience.nextConfig(),restored.candidate);
 }catch(e){if(epoch===generation)recoverRound('Could not restore: '+e.message)}
}
function persistShot(cmd,after){
 const next=appendAccepted(checkpoint.value,cmd,after,approvedHoles,ROUND_SEAL);
 checkpoint=store.write(checkpoint.raw,next);
}
function ensureOwnership(){
 try{if(!checkpoint)throw Error('No saved checkpoint');store.assertOwned(checkpoint.raw);return true}
 catch(e){recoverRound('Your saved round is no longer controlled by this tab.');return false}
}
function checkOtherTab(){if(checkpoint&&(active||restoring)){try{store.assertOwned(checkpoint.raw)}catch{recoverRound('The saved round changed in another tab.')}}}
window.addEventListener('storage',e=>{if(e.key===JOURNAL_KEY||e.key===null)checkOtherTab()});
window.addEventListener('pageshow',checkOtherTab);
`+source.slice(b);
 r('async function start(config){','async function start(config,restoredCandidate=null){');
 r("const candidate=await catalog.open({...config,sessionId:'lab-practice-'+(++shotCount)});if(epoch!==generation)return;",
   "const candidate=restoredCandidate??await catalog.open({...config,sessionId:journalSessionId(checkpoint.value,roundExperience.state().rows[roundExperience.state().completed].number)});if(epoch!==generation)return;store.assertOwned(checkpoint.raw);");
 r("updateHud();summary(null);render();\n  text('shot-status','Ready. Pull back from the ball to play your tee shot.');",
   "updateHud();summary(current.shots.at(-1)?.outcome??null);render();\n  text('shot-status',current.revision?'Round resumed · Ball at rest.':'Ready. Pull back from the ball to play your tee shot.');");
 // Accepted authoritative engine result is saved synchronously BEFORE its unchanged visual animation.
 r('if(!ready()||power<.025){cancelSwing();return}','if(!ready()||power<.025){cancelSwing();return}\n if(!ensureOwnership())return;');
 r('const after=active.session.play(cmd),r=active.animationRound(before,cmd);','const after=active.session.play(cmd);persistShot(cmd,after);const r=active.animationRound(before,cmd);');
 r("contextLost=true;updateControls();document.documentElement.dataset.labState='error';text('shot-status','Replay unavailable. Reset the hole.')","recoverRound('The shot could not be saved or displayed. Only the last successfully saved checkpoint will be restored.')");
 r("el('leave').onclick=abandonRound;","el('leave').onclick=leaveRound;el('round-discard').onclick=discardActive;");
 r("if(animating||!current?.complete||!roundExperience||el('next-hole').disabled)return;el('next-hole').disabled=true;","if(animating||!current?.complete||!roundExperience||el('next-hole').disabled||!ensureOwnership())return;el('next-hole').disabled=true;");
 r("el('round-retry').onclick=()=>{if(!roundExperience||el('round-recovery').hidden)return;if(roundExperience.state().complete){showRoundResults();return}void start(roundExperience.nextConfig())};","el('round-retry').onclick=()=>{if(!el('round-recovery').hidden)void resumeSavedRound()};");
 r("el('round-abandon').onclick=abandonRound;","el('round-abandon').onclick=leaveRound;");
 r("await setupWeatherControls();document.documentElement.dataset.labState='ready'",
   "savedPanel=mountSavedRound(el('setup').querySelector('[data-saved-round]'),{showUnavailable:true,onChange:info=>{document.body.dataset.savedBlocked=String(info.kind!=='empty')}});if(resumeRequested&&savedPanel.info.kind==='valid'&&savedPanel.info.value.format===format){await resumeSavedRound()}else{await setupWeatherControls();document.documentElement.dataset.labState='ready'}");
 return source;
}
export async function publishTIPLinksPersistence(root,dist){
 const read=p=>readFile(join(dist,p),'utf8'),write=(p,s)=>writeFile(join(dist,p),s);
 for(const p of persistenceAddedPaths.filter(p=>p.startsWith('tiplinks-player/')&&!p.endsWith('config.mjs')))await copyFile(join(root,p),join(dist,p));
 // Exact course admissions and deterministic inputs form a compatibility fence.
 const {clusterData}=await import(pathToFileURL(join(dist,'tiplinks/cluster-v38.generated.mjs')).href);
 const h=createHash('sha256').update(JSON.stringify(clusterData.admitted));
 for(const path of ['construction/provider-valentia.mjs','weather/valentia.mjs','tiplinks-player/round-formats.mjs','engine/releases/0.1.0/session.mjs']){
  h.update(await read(path));
 }
 await write('tiplinks-player/round-persistence-config.mjs','// Build-generated replay compatibility fence.\nexport const ROUND_SEAL='+JSON.stringify(h.digest('hex'))+';\n');
 for(const path of ['tiplinks-estate-vegetation/index.html','tiplinks-play/index.html']){
  let html=await read(path);
  html=replaceExactly(html,'</head>',css+'<script type="module" src="../tiplinks-player/round-resume-ui.mjs"></script>\n</head>');
  html=path.startsWith('tiplinks-play/')?replaceExactly(html,'<fieldset class="format-picker"',card+'<fieldset class="format-picker"'):replaceExactly(html,'<section class="weather-home"',card+'<section class="weather-home"');
  await write(path,html);
 }
 let html=await read('tiplinks-round/index.html');
 const r=(a,b)=>{html=replaceExactly(html,a,b)};
 r('src="../lab/main-tiplinks-round-v02b.mjs"','src="../lab/main-tiplinks-round-v02c.mjs"');
 r('</head>',css+'\n</head>');
 r('<section id="round-preview"',card+'<section id="round-preview"');
 r('Scores are for this round only and are not saved or posted.','Progress saves on this device after every accepted shot. No official score is posted.');
 r('id="leave">‹ End round','id="leave">‹ Save &amp; exit');
 r('id="round-conditions"></p>',`id="round-conditions"></p><p id="round-save-status">Saved on this device after each accepted shot.</p><button id="round-discard" type="button">Discard round</button>`);
 r('id="round-abandon" class="tip-button tip-button--secondary tip-button--block" type="button">End round','id="round-abandon" class="tip-button tip-button--secondary tip-button--block" type="button">Return to TIPLinks');
 r('<p>Round results are not saved or posted.</p>','<p id="round-result-note">Round results are not saved or posted.</p>');
 await write('tiplinks-round/index.html',html);
 await write('lab/main-tiplinks-round-v02c.mjs',persistenceController(await read('lab/main-tiplinks-round-v02b.mjs')));
}
