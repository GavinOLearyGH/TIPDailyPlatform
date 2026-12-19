import {assertShape} from './schema.mjs';
import {canonicalJSON,same,requireContract as check} from './canonical.mjs';
import {dateMs} from './clock.mjs';
export const PREVIEW_NAMESPACE='tipdaily-platform.preview.v1:';
const mandatory={
  conditions:['packageSha256','snapshotId','challengeDate'],
  attempt:['competitionId','attemptId','contextSha256','subjectRef'],
  'pending-shot':['attemptId','contextSha256','holeId','lineupPosition'],
  'official-attempt':['competitionId','attemptId','contextSha256','subjectRef'],
  result:['competitionId','attemptId','contextSha256'],
  leaderboard:['competitionId'],
  archive:['competitionId','attemptId','contextSha256'],
  replay:['contextSha256'],
  practice:['practiceSessionId','contextSha256'],
  achievement:['attemptId','contextSha256'],
  tgn:['contextSha256'],
  event:['eventId','activityId','competitionId'],
  admin:['permissionScope'],
  cache:['packageSha256','permissionScope']
};
export function assertRecordScope(scope) {
  assertShape('record-scope',scope);
  if(scope.challengeDate)dateMs(scope.challengeDate);
  for(const k of mandatory[scope.recordKind]) check(Object.hasOwn(scope,k),'scope-missing','Missing '+k+' for '+scope.recordKind);
  check(!(scope.competitionId&&scope.practiceSessionId),'scope-mismatch','Competition and practice are independent');
  check(Boolean(scope.eventId)===Boolean(scope.activityId),'scope-missing','Event and activity IDs required together');
  check(Boolean(scope.holeId)===Boolean(scope.lineupPosition),'scope-missing','Hole and position required together');
  if(['achievement','tgn','replay','pending-shot'].includes(scope.recordKind)) check(scope.competitionId||scope.practiceSessionId,'scope-missing','Source activity required');
  return scope;
}
export function assertScopeMatch(expected,actual) {
  assertRecordScope(expected);assertRecordScope(actual);
  check(same(expected,actual),'scope-mismatch','Record scope differs from trusted expected scope');
  return true;
}
export function assertScopeForContext(scope,sealed) {
  assertRecordScope(scope);assertShape('course-context',sealed);
  const c=sealed.context;
  check(same(scope.realm,c.realm)&&scope.courseId===c.course.courseId,'scope-mismatch','Wrong course or realm');
  if(scope.contextSha256)check(scope.contextSha256===sealed.contextSha256,'scope-mismatch','Wrong immutable context');
  if(scope.packageSha256)check(scope.packageSha256===c.course.manifestSha256,'scope-mismatch','Wrong course package');
  if(scope.challengeDate)check(scope.challengeDate===c.clock.challengeDate,'scope-mismatch','Wrong challenge date');
  if(scope.snapshotId)check(scope.snapshotId===c.conditions.snapshotId,'scope-mismatch','Wrong condition snapshot');
  if(scope.competitionId)check(scope.competitionId===c.competition?.competitionId,'scope-mismatch','Wrong competition');
  if(scope.practiceSessionId)check(scope.practiceSessionId===c.practiceSessionId,'scope-mismatch','Wrong practice session');
  if(c.kind==='event'&&scope.competitionId)check(scope.eventId===c.competition.occurrence.eventId&&scope.activityId===c.competition.occurrence.activityId,'scope-mismatch','Wrong event scope');
  else check(!scope.eventId&&!scope.activityId,'scope-mismatch','Unexpected event scope');
  if(scope.holeId)check(c.lineup[scope.lineupPosition-1]?.holeId===scope.holeId,'scope-mismatch','Wrong hole or position');
  return true;
}
export function previewRecordKey(scope) {
  assertRecordScope(scope);check(scope.realm.environment==='preview','wrong-realm','Preview key helper cannot address production/staging');
  // Explicit encoded tuples cannot collide via separator injection. Caller derives
  // trusted expected scope and verifies the stored envelope on each read.
  if(scope.recordKind==='official-attempt')return PREVIEW_NAMESPACE+encodeURIComponent(canonicalJSON(['official',scope.realm,scope.courseId,scope.competitionId,scope.subjectRef]));
  return PREVIEW_NAMESPACE+encodeURIComponent(canonicalJSON(['record',scope]));
}
