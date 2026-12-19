// Single declarative definition for the published JSON Schemas and runtime subset.
// Strict object properties, required fields and bounded arrays; semantic checks elsewhere.
import {canonicalJSON, frozenJSON, requireContract as check} from './canonical.mjs';
const string=(pattern,maxLength=120)=>({type:'string',minLength:1,maxLength,...(pattern?{pattern:pattern.endsWith('$')?pattern+'(?![\\s\\S])':pattern}:{})});
const id=string('^[a-z0-9][a-z0-9._-]{0,79}$',80);
const uuid=string('^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',36);
const semver=string('^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$',40);
const digest=string('^[0-9a-f]{64}$',64);
const date=string('^[0-9]{4}-[0-9]{2}-[0-9]{2}$',10);
const instant=string('^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{3}Z$',24);
const enumOf=(...values)=>({enum:values});
const num=(minimum,maximum,type='number')=>({type,minimum,maximum});
const bool={type:'boolean'};
const array=(items,minItems=0,maxItems=1000)=>({type:'array',items,minItems,maxItems});
const obj=(properties,optional=[])=>({type:'object',properties,required:Object.keys(properties).filter(k=>!optional.includes(k)),additionalProperties:false});
const vector=obj({x:num(-1e7,1e7),y:num(-1e7,1e7),z:num(-1e7,1e7)});
const version=enumOf('1.0.0');
const visibility=enumOf('public','restricted');
const lifecycle=enumOf('draft','active','retired');
const versioned=obj({id,version:semver});
const realm=obj({environment:enumOf('preview','staging','production'),deploymentId:id});
const engine=obj({buildId:id,artifactSha256:digest});
const courseRef=obj({courseId:uuid,packageVersion:semver,manifestSha256:digest});
const clock=obj({challengeDate:date,timeZone:string(),opensAt:instant,closesAt:instant});
const artifact=obj({artifactId:id,path:string(undefined,240),mediaType:string(),kind:enumOf('descriptor','geometry','image','world','other'),revision:id,sha256:digest,byteLength:num(1,2**40,'integer'),ownerRef:id,rightsRef:id,attribution:string(undefined,240),visibility});
const frame=obj({frameId:id,units:enumOf('metres'),horizontalAxes:enumOf('xz'),upAxis:enumOf('+y'),heading:enumOf('radians-from-positive-x-toward-positive-z'),northHeadingRadians:num(-Math.PI,Math.PI),origin:vector,min:vector,max:vector});
const tee=obj({teeId:id,name:string(),position:vector,yardage:num(1,1500,'integer'),availability:lifecycle});
const pin=obj({pinId:id,name:string(),position:vector,placementConstraintRef:id,availability:lifecycle});
const hole=obj({holeId:uuid,courseId:uuid,name:string(),par:num(3,6,'integer'),availability:lifecycle,visibility,frameId:id,geometryRevision:id,geometryArtifactId:id,assetIds:array(id),tees:array(tee,1,32),pins:array(pin,1,100)});
const layout=obj({layoutId:id,revision:id,name:string(),availability:lifecycle,visibility,slots:array(obj({position:num(1,100,'integer'),localNumber:num(1,100,'integer'),holeId:uuid,teeId:id}),1,100)});
export const MODE_IDS=Object.freeze(['play1','play3','play9','play18','choose-hole','driving-range','cross-country']);
const mode=obj({modeId:enumOf(...MODE_IDS),available:bool,reason:string(),layoutId:id,ruleset:versioned,lineupPolicy:versioned,tiePolicy:versioned},['layoutId']);
const transform=obj({holeId:uuid,translation:vector,yawRadians:num(-Math.PI,Math.PI)});
const world=obj({revision:id,artifactId:id,frameId:id,topologyArtifactId:id,transforms:array(transform,1,100)});
const manifest=obj({
  contractVersion:version,courseId:uuid,packageVersion:semver,purpose:enumOf('synthetic-fixture','playable'),lifecycle,
  slug:id,displayName:string(),aliases:array(id,0,30),ownerRef:id,visibility,timeZone:string(),localReset:enumOf('00:00'),
  engine:obj({providerId:id,providerVersion:semver,supportedBuilds:array(engine,1,32)}),
  frame,capabilities:obj({standalone:bool,connectedWorld:bool,drivingRange:bool}),world,
  holes:array(hole,1,100),layouts:array(layout,1,30),modes:array(mode,7,7),artifacts:array(artifact,1,1000),
  conditions:obj({weatherPolicy:versioned,fallbackPolicy:versioned,pinPolicy:versioned,seedNamespace:id}),
  presentation:obj({theme:enumOf('heritage','competition','development'),designSystemVersion:enumOf('1.1.0'),assetIds:array(id),descriptor:string()}),
  access:obj({policy:versioned,resourceVisibility:visibility})
},['world']);
const packageEnvelope=obj({manifest,manifestSha256:digest});
const occurrence=obj({realm,courseId:uuid,seriesId:id,modeId:enumOf(...MODE_IDS),challengeDate:date,occurrenceSlot:id,kind:enumOf('daily','event'),eventId:id,activityId:id,hostCourseId:uuid},['eventId','activityId','hostCourseId']);
const selectedPin=obj({holeId:uuid,pinId:id,position:vector});
const snapshot=obj({contractVersion:version,snapshotId:id,realm,course:courseRef,clock,weatherPolicy:versioned,fallbackPolicy:versioned,pinPolicy:versioned,source:enumOf('configured','fallback','synthetic'),seedNamespace:id,seed:id,windVector:vector,windModel:versioned,temperatureC:num(-100,100),precipitation:enumOf('dry','wet','neutral'),greenSpeed:num(1,20),pins:array(selectedPin,1,100)});
const conditionsEnvelope=obj({snapshot,sha256:digest});
const lineupItem=obj({position:num(1,100,'integer'),localNumber:num(1,100,'integer'),holeId:uuid,name:string(),geometryRevision:id,geometrySha256:digest,frameId:id,teeId:id,teePosition:vector,pinId:id,pinPosition:vector,par:num(3,6,'integer'),yardage:num(1,1500,'integer')});
const competition=obj({occurrence,competitionId:digest,ruleset:versioned,lineupPolicy:versioned,tiePolicy:versioned,eventWindow:obj({opensAt:instant,closesAt:instant})},['eventWindow']);
const context=obj({contractVersion:version,realm,course:courseRef,engine,provider:versioned,layout:obj({layoutId:id,revision:id}),kind:enumOf('daily','practice','event'),modeId:enumOf(...MODE_IDS),competition,practiceSessionId:id,clock,conditions:obj({snapshotId:id,sha256:digest}),lineup:array(lineupItem,1,100),world:obj({revision:id,sha256:digest,topologySha256:digest}),accessPolicyAtStart:versioned},['competition','practiceSessionId','world']);
const contextEnvelope=obj({context,contextSha256:digest});
const resume=obj({contractVersion:version,realm,course:courseRef,kind:enumOf('daily','practice','event'),competitionId:digest,practiceSessionId:id,activityRef:id,contextSha256:digest,expiresAt:instant},['competitionId','practiceSessionId','expiresAt']);
export const ACTIONS=Object.freeze(['discover','asset','play','practice','post','results','leaderboard','replay','community','event-play','event-results','admin','export']);
const rule=obj({action:enumOf(...ACTIONS),audience:enumOf('guest','member','event','staff'),resourceIds:array(id,1,100),holeIds:array(uuid,0,100),eventId:id},['eventId']);
const policy=obj({contractVersion:version,simulationOnly:enumOf(true),realm,courseId:uuid,policy:versioned,model:enumOf('public','private','hybrid','event-specific'),rules:array(rule,0,100)});
const request=obj({realm,courseId:uuid,action:enumOf(...ACTIONS),resourceId:id,holeIds:array(uuid,0,100),eventId:id,at:instant},['eventId']);
const grant=obj({simulationOnly:enumOf(true),realm,courseId:uuid,grantId:id,audience:enumOf('member','event','staff'),actions:array(enumOf(...ACTIONS),1,20),resourceIds:array(id,1,100),holeIds:array(uuid,0,100),eventId:id,opensAt:instant,expiresAt:instant,revoked:bool},['eventId']);
const scope=obj({realm,courseId:uuid,recordKind:enumOf('conditions','attempt','pending-shot','official-attempt','result','leaderboard','archive','replay','practice','achievement','tgn','event','admin','cache'),recordId:id,competitionId:digest,attemptId:id,practiceSessionId:id,contextSha256:digest,subjectRef:id,eventId:id,activityId:id,holeId:uuid,lineupPosition:num(1,100,'integer'),packageSha256:digest,snapshotId:id,challengeDate:date,permissionScope:id},['competitionId','attemptId','practiceSessionId','contextSha256','subjectRef','eventId','activityId','holeId','lineupPosition','packageSha256','snapshotId','challengeDate','permissionScope']);
export const schemas=frozenJSON(Object.fromEntries(Object.entries({
  'course-package':packageEnvelope,'course-manifest':manifest,'competition-occurrence':occurrence,'conditions-snapshot':conditionsEnvelope,'course-context':contextEnvelope,'course-resume-reference':resume,'mock-access-policy':policy,'mock-access-request':request,'mock-access-grant':grant,'record-scope':scope
}).map(([name,s])=>[name,{$schema:'https://json-schema.org/draft/2020-12/schema',title:'TIPCore '+name+' 1.0.0',...s}])));
export function assertShape(name,value) {
  canonicalJSON(value); // rejects non-JSON structures before structural validation
  check(Object.hasOwn(schemas,name),'unknown-schema','Unknown contract schema');
  function visit(s,v,p) {
    const bad=msg=>check(false,'schema-invalid',p+' '+msg);
    if (s.enum && !s.enum.includes(v)) bad('not in enum');
    if (s.type==='object') {
      if (!v || typeof v!=='object' || Array.isArray(v)) bad('must be object');
      for (const key of s.required) if (!Object.hasOwn(v,key)) bad('missing '+key);
      for (const key of Object.keys(v)) {
        if (!Object.hasOwn(s.properties,key)) bad('unexpected '+key);
        visit(s.properties[key],v[key],p+'.'+key);
      }
    } else if (s.type==='array') {
      if (!Array.isArray(v)||v.length<s.minItems||v.length>s.maxItems) bad('invalid array length/type');
      v.forEach((x,i)=>visit(s.items,x,p+'['+i+']'));
    } else if (s.type==='string') {
      if (typeof v!=='string'||[...v].length<s.minLength||[...v].length>s.maxLength||(s.pattern&&!new RegExp(s.pattern).test(v))) bad('invalid string');
    } else if (s.type==='number'||s.type==='integer') {
      if (typeof v!=='number'||!Number.isFinite(v)||(s.type==='integer'&&!Number.isSafeInteger(v))||v<s.minimum||v>s.maximum) bad('invalid number');
    } else if (s.type==='boolean'&&typeof v!=='boolean') bad('expected boolean');
  }
  visit(schemas[name],value,name);
  return value;
}
