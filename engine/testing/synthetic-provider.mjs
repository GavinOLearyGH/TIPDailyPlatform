// TEST ONLY: a non-renderable descriptor selects a mathematical surface probe.
// This is deliberately not a Course Construction/Loading Framework (V0.2B).
import * as C from '../../vendor/tipcore-course/course/1.0.0/index.mjs';
import {loadFixtures} from '../../courses/local-fixtures.mjs';
import {FIXED_AT} from '../../courses/catalog.mjs';
import {mockAuthorizer,grant} from '../../access/mock.mjs';
import {verifyEngine} from './identity.mjs';
import {createSession} from '../releases/0.1.0/index.mjs';
export const provider=Object.freeze({id:'engine-verification-provider',version:'1.0.0'});
const enc=new TextEncoder(),dec=new TextDecoder();
export async function buildSyntheticEngineFixtures(){
 const f=await loadFixtures(),engine=await verifyEngine();
 async function make(pkg,conditions,previous,variant,policy){
  const m=structuredClone(pkg.manifest);m.packageVersion='2.0.0';m.engine={providerId:provider.id,providerVersion:provider.version,supportedBuilds:[engine]};
  // Test descriptor only; no actual geometry or renderable course in the package.
  const bytes=new Map();
  for(const hole of m.holes){
   hole.geometryRevision='engine-probe-1';
   const a=m.artifacts.find(x=>x.artifactId===hole.geometryArtifactId);
   const descriptor={format:'surface-probe-v1',courseId:m.courseId,holeId:hole.holeId,geometryRevision:hole.geometryRevision,surfaceCase:variant};
   const b=enc.encode(C.canonicalJSON(descriptor));bytes.set(a.artifactId,b);
   Object.assign(a,{path:'descriptors/'+a.artifactId+'-engine-probe.txt',revision:hole.geometryRevision,sha256:await C.sha256Bytes(b),byteLength:b.length});
  }
  const sealed=await C.sealPackage(m);
  const snapshot={...structuredClone(conditions.snapshot),course:C.courseReference(sealed),
    snapshotId:conditions.snapshot.snapshotId+'-engine',windModel:{id:'fixed',version:'1.0.0'},
    greenSpeed:variant==='flat'?10:14,windVector:variant==='flat'?{x:0,y:0,z:0}:{x:1,y:0,z:2},precipitation:variant==='flat'?'neutral':'wet'};
  const condition=await C.sealConditions(snapshot,sealed);
  const c=previous.context;
  const context=await C.createContext({pkg:sealed,conditions:condition,realm:f.trust.realm,engine,provider,kind:c.kind,modeId:c.modeId,layoutId:c.layout.layoutId,holeIds:c.lineup.map(h=>h.holeId),occurrence:c.competition.occurrence},{allowFixture:true,at:FIXED_AT});
  const auth=mockAuthorizer([{pkg:sealed,policy,grants:variant==='flat'?[]:[grant(sealed)]}]);
  return {pkg:sealed,conditions:condition,context,bytes,engine,realm:f.trust.realm,authorize:auth,expectedContextSha256:context.contextSha256,courseId:m.courseId};
 }
 return {a:await make(f.a,f.sa,f.ca,'flat',f.pPublic),b:await make(f.b,f.sb,f.cb,'slope',f.pPrivate)};
}
export async function openSyntheticEngineSession({pkg,conditions,context,bytes,engine,realm,authorize,expectedContextSha256,courseId}){
 const trustedEngine=await verifyEngine();
 if(!C.same(engine,trustedEngine)||pkg.manifest.purpose!=='synthetic-fixture')throw Error('Engine probe is fixture-only and requires exact trusted build');
 // Snapshot inputs and copy bytes to prevent mutation between checks and provider use.
 pkg=C.frozenJSON(pkg);conditions=C.frozenJSON(conditions);context=C.frozenJSON(context);
 const copied=new Map([...bytes].map(([id,v])=>[id,new Uint8Array(v)]));
 const restored=await C.restoreContext(context,{pkg,conditions,expectedContextSha256,trustedEngine,trustedProvider:provider,realm,courseId,allowFixture:true,at:FIXED_AT,purpose:'resume'});
 await C.verifyArtifacts(pkg,copied);
 if(typeof authorize!=='function'||!await authorize(restored,FIXED_AT))throw Error('Mock access denied');
 const c=restored.context,s=conditions.snapshot;
 const speed=new Map([[9,.8],[10,.9],[11,1],[12,1.1],[13,1.24],[14,1.34]]).get(s.greenSpeed);
 if(!speed||s.windModel.id!=='fixed'||s.windModel.version!=='1.0.0'||s.windVector.y!==0||Math.hypot(s.windVector.x,s.windVector.z)/.44704>25)throw Error('Unsupported synthetic condition mapping');
 const descriptors=new Map();
 for(const hole of c.lineup){
  const definition=pkg.manifest.holes.find(h=>h.holeId===hole.holeId);
  const d=C.parseContractJSON(dec.decode(copied.get(definition.geometryArtifactId)));
  if(!C.same(Object.keys(d).sort(),['courseId','format','geometryRevision','holeId','surfaceCase'].sort())||d.format!=='surface-probe-v1'||d.courseId!==c.course.courseId||d.holeId!==hole.holeId||d.geometryRevision!==hole.geometryRevision||!['flat','slope'].includes(d.surfaceCase))throw Error('Descriptor scope mismatch');
  descriptors.set(hole.holeId,d.surfaceCase);
 }
 // Only mathematical probe surfaces. Use exact contract tee, pin, frame, and fixed wind.
 function courseFor(hole){
  const surfaceCase=descriptors.get(hole.holeId);
  if(!surfaceCase)throw Error('Unknown probe hole');
  const f=pkg.manifest.frame,tee={id:hole.teeId,x:hole.teePosition.x,z:hole.teePosition.z},pin={id:hole.pinId,x:hole.pinPosition.x,z:hole.pinPosition.z};
  const ground=(x,z)=>surfaceCase==='slope'?(.01*(x-tee.x)):0;
  if(ground(tee.x,tee.z)!==hole.teePosition.y||ground(pin.x,pin.z)!==hole.pinPosition.y)throw Error('Probe elevation does not match trusted context');
  return {tees:[tee],pins:[pin],ground,surface:()=> 'green',bearing:0,bounds:{minX:f.min.x,maxX:f.max.x,minZ:f.min.z,maxZ:f.max.z},wall:[],waterHeight:-Infinity,obstacles:[]};
 }
 const setupFor=hole=>({tee:hole.teeId,pin:hole.pinId,greenSpeed:speed,
  windProfile:{windModel:'fixed',windAngle:Math.atan2(s.windVector.z,s.windVector.x)*180/Math.PI,mph:Math.hypot(s.windVector.x,s.windVector.z)/.44704,windSeed:s.seedNamespace+':'+s.seed},
  // Explicit synthetic-only precipitation mapping, not a new production weather policy.
  dailyWeather:{sky:s.precipitation==='wet'?'rain':'clear',recentPrecipMm:s.precipitation==='wet'?10:s.precipitation==='dry'?0:3,mph:Math.hypot(s.windVector.x,s.windVector.z)/.44704},
  allowDriverOverdrive:true,allowChipShots:true,allowTexasWedge:true});
 return createSession({lineup:c.lineup,courseFor,setupFor,contextRef:{courseId:c.course.courseId,contextSha256:restored.contextSha256,engine:trustedEngine,competitionId:c.competition.competitionId}});
}
