// Read-only inspection of the exact eighteen-hole admitted geometry and current estate.
// All eighteen course surfaces are admitted; the plan is read-only.
import {viewpoints as atlanticViewpoints,groundColor as nativeColor,visualMaterial as nativeMaterial,noise} from '../atlantic/model.mjs';
import {modules,clusterView} from '../tiplinks/estate-vegetation-cluster-v10.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {clusterData} from '../tiplinks/cluster-v38.generated.mjs';
import {surfaceAt} from '../construction/geometry.mjs';
import {SITE,coastX,estateHeight as playableHeight,crest} from '../tiplinks/southern-ridge-v07.mjs';
import {coastColor} from '../tiplinks/estate-vegetation-coast-v10.mjs';
import {linksColor} from '../tiplinks/landscape.mjs';
import {createPlantField,estatePlants,duneColor,habitatAt} from '../tiplinks/estate-vegetation-v10.mjs';
import {proposed,intentions,distance,station,routeLength} from '../tiplinks/routing-v09.mjs';
export {SITE,noise,coastX};
export let routes=[],viewpoints=[],measurements=[],connections=[];
let entries=[],scene,owner,plantField;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const worldPoint=(m,p)=>{const w=m.toWorld(p[0],p[1]);return [w.x,w.z]};
const at=(id,name,p,look)=>({id,name,mode:'ground',x:p[0],z:p[1],yaw:Math.atan2(look[0]-p[0],p[1]-look[1]),pitch:0});
export async function loadTerrain(){
 // The V21 terrain module already loads the V0.4 raster at import time.
 const c=await createLabCatalog(clusterData);
 owner=modules[0];
 const active=await c.open({slug:owner.spec.slug,teeId:'standard',pinId:'centre'});
 scene=clusterView(active,c);plantField=createPlantField(modules,c);field.clear();
 entries=modules.map((m,i)=>{
  const g=c.overview(m.spec.slug),b=g.bounds,manifest=clusterData.packages[i].manifest.holes[0];
  const corners=[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]].map(p=>worldPoint(m,p));
  const extent={minX:Math.min(...corners.map(p=>p[0])),maxX:Math.max(...corners.map(p=>p[0])),minZ:Math.min(...corners.map(p=>p[1])),maxZ:Math.max(...corners.map(p=>p[1]))};
  const tee=worldPoint(m,[manifest.tees[0].position.x,manifest.tees[0].position.z]),green=worldPoint(m,[manifest.pins.find(p=>p.pinId==='centre').position.x,manifest.pins.find(p=>p.pinId==='centre').position.z]);
  const points=i>=9?proposed[i-9].points:[tee,...g.aimPoints.map(p=>worldPoint(m,p)),green];
  const surfaces=Object.fromEntries(Object.entries(g.surfaces).map(([k,rings])=>[k,rings.map(r=>r.map(p=>worldPoint(m,p)))]));
  return {m,g,b,extent,n:i+1,tee,green,points,surfaces,par:manifest.par,yards:manifest.tees[0].yardage,status:'built',name:i>=9?proposed[i-9].name:'Hole '+(i+1),intention:i>=9?intentions[i-9]:'Admitted front-nine geometry.'};
 });
 routes=entries.map(({m,g,b,extent,...r})=>r);
 // Actual sampled centreline, including the course's admitted elevations.
 measurements=routes.map(r=>{
  const path={...r,points:r.points.filter((p,i)=>i===0||distance(p,r.points[i-1])>.01)};
  const len=routeLength(path.points)/.9144,at=y=>y<=0?path.points[0]:y>=len?path.points.at(-1):station(path,y).point;
  const profile=Array.from({length:Math.max(2,Math.ceil(len/5))+1},(_,i)=>{
   const d=len*i/Math.max(2,Math.ceil(len/5));return [d,elevation(...at(d))];
  });
  const hs=profile.map(p=>p[1]),teeElevation=elevation(...r.tee),greenElevation=elevation(...r.green);
  const landing=r.par===3?[]:[225,...(r.par===5?[400]:[])].filter(d=>d<len-20).map(yards=>({yards,point:at(yards),height:elevation(...at(yards))}));
  const n=profile.length-1,grade=(i)=>100*Math.abs(profile[i+1][1]-profile[i][1])/((profile[i+1][0]-profile[i][0])*.9144);
  const maxGrade=Math.max(...Array.from({length:n},(_,i)=>grade(i)));
  return {n:r.n,par:r.par,yards:r.yards,profile,teeElevation,greenElevation,min:Math.min(...hs),max:Math.max(...hs),maxGrade,landing};
 });
 routes.forEach((r,i)=>r.study=measurements[i]);
 connections=routes.map(r=>{const next=routes[r.n%18],a=r.green,b=next.tee;return {from:r.n,to:next.n,points:[a,b],metres:distance(a,b)};});
 viewpoints=[{...atlanticViewpoints.find(p=>p.id==='estate'),name:'Full estate aerial',id:'estate',x:1000,z:885,distance:2950,pitch:1.07},
  {...atlanticViewpoints[0],name:'Northern headland aerial'},
  {id:'great-ridge-aerial',name:'Great inland ridge aerial',mode:'aerial',x:850,z:430,yaw:1.33,pitch:.74,distance:1460},
  {id:'southern-headland-aerial',name:'Southern headland aerial',mode:'aerial',x:640,z:1450,yaw:1.08,pitch:.83,distance:1150},
  {id:'southern-ridge-aerial',name:'Southern Inland Ridge · aerial',mode:'aerial',x:1050,z:1240,yaw:1.04,pitch:.66,distance:1350},
  at('southern-ridge-crest','Southern Inland Ridge · crest',crest(1150),[770,1360]),
  at('h11-ridge','Hole 11 landing · inland outlook',[730,1212],crest(900)),
  at('great-ridge','Great inland ridge crest',[920,565],[337,168]),
  at('south-outlook','Southern headland · Atlantic outlook',[435,1580],[0,1580]),
  at('h13-landing2','13 · Second landing shelf',[904,1475],[1018,1465]),
  at('h14-landing2','14 · Valley lay-up',[1470,1521],[1598,1524]),
  at('h16-saddle','16 · Saddle floor',[1380,1251],[1437.6,1223.4]),
  at('h17-crest','17 · Diagonal landing crest',[1650,1098],[1740.4,945]),
  at('h18-valley','18 · Homeward valley',[1509.4,791.3],[1348,842]),
  ...routes.flatMap(r=>{
   const name=r.n+' · '+(r.status==='built'?'Built':'Proposed'),mid=r.study?.landing[0]?.point??r.points[Math.floor(r.points.length/2)];
   const target=r.points[1]??r.green;
   return [at('h'+r.n+'-tee',name+' tee',r.tee,target),...(r.par!==3&&mid!==r.green?[at('h'+r.n+'-landing',name+' corridor',mid,r.green)]:[]),at('h'+r.n+'-green',name+' green site',r.green,r.tee)];
  }),atlanticViewpoints.at(-1)];
}
function localEntry(x,z){
 for(const e of entries){const b=e.extent;if(x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ)continue;
  const q=e.m.fromWorld({x,y:0,z});if(q.x>=e.b.minX&&q.x<=e.b.maxX&&q.z>=e.b.minZ&&q.z<=e.b.maxZ)return {e,q}}
 return null;
}
const field=new Map();
export function elevation(x,z){
 if(!scene)throw Error('Estate not loaded');
 // Outside every 26 m boundary-blend margin, the exact same estate sampler
 // applies. Inside use the connected scene, including the actual hole heights.
 if(!entries.some(({extent:b})=>x>=b.minX-26&&x<=b.maxX+26&&z>=b.minZ-26&&z<=b.maxZ+26))return playableHeight(x,z);
 const key=x+','+z;if(field.has(key))return field.get(key);
 const p=owner.fromWorld({x,y:0,z}),h=scene.ground(p.x,p.z)+owner.spec.transform.translation.y;
 if(field.size<180000)field.set(key,h);return h;
}
export const sampleHeight=elevation;
export function surface(x,z){
 const hit=localEntry(x,z);return hit?surfaceAt(hit.e.g,hit.q.x,hit.q.z):'rough';
}
export function groundColor(x,z,h=elevation(x,z)){
 if(h<=0)return [.16,.35,.40];
 const kind=surface(x,z),outside=Math.max(0,-x,x-SITE.width,-z,z-SITE.depth);
 // Extend the same rough palette across the surrounding apron, then fade
 // gradually into the natural backdrop; no rectangular estate color seam.
 if(outside>=600)return nativeColor(x,z,h);
 const color=(kind==='rough'?(coastColor(x,z)??duneColor(x,z)):linksColor(kind,x,z)).map(v=>v/255);
 if(outside===0)return color;
 const t=clamp((outside-30)/570,0,1),blend=t*t*(3-2*t),natural=nativeColor(x,z,h);
 return color.map((v,i)=>v*(1-blend)+natural[i]*blend);
}
export function visualMaterial(x,z,h=elevation(x,z)){
 if(surface(x,z)!=='rough')return 'short grass';
 const habitat=habitatAt(x,z);return habitat.gorse>.25?'gorse':habitat.exposed>.49?'marram':'fescue';
}

export function plantsInBox(box){if(!plantField)throw Error('Estate not loaded');return estatePlants(box,plantField,elevation)}
