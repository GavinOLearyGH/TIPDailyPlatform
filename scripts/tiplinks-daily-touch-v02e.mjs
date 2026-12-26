import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {replaceExactly} from './tiplinks-player-preview-v01.mjs';
const vendor='vendor/tipcore-0.6.0/';
const coreFiles=[...['adapters','calendar','event','index','store','summary','version'].map(x=>vendor+'daily-touch/1.1.0/'+x+'.mjs'),vendor+'registry/products.generated.mjs'];
export const dailyTouchAddedPaths=['lab/main-tiplinks-round-v02e.mjs','tiplinks-player/daily-touch-v02e.mjs',vendor+'PIN.json',...coreFiles];
export function dailyTouchController(source){
 const r=(a,b)=>{source=replaceExactly(source,a,b)};
 r("import {store,mountSavedRound} from '../tiplinks-player/round-resume-ui.mjs';","import {store,mountSavedRound} from '../tiplinks-player/round-resume-ui.mjs';\nimport {newPublicRoundId,isPublicJournal,captureLinksCompletion,reportLinksCompletion} from '../tiplinks-player/daily-touch-v02e.mjs';");
 r('let roundExperience=null,checkpoint=null,restoring=false,savedPanel;', 'let roundExperience=null,checkpoint=null,restoring=false,savedPanel,roundPublic=false,dailyTouchAdmission;');
 r(' startRound(weather);',' startRound(weather,true);');
 r('function startRound(weather){','function startRound(weather,publicLaunch=false){');
 r('const journal=newJournal(format,planDay,weather,approvedHoles,ROUND_SEAL);','const journal=newJournal(format,planDay,weather,approvedHoles,ROUND_SEAL,publicLaunch&&!developerReview&&weather.source===\'Met Éireann\'?{id:newPublicRoundId()}:{});');
 r('checkpoint=store.write(null,journal);roundExperience=experience;','checkpoint=store.write(null,journal);roundPublic=isPublicJournal(checkpoint.value);roundExperience=experience;');
 r('roundExperience=restored.experience;restoring=false;','roundExperience=restored.experience;roundPublic=isPublicJournal(checkpoint.value);restoring=false;');
 r(`function persistShot(cmd,after){
 const next=appendAccepted(checkpoint.value,cmd,after,approvedHoles,ROUND_SEAL);
 checkpoint=store.write(checkpoint.raw,next);
}`,`function persistShot(cmd,after,before,completedAt,directUserAction){
 const prior=checkpoint;
 const next=appendAccepted(checkpoint.value,cmd,after,approvedHoles,ROUND_SEAL);
 checkpoint=store.write(checkpoint.raw,next);
 if(completedAt)try{
  const facts=captureLinksCompletion({prior,saved:checkpoint,before,after,cmd,candidate:active,plan:roundExperience.plan,admission:dailyTouchAdmission,store,holes:approvedHoles,seal:ROUND_SEAL,completedAt,directUserAction,developerReview});
  if(facts)void reportLinksCompletion(facts);
 }catch{/* The golf checkpoint is already saved; reporting is best effort. */}
}`);
 r('drag=null;shoot(power,position);','drag=null;shoot(power,position,e.isTrusted);');
 r('keyStarted=undefined;shoot(power,position);','keyStarted=undefined;shoot(power,position,e.isTrusted);');
 r('function shoot(power,position){','function shoot(power,position,directUserAction=false){\n if(roundPublic&&!directUserAction){cancelSwing();return}');
 r('const after=active.session.play(cmd);persistShot(cmd,after);','const after=active.session.play(cmd);const completedAt=after.complete?new Date().toISOString():null;persistShot(cmd,after,before,completedAt,directUserAction);');
 r('startRound(roundExperience.weather)}','startRound(roundExperience.weather,roundPublic&&!developerReview)}');
 r('buildConnectedView=world.clusterView;catalog=await createLabCatalog(clusterData)','buildConnectedView=world.clusterView;dailyTouchAdmission=clusterData;catalog=await createLabCatalog(clusterData)');
 return source;
}
export async function verifyDailyTouchBundle(root){
 const pin=JSON.parse(await readFile(join(root,vendor+'PIN.json'),'utf8'));
 if(pin.sourceCommit!=='90742ca6af1aefd2ae278f22c191b10de22aaaf1'||pin.tipCoreVersion!=='0.6.0'||pin.dailyTouchVersion!=='1.1.0'||pin.registryVersion!=='2.0.0'||JSON.stringify(pin.compatibleVersions)!=='["1.0.0","1.1.0"]'||JSON.stringify(pin.files.map(x=>x.path))!==JSON.stringify(coreFiles))throw Error('Daily Touch bundle pin mismatch');
 for(const f of pin.files){if(f.upstreamPath!==f.path.slice(vendor.length)||createHash('sha256').update(await readFile(join(root,f.path))).digest('hex')!==f.sha256)throw Error('Daily Touch bundle integrity mismatch: '+f.path)}
}
export async function publishTIPLinksDailyTouch(root,dist){
 await verifyDailyTouchBundle(root);
 for(const p of dailyTouchAddedPaths.slice(1)){await mkdir(dirname(join(dist,p)),{recursive:true});await copyFile(join(root,p),join(dist,p))}
 const path=join(dist,'tiplinks-round/index.html');
 await writeFile(path,replaceExactly(await readFile(path,'utf8'),'../lab/main-tiplinks-round-v02d.mjs','../lab/main-tiplinks-round-v02e.mjs'));
 await writeFile(join(dist,dailyTouchAddedPaths[0]),dailyTouchController(await readFile(join(dist,'lab/main-tiplinks-round-v02d.mjs'),'utf8')));
}
