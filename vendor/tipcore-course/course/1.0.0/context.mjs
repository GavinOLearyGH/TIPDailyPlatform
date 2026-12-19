import {assertShape} from './schema.mjs';
import {requireContract as check,same,digestJSON,frozenJSON} from './canonical.mjs';
import {assertPackage,assertCompatible,courseReference,indexBy,getRef,unique} from './package.mjs';
import {challengeWindow,assertStoredWindow,isInsideWindow,instantMs,dateMs} from './clock.mjs';
const VERSION='1.0.0';
const dailyModes=['play1','play3','play9','play18'];
const practiceModes=['choose-hole','driving-range','cross-country'];
export async function competitionIdentity(occurrence) {
  assertShape('competition-occurrence',occurrence);dateMs(occurrence.challengeDate);
  check(dailyModes.includes(occurrence.modeId),'invalid-competition','Practice mode cannot be a competition');
  const eventKeys=['eventId','activityId','hostCourseId'];
  if(occurrence.kind==='daily') {
    check(eventKeys.every(k=>!Object.hasOwn(occurrence,k))&&occurrence.occurrenceSlot==='default','invalid-competition','Daily occurrence must use default slot and no event scope');
  } else {
    check(eventKeys.every(k=>Object.hasOwn(occurrence,k))&&occurrence.hostCourseId===occurrence.courseId,'invalid-competition','V1 events require same host/playing course and event/activity IDs');
  }
  return digestJSON(['tipcore-competition-v1',occurrence]);
}
export async function sealConditions(snapshot,pkg,{historical=false}={}) {
  pkg=frozenJSON(pkg); snapshot=frozenJSON(snapshot);
  await assertPackage(pkg);
  const m=pkg.manifest;
  const envelope={snapshot,sha256:await digestJSON(snapshot)};
  assertShape('conditions-snapshot',envelope);
  check(same(snapshot.course,courseReference(pkg)),'wrong-course','Conditions package mismatch');
  assertStoredWindow(snapshot.clock);
  check(snapshot.clock.timeZone===m.timeZone,'clock-mismatch','Conditions timezone mismatch');
  if(!historical) check(same(snapshot.clock,challengeWindow(snapshot.clock.challengeDate,m.timeZone)),'clock-mismatch','Conditions clock does not match published course date');
  check(same(snapshot.weatherPolicy,m.conditions.weatherPolicy)&&same(snapshot.fallbackPolicy,m.conditions.fallbackPolicy)&&same(snapshot.pinPolicy,m.conditions.pinPolicy)&&snapshot.seedNamespace===m.conditions.seedNamespace,'policy-mismatch','Conditions policies mismatch');
  check((snapshot.source==='synthetic')===(m.purpose==='synthetic-fixture'),'fixture-only','Synthetic conditions restricted to fixtures');
  unique(snapshot.pins.map(p=>p.holeId),'condition hole');
  const holes=indexBy(m.holes,'holeId');
  for(const p of snapshot.pins) {
    const h=getRef(holes,p.holeId,'condition hole'),pin=getRef(indexBy(h.pins,'pinId'),p.pinId,'pin');
    check(pin.availability==='active'&&same(p.position,pin.position),'pin-mismatch','Pin does not match configured position');
  }
  return frozenJSON(envelope);
}
export async function assertConditions(envelope,pkg,options) {
  assertShape('conditions-snapshot',envelope);
  const validated=await sealConditions(envelope.snapshot,pkg,options);
  check(same(envelope,validated),'digest-mismatch','Conditions checksum mismatch');
  return validated;
}
function timeWindow(c) {return c.kind==='event'?c.competition.eventWindow:c.clock;}
function assertEventWindow(window) {
  check(window&&instantMs(window.opensAt)<instantMs(window.closesAt),'invalid-window','Event requires a positive window');
}
async function deriveContext({pkg,conditions,realm,engine,provider,kind,modeId,layoutId,holeIds,occurrence,eventWindow,practiceSessionId},{allowFixture=false,historical=false}={}) {
  await assertCompatible(pkg,engine,provider,{allowFixture});
  const validated=await assertConditions(conditions,pkg,{historical});
  const m=pkg.manifest,s=validated.snapshot;
  check(m.purpose!=='synthetic-fixture'||realm.environment==='preview','fixture-only','Fixtures may only be used in preview realm');
  check(same(realm,s.realm),'wrong-realm','Conditions realm mismatch');
  check(m.lifecycle==='active','unavailable-course','New or historical context requires original active package');
  const mode=getRef(indexBy(m.modes,'modeId'),modeId,'mode');
  check(mode.available&&mode.layoutId===layoutId,'unavailable-mode','Mode unavailable for layout');
  const l=getRef(indexBy(m.layouts,'layoutId'),layoutId,'layout');
  check(l.availability==='active','unavailable-layout','Layout inactive');
  check(Array.isArray(holeIds)&&holeIds.length>0,'invalid-lineup','Explicit lineup required');
  unique(holeIds,'lineup hole');
  const expected={play1:1,play3:3,play9:9,play18:18,'choose-hole':1,'driving-range':1}[modeId];
  if(expected!==undefined) check(holeIds.length===expected,'invalid-lineup','Incorrect lineup length');
  const holes=indexBy(m.holes,'holeId'),assets=indexBy(m.artifacts,'artifactId'),pins=indexBy(s.pins,'holeId');
  const lineup=holeIds.map((holeId,i)=>{
    const slot=l.slots.find(x=>x.holeId===holeId);check(slot,'invalid-lineup','Hole not in declared layout');
    const h=holes.get(holeId),tee=h.tees.find(t=>t.teeId===slot.teeId),pin=getRef(pins,holeId,'condition pin');
    check(h.availability==='active'&&tee.availability==='active','unavailable-hole','Inactive hole/tee');
    return {position:i+1,localNumber:slot.localNumber,holeId,name:h.name,geometryRevision:h.geometryRevision,geometrySha256:assets.get(h.geometryArtifactId).sha256,frameId:h.frameId,teeId:tee.teeId,teePosition:tee.position,pinId:pin.pinId,pinPosition:pin.position,par:h.par,yardage:tee.yardage};
  });
  const c={contractVersion:VERSION,realm,course:courseReference(pkg),engine,provider,layout:{layoutId,revision:l.revision},kind,modeId,clock:s.clock,conditions:{snapshotId:s.snapshotId,sha256:validated.sha256},lineup,accessPolicyAtStart:m.access.policy};
  if(m.world) c.world={revision:m.world.revision,sha256:assets.get(m.world.artifactId).sha256,topologySha256:assets.get(m.world.topologyArtifactId).sha256};
  if(kind==='practice') {
    check(practiceModes.includes(modeId)&&practiceSessionId&&!occurrence&&!eventWindow,'invalid-context','Practice requires a practice session, not competition');
    c.practiceSessionId=practiceSessionId;
  } else {
    check((kind==='daily'||kind==='event')&&occurrence&&!practiceSessionId,'invalid-context','Competition context required');
    check(same(occurrence.realm,realm)&&occurrence.courseId===m.courseId&&occurrence.modeId===modeId&&occurrence.kind===kind&&occurrence.challengeDate===s.clock.challengeDate,'scope-mismatch','Occurrence does not match context');
    c.competition={occurrence,competitionId:await competitionIdentity(occurrence),ruleset:mode.ruleset,lineupPolicy:mode.lineupPolicy,tiePolicy:mode.tiePolicy};
    if(kind==='event') {assertEventWindow(eventWindow);check(isInsideWindow(c.clock,eventWindow.opensAt),'clock-mismatch','Event opening must belong to declared challenge date');c.competition.eventWindow=eventWindow;}
    else check(!eventWindow,'invalid-window','Daily must not define event window');
  }
  const result={context:c,contextSha256:await digestJSON(c)};
  assertShape('course-context',result);
  return frozenJSON(result);
}
// Starting uses the currently trusted package and recomputes the course clock.
// Actual gameplay authorization and uniqueness of official attempts are PLATFORM duties.
export async function createContext(input,{at,allowFixture=false}={}) {
  const clean=frozenJSON(Object.fromEntries(Object.entries(input).filter(([,v])=>v!==undefined)));
  const output=await deriveContext(clean,{allowFixture});
  const c=output.context;
  check(c.kind==='practice'?isInsideWindow(c.clock,at):instantMs(at)>=instantMs(timeWindow(c).opensAt)&&instantMs(at)<instantMs(timeWindow(c).closesAt),'expired','Not inside active context window');
  return output;
}
// Validate against exact trusted archived dependencies and an independently
// supplied expected context digest, never the latest package or self-reported hash.
export async function restoreContext(saved,{pkg,conditions,expectedContextSha256,trustedEngine,trustedProvider,realm,courseId,allowFixture=false,at,purpose='resume'}={}) {
  saved=frozenJSON(saved);pkg=frozenJSON(pkg);conditions=frozenJSON(conditions);
  assertShape('course-context',saved);
  const c=saved.context;
  check(purpose==='resume'||purpose==='historical','invalid-purpose','Unknown restore purpose');
  check(expectedContextSha256===saved.contextSha256&&await digestJSON(c)===saved.contextSha256,'digest-mismatch','Context integrity/expected digest mismatch');
  check(same(c.realm,realm)&&c.course.courseId===courseId,'scope-mismatch','Wrong course or realm for restore');
  check(same(c.course,courseReference(pkg))&&same(c.engine,trustedEngine)&&same(c.provider,trustedProvider),'historical-unavailable','Exact historic package/engine/provider required');
  const rebuilt=await deriveContext({pkg,conditions,realm,engine:trustedEngine,provider:trustedProvider,kind:c.kind,modeId:c.modeId,layoutId:c.layout.layoutId,holeIds:c.lineup.map(x=>x.holeId),occurrence:c.competition?.occurrence,eventWindow:c.competition?.eventWindow,practiceSessionId:c.practiceSessionId},{allowFixture,historical:true});
  check(same(rebuilt,saved),'context-mismatch','Archived dependencies do not match saved context');
  if(purpose==='resume') {
    const now=instantMs(at),window=timeWindow(c);
    check(now>=instantMs(window.opensAt)&&(c.kind==='practice'||now<instantMs(window.closesAt)),'expired','Saved activity expired or not open');
  }
  return rebuilt;
}
// Use alongside the platform's UNIQUE occurrence constraint. Revisions cannot
// split an already-published occurrence into a second competition.
export function assertSamePublishedCompetition(existing,candidate) {
  assertShape('course-context',existing);assertShape('course-context',candidate);
  const a=existing.context,b=candidate.context;
  check(a.competition&&b.competition&&a.competition.competitionId===b.competition.competitionId,'scope-mismatch','Different occurrence');
  check(existing.contextSha256===candidate.contextSha256,'competition-conflict','Published occurrence already binds a different immutable context');
  return true;
}
export function assertResumeReference(ref,{saved,activityRef,at}) {
  assertShape('course-resume-reference',ref);assertShape('course-context',saved);
  const c=saved.context;
  check(same(ref.realm,c.realm)&&same(ref.course,c.course)&&ref.contextSha256===saved.contextSha256&&ref.kind===c.kind&&ref.activityRef===activityRef,'scope-mismatch','Resume reference mismatch');
  if(c.kind==='practice') check(ref.practiceSessionId===c.practiceSessionId&&!ref.competitionId,'scope-mismatch','Practice session mismatch');
  else check(ref.competitionId===c.competition.competitionId&&!ref.practiceSessionId,'scope-mismatch','Competition mismatch');
  const window=timeWindow(c),now=instantMs(at);
  if(c.kind!=='practice') check(ref.expiresAt&&instantMs(ref.expiresAt)<=instantMs(window.closesAt),'invalid-expiry','Competitive resume must expire no later than close');
  check(now>=instantMs(window.opensAt)&&(c.kind==='practice'||now<instantMs(window.closesAt))&&(!ref.expiresAt||now<instantMs(ref.expiresAt)),'expired','Resume reference expired or not open');
  return true; // Metadata only. Restore context + validate product save + access before resuming.
}
