// V0.2E: live public round participation only. No replay, scoring or UI changes.
import {appendAccepted,journalSummary,journalSessionId,validateJournal} from './round-journal.mjs';
import {roundPlan} from './round-formats.mjs';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const publicId=/^tl-public-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const newPublicRoundId=()=> 'tl-public-'+crypto.randomUUID();
export const isPublicJournal=j=>publicId.test(j?.id??'')&&j?.weather?.source==='Met Éireann'&&['scheduled','bootstrap'].includes(j.weather.lockKind);

// Called synchronously only after the journal store's accepted, read-back-verified
// write. Capture immutable facts before animation, navigation, or another shot.
export function captureLinksCompletion({prior,saved,before,after,cmd,candidate,plan,admission,store,holes,seal,completedAt,directUserAction,developerReview}){
 try{
  if(directUserAction!==true||developerReview!==false||!isPublicJournal(prior?.value)||before?.complete!==false||after?.complete!==true||after.round?.complete!==true||after.shots.at(-1)?.outcome?.outcome!=='holed'||after.revision!==before.revision+1||!same(candidate.session.snapshot(),after))return null;
  const j=validateJournal(prior.value,holes,seal),k=validateJournal(saved.value,holes,seal);
  store.assertOwned(saved.raw);
  if(!same(JSON.parse(saved.raw),k)||!same(JSON.parse(prior.raw),j)||k.revision!==j.revision+1||k.id!==j.id||k.format!==j.format||k.day!==j.day||k.createdAt!==j.createdAt||!same(k.weather,j.weather))return null;
  const expected=appendAccepted(j,cmd,after,holes,seal);
  if(!same(k.records,expected.records))return null;
  const info=journalSummary(j,holes),next=journalSummary(k,holes),ordinal=info.completed+1;
  if(info.complete||next.completed!==ordinal||!same(plan,roundPlan(j.format,j.day,holes)))return null;
  const h=plan.holes[ordinal-1],p=candidate.pkg,m=p.manifest,s=candidate.slot,r=after.results?.[0],ref=candidate.context.context;
  const admitted=admission.packages.find(v=>v.manifest.slug==='tiplinks-hole-'+h.number);
  if(!admitted||!same(p,admitted)||!admission.admitted.some(v=>v.courseId===m.courseId&&v.packageVersion===m.packageVersion&&v.manifestSha256===p.manifestSha256))return null;
  if(m.holes.length!==1||m.slug!=='tiplinks-hole-'+h.number||s.holeId!==m.holes[0].holeId||s.localNumber!==h.number||s.par!==h.par||m.holes[0].tees.find(t=>t.teeId==='standard')?.yardage!==h.yards||s.teeId!=='standard'||s.pinId!=='centre'||candidate.geometry.holeId!==s.holeId||candidate.geometry.courseId!==m.courseId||candidate.geometry.geometryRevision!==m.holes[0].geometryRevision||!same(candidate.weatherRecord,j.weather)||ref.practiceSessionId!==journalSessionId(j,h.number)||after.contextRef.courseId!==m.courseId||after.contextRef.contextSha256!==candidate.context.contextSha256||!same(before.contextRef,after.contextRef))return null;
  if(after.holeId!==s.holeId||before.holeId!==s.holeId||cmd.holeId!==s.holeId||after.results.length!==1||r.holeId!==s.holeId||r.localNumber!==h.number||r.par!==h.par||r.strokes!==after.round.strokes||r.penalties!==after.round.penalties)return null;
  if(typeof completedAt!=='string'||new Date(completedAt).toISOString()!==completedAt)return null;
  return Object.freeze({directUserAction:true,newCompletion:true,persistedAndValidated:true,normalExperience:true,mode:'public-round',format:j.format,courseProductId:'tiplinks',wasComplete:false,holed:true,journalOwned:true,completionKey:j.id+':'+s.holeId+':'+ordinal,completedAt});
 }catch{return null}
}

// Lazy import and asynchronous shared storage: even a missing bundle or IndexedDB
// failure cannot interrupt the already-persisted golf shot. No alternate store.
export async function reportLinksCompletion(facts,{load=()=>import('../vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs')}={}){
 if(!facts)return null;
 try{
  const core=await load(),event=await core.linksCompletion(facts);
  return event?await core.createIndexedDBStore().record(event):null;
 }catch{return null}
}
