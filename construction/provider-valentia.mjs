import {validateWeather,playingWeather,identity,localWind} from '../weather/valentia.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {createSession,createRound,Wind} from '../engine/releases/0.1.0/index.mjs';
import {validateGeometry,validatePlacements,groundAt,surfaceAt,contains} from './geometry.mjs';
export const ENGINE=Object.freeze({buildId:'tipdaily-engine-0.1.0',artifactSha256:'42c8193caeda8adcbf1e687766d36d6884637f5e707ae0a6df5f1e22a91835d5'});
export const PROVIDER=Object.freeze({id:'tipdaily-standalone',version:'1.0.0'});
export const REALM=Object.freeze({environment:'preview',deploymentId:'tipdaily-platform-course-lab'});
export const AT='2027-03-14T12:00:00.000Z';
const policy=id=>({id,version:'1.0.0'});
const enc=new TextEncoder();
const check=(b,msg)=>{if(!b)throw Error('Lab: '+msg)};
const ringPath=r=>'M '+r.map(p=>p.join(' ')).join(' L ')+' Z';
const linePath=r=>'M '+r.map(p=>p.join(' ')).join(' L ');
const speed=new Map([[9,.8],[10,.9],[11,1],[12,1.1],[13,1.24],[14,1.34]]);
export function courseAdapter(g,slot){
 const ground=(x,z)=>groundAt(g,x,z),surface=(x,z)=>surfaceAt(g,x,z);
 const shapeKeys=['fairway','surround','tee','green','sand','water'];
 const shapes=Object.fromEntries(shapeKeys.filter(k=>g.surfaces[k].length).map(k=>[k,g.surfaces[k].map(ringPath).join(' ')]));
 const ring=g.surfaces.green[0];
 const greenBounds={minX:Math.min(...ring.map(p=>p[0])),maxX:Math.max(...ring.map(p=>p[0])),minZ:Math.min(...ring.map(p=>p[1])),maxZ:Math.max(...ring.map(p=>p[1]))};
 const trees=g.trees.map(t=>({...t}));
 const obstacles=trees.flatMap(t=>{const base=ground(t.x,t.z),h=t.height;return [{kind:'tree trunk',center:{x:t.x,y:base+h*.275,z:t.z},radii:{x:.25,y:h*.275,z:.25},restitution:.35,retention:.65},{kind:'tree canopy',center:{x:t.x,y:base+h*.69,z:t.z},radii:{x:h*.28,y:h*.4,z:h*.26},restitution:.05,retention:.48}]});
 const ob=g.surfaces.outOfBounds;
 const boundaryStakes=ob.flatMap(r=>r.flatMap((p,i)=>{const n=r[(i+1)%r.length],count=Math.max(1,Math.ceil(Math.hypot(n[0]-p[0],n[1]-p[1])/12));return Array.from({length:count},(_,j)=>({x:p[0]+(n[0]-p[0])*j/count,z:p[1]+(n[1]-p[1])*j/count}))}));
 const tee={id:slot.teeId,x:slot.teePosition.x,z:slot.teePosition.z},pin={id:slot.pinId,x:slot.pinPosition.x,z:slot.pinPosition.z};
 return {plan:{metresPerUnit:1},bounds:{...g.bounds},atlasBounds:{...g.bounds},playBounds:{...g.bounds},ground,surface,greenBounds,shapes,paths:g.paths.map(p=>linePath(p.points)),pathWidth:g.paths[0]?.width??0,palette:{...g.palette},scenery:{trees},obstacles,boundaryStakes,wall:[],waterHeight:g.waterLevel??-Infinity,waterLevelAt:()=>g.waterLevel??-Infinity,bearing:0,flyoverPoints:g.aimPoints.map(([x,z])=>({x,z})),
  tees:[tee],pins:[pin],lieAt:()=>null,isOutOfBounds:(x,z)=>ob.some(r=>contains([x,z],r)),
  aimTarget:p=>g.aimPoints.slice(0,-1).find(a=>a[0]>p.x+65)?(()=>{const a=g.aimPoints.slice(0,-1).find(a=>a[0]>p.x+65);return {x:a[0],z:a[1]}})():pin,
  airClearance:g.heightfield.cm.reduce((m,v)=>Math.max(m,v),0)/100+3,renderStep:1};
}
export function setupFor(slot,snapshot){const v=snapshot.windVector,mph=Math.hypot(v.x,v.z)/.44704;check(speed.has(snapshot.greenSpeed)&&v.y===0&&mph<=25+1e-9&&((snapshot.windModel.id==='fixed'&&snapshot.windModel.version==='1.0.0')||(snapshot.windModel.id===Wind.windModel&&snapshot.windModel.version==='3.0.0')),'unsupported conditions');
 const result={tee:slot.teeId,pin:slot.pinId,greenSpeed:speed.get(snapshot.greenSpeed),windProfile:{windModel:snapshot.windModel.id,windAngle:Math.atan2(v.z,v.x)*180/Math.PI,mph,windSeed:snapshot.seedNamespace+':'+snapshot.seed},
 dailyWeather:{sky:snapshot.precipitation==='wet'?'rain':'clear',recentPrecipMm:snapshot.precipitation==='wet'?10:snapshot.precipitation==='dry'?0:3,mph},allowDriverOverdrive:true,allowChipShots:true,allowTexasWedge:true};
 const vector=Wind.createWind(result.windProfile).sample(0,0);if(snapshot.windModel.id==='fixed')check(Math.hypot(vector.x-v.x,vector.z-v.z)<1e-9,'wind conversion mismatch');return result
}
// All trust roots are a separate exact inventory generated at build, not caller-provided manifest fields.
export async function createLabCatalog({packages,artifacts,admitted}){
 const entries=packages.map(C.frozenJSON),trust=C.frozenJSON(admitted),bytes=new Map(artifacts.map(([sha,s])=>[sha,enc.encode(s)]));check(bytes.size===artifacts.length,'duplicate artifact');check(entries.length===trust.length,'inventory length mismatch');
 const byId=new Map(),known=new Set();
 for(const pkg of entries){const m=pkg.manifest,key=m.courseId+'/'+m.packageVersion;
  check(!known.has(key)&&trust.some(a=>a.courseId===m.courseId&&a.packageVersion===m.packageVersion&&a.manifestSha256===pkg.manifestSha256),'untrusted package');known.add(key);
  await C.assertCompatible(pkg,ENGINE,PROVIDER);
  check(m.purpose==='playable'&&m.visibility==='public'&&m.lifecycle==='active'&&m.capabilities.standalone&&!m.capabilities.connectedWorld&&!m.capabilities.drivingRange&&m.holes.length===1&&m.layouts.length===1&&m.artifacts.length===1&&m.modes.every(x=>x.available===(x.modeId==='choose-hole')),'preview practice only');
  await C.assertPublicPackageAdmission(pkg,m.artifacts.map(a=>a.path),{includeManifest:true});const a=m.artifacts[0],raw=bytes.get(a.sha256);check(raw&&raw.length<=1024*1024,'missing/oversized geometry');
  await C.verifyArtifacts(pkg,new Map([[a.artifactId,raw]]));
  const g=C.frozenJSON(validateGeometry(C.parseContractJSON(new TextDecoder('utf-8',{fatal:true}).decode(raw))));
  const h=m.holes[0];check(g.courseId===m.courseId&&g.holeId===h.holeId&&g.geometryRevision===h.geometryRevision&&a.kind==='geometry'&&a.revision===g.geometryRevision&&a.artifactId===h.geometryArtifactId,'geometry scope mismatch');
  check(m.frame.min.x===g.bounds.minX&&m.frame.max.x===g.bounds.maxX&&m.frame.min.z===g.bounds.minZ&&m.frame.max.z===g.bounds.maxZ,'frame mismatch');validatePlacements(g,h);
  if(!byId.has(m.slug))byId.set(m.slug,[]);byId.get(m.slug).push({pkg,g});
 }
 const used=new Set(entries.flatMap(p=>p.manifest.artifacts.map(a=>a.sha256)));check(used.size===bytes.size,'unadmitted artifact');
 const current=[],history=[];for(const variants of byId.values()){variants.sort((a,b)=>a.pkg.manifest.packageVersion.localeCompare(b.pkg.manifest.packageVersion));current.push(variants[0].pkg);history.push(...variants.slice(1).map(v=>v.pkg))}
 await C.assertCatalog(current,history);
 function get(slug,teeId){const v=byId.get(slug)?.find(x=>x.pkg.manifest.layouts[0].slots[0].teeId===teeId);check(v,'unknown hole or tee');return v}
 function overview(slug){return byId.get(slug)?.[0]?.g}
 const list=current.map(p=>({slug:p.manifest.slug,name:p.manifest.displayName,par:p.manifest.holes[0].par,tees:p.manifest.holes[0].tees,pins:p.manifest.holes[0].pins}));
 async function open({slug,teeId,pinId,stimp=11,wind='calm',windModel='fixed',precipitation='neutral',sessionId='lab-practice',weatherRecord}){
  const {pkg,g}=get(slug,teeId),m=pkg.manifest,h=m.holes[0];const pin=h.pins.find(p=>p.pinId===pinId);check(pin&&speed.has(stimp)&&['calm','cross','head','tail','wsw'].includes(wind)&&['fixed',Wind.windModel].includes(windModel)&&['neutral','dry','wet'].includes(precipitation),'invalid practice setup');
  // Configured wind-to in local x/z. WSW blows toward ENE (67.5° clockwise from north).
  const record=validateWeather(weatherRecord),weather=playingWeather(record),weatherSha=await identity(record); stimp=weather.stimp; precipitation=weather.precipitation; windModel=Wind.windModel;
  const direction=m.frame.northHeadingRadians+3*Math.PI/8;
  const v={calm:[0,0],cross:[0,3.57632],head:[-3.57632,0],tail:[3.57632,0],wsw:[3.57632*Math.cos(direction),3.57632*Math.sin(direction)]}[wind];
  const conditions=await C.sealConditions({contractVersion:'1.0.0',snapshotId:'valentia-'+weatherSha.slice(0,40)+'-'+pinId,course:C.courseReference(pkg),realm:REALM,clock:C.challengeWindow(record.day,m.timeZone),
   ...m.conditions,windModel:{id:windModel,version:windModel==='fixed'?'1.0.0':'3.0.0'},source:'configured',seed:'valentia-'+weatherSha,temperatureC:record.temperatureC,precipitation,greenSpeed:stimp,windVector:localWind(record,m.frame.northHeadingRadians),pins:[{holeId:h.holeId,pinId,position:pin.position}]},pkg);
  const context=await C.createContext({pkg,conditions,realm:REALM,engine:ENGINE,provider:PROVIDER,kind:'practice',modeId:'choose-hole',layoutId:m.layouts[0].layoutId,holeIds:[h.holeId],practiceSessionId:sessionId},{at:record.day+'T12:00:00.000Z'});
  const c=context.context,slot=c.lineup[0],course=courseAdapter(g,slot),setup=setupFor(slot,conditions.snapshot);
  setup.windProfile.mph=weather.mph; setup.windProfile.windSeed='valentia-'+weatherSha; if(weather.gust!==null)setup.windProfile.gustMph=weather.gust; setup.dailyWeather=weather.dailyWeather;
  const session=createSession({lineup:c.lineup,courseFor:()=>course,setupFor:()=>setup,contextRef:{courseId:m.courseId,contextSha256:context.contextSha256,engine:ENGINE}});
  function animationRound(before,cmd){const r=createRound(course,{...setup,windTick:cmd.releaseTick});Object.assign(r.state,structuredClone(before.round),{windTick:cmd.releaseTick});check(r.hit(cmd.club,cmd.power,cmd.heading,cmd.position,cmd.shotType),'animation input rejected');return r}
  return Object.freeze({pkg,geometry:g,context,conditions,slot,course,setup,session,animationRound,weatherRecord:record,weatherSha})
 }
 return Object.freeze({list:C.frozenJSON(list),overview,open});
}
