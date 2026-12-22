import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {authorGeometry,groundAt,validatePlacements,validateGeometry} from './geometry.mjs';
import {ENGINE,PROVIDER,createLabCatalog} from './provider.mjs';
const policy=id=>({id,version:'1.0.0'});
const modes=['play1','play3','play9','play18','choose-hole','driving-range','cross-country'];
export async function compileLabs(source,{geometryFor=authorGeometry}={}){
 const packages=[],artifacts=[],admitted=[];
 for(const src of source){
  const geometry=validateGeometry(geometryFor(src)),serialized=C.canonicalJSON(geometry),bytes=new TextEncoder().encode(serialized),sha=await C.sha256Bytes(bytes);
  if(bytes.length>1024*1024)throw Error('Geometry budget exceeded');
  artifacts.push([sha,serialized]);
  const position=({x,z})=>({x,y:groundAt(geometry,x,z),z});
  const tees=src.tees.map(t=>({teeId:t.id,name:t.name,position:position(t),yardage:t.yardage,availability:'active'}));
  const pins=src.pins.map(t=>({pinId:t.id,name:t.name,position:position(t),placementConstraintRef:'pin-zone',availability:'active'}));
  const hole={holeId:src.holeId,courseId:src.courseId,name:src.name,par:src.par,availability:'active',visibility:'public',frameId:'local',geometryRevision:src.geometryRevision,geometryArtifactId:'geometry',assetIds:[],tees,pins};
  validatePlacements(geometry,hole);
  for(const tee of tees){
   const primary=tee.teeId==='standard',packageVersion=primary?(src.packageVersion??'1.0.0'):'1.1.0',revision=primary?(src.layoutRevision??'standard-v1'):'forward-v1';
   const m={contractVersion:'1.0.0',courseId:src.courseId,packageVersion,purpose:'playable',lifecycle:'active',slug:src.slug,displayName:src.name,aliases:[],ownerRef:'the-irish-par',visibility:'public',timeZone:'UTC',localReset:'00:00',
     engine:{providerId:PROVIDER.id,providerVersion:PROVIDER.version,supportedBuilds:[ENGINE]},frame:{frameId:'local',units:'metres',horizontalAxes:'xz',upAxis:'+y',heading:'radians-from-positive-x-toward-positive-z',northHeadingRadians:src.northHeadingRadians,origin:{x:0,y:0,z:0},min:{x:geometry.bounds.minX,y:-50,z:geometry.bounds.minZ},max:{x:geometry.bounds.maxX,y:50,z:geometry.bounds.maxZ}},
     capabilities:{standalone:true,connectedWorld:false,drivingRange:false},holes:[hole],layouts:[{layoutId:'lab-practice',name:'Technical practice',revision,availability:'active',visibility:'public',slots:[{position:1,localNumber:src.localNumber??1,holeId:hole.holeId,teeId:tee.teeId}]}],
     modes:modes.map(modeId=>({modeId,available:modeId==='choose-hole',reason:modeId==='choose-hole'?'Preview practice only':'Not supported in construction preview',...(modeId==='choose-hole'?{layoutId:'lab-practice'}:{}),ruleset:policy('lab-practice'),lineupPolicy:policy('explicit-hole'),tiePolicy:policy('not-ranked')})),
     artifacts:[{artifactId:'geometry',path:'geometry/'+src.slug+'-'+src.geometryRevision+'.json',mediaType:'application/json',kind:'geometry',revision:src.geometryRevision,sha256:sha,byteLength:bytes.length,ownerRef:'the-irish-par',rightsRef:src.presentation?.rightsRef??'original-neutral-lab',attribution:src.presentation?.attribution??'The Irish Par — original synthetic validation geometry',visibility:'public'}],
     conditions:{weatherPolicy:policy('lab-configured'),fallbackPolicy:policy('none'),pinPolicy:policy('explicit-pin'),seedNamespace:src.slug},presentation:{assetIds:[],descriptor:src.presentation?.descriptor??'Synthetic technical validation hole',designSystemVersion:'1.1.0',theme:'heritage'},access:{policy:policy('public-lab-practice'),resourceVisibility:'public'}};
   const pkg=await C.sealPackage(m);packages.push(pkg);admitted.push({courseId:m.courseId,packageVersion,manifestSha256:pkg.manifestSha256});
  }
 }
 const data={packages,artifacts,admitted};await createLabCatalog(data);return data
}
