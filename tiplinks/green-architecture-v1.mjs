// TIPLinks Green Architecture & Short Game V0.1. Course authoring only.
// Start with the approved fairway heightfields, preserve their horizontal data,
// and sculpt this compact green/fringe layer. No engine or lie changes.
import * as fairway from './ground-game-v1.mjs';
import {clusterView as baseView,placements} from './cluster-v5-base.mjs';
import {paintGroundGame} from './ground-game-paint-v1.mjs';
import {contains,edgeDistance,groundAt,surfaceAt,validateGeometry} from '../construction/geometry.mjs';
export {placements};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const dome=(u,v,a,b,rx,rz,h)=>h*Math.max(0,1-((u-a)/rx)**2-((v-b)/rz)**2)**2;
// Positive u points along the final approach; positive v is right of it.
export const characters=Object.freeze(['Receptive camber','Diagonal shelves','Asymmetric crown','Partial punchbowl']);
const profiles=[
 (u,v)=>dome(u,v,0,9,17,12,.24)-dome(u,v,1,-6,18,10,.16)+dome(u,v,11,-2,10,14,.12),
 (u,v)=>.26*(smooth((u+.32*v+6.5)/9)-.5)+dome(u,v,8,-8,14,10,.18)-dome(u,v,-9,8,12,10,.09),
 (u,v)=>dome(u,v,1,-2,19,15,.38)-dome(u,v,4,12,18,9,.23)+dome(u,v,-2,-12,15,9,.16),
 (u,v)=>-dome(u,v,-1,1,15,11,.36)+dome(u,v,2,-11,19,10,.26)+dome(u,v,6,12,15,10,.28)+dome(u,v,14,0,10,14,.22)-dome(u,v,-12,7,12,9,.16)
];
// The pin's immediate grade is intentional and modest; more movement is
// allowed between zones. These are local axes, each value is m/m.
const slopes=[
 [[.010,.010],[.012,.006],[.006,-.013]],
 [[.009,-.010],[.012,.005],[.008,-.012]],
 [[-.008,.012],[.013,.005],[-.010,-.010]],
 [[.010,.009],[.009,-.010],[-.010,.009]]
];
export const sources=fairway.sources.map((s,i)=>({...s,
 geometryRevision:['tiplinks-opening-g4','tiplinks-ascent-g4','tiplinks-summit-g3','tiplinks-descent-g3'][i],
 packageVersion:i<2?'1.3.0':'1.2.0',
 presentation:{...s.presentation,descriptor:'TIPLinks Hole '+(i+1)+' · Green Architecture & Short Game V0.1'}
}));
function frame(src){
 const p=src.pins.find(p=>p.id==='centre'),a=src.aimPoints.at(-2)??[0,0],angle=Math.atan2(p.z-a[1],p.x-a[0]);
 return {p,c:Math.cos(angle),s:Math.sin(angle)};
}
export function geometryFor(src){
 const i=sources.findIndex(s=>s.holeId===src.holeId);if(i<0)throw Error('Unknown green architecture');
 const base=fairway.geometryFor(fairway.sources[i]),{bounds:b,heightfield:h}=base;
 const {p,c,s}=frame(src),green=src.surfaces.green[0],surround=src.surfaces.surround[0];
 const protectedRings=['tee','sand','water','outOfBounds'].flatMap(k=>src.surfaces[k]);
 const coords=(x,z)=>[c*(x-p.x)+s*(z-p.z),-s*(x-p.x)+c*(z-p.z)];
 const weight=(x,z)=>{
  const q=[x,z],inside=contains(q,green),distance=edgeDistance(q,green);
  if(!inside&&(distance>=6||!contains(q,surround)))return 0;
  const surroundWeight=contains(q,surround)?smooth(edgeDistance(q,surround)/3):0;
  let w=inside?Math.max(smooth(distance/3),surroundWeight):(1-smooth(distance/6))*surroundWeight;
  for(const r of protectedRings){if(contains(q,r))return 0;w*=smooth(edgeDistance(q,r)/3)}
  return w;
 };
 const raw=(x,z)=>profiles[i](...coords(x,z))*weight(x,z)*[.65,.65,.75,.48][i];
 const design=(x,z)=>groundAt(base,x,z)+raw(x,z);
 const pins=src.pins.map((pin,j)=>{
  const gx=(design(pin.x+1,pin.z)-design(pin.x-1,pin.z))/2,gz=(design(pin.x,pin.z+1)-design(pin.x,pin.z-1))/2;
  const grade=[gx*c+gz*s,-gx*s+gz*c],mag=Math.hypot(...grade);
  return {...pin,level:design(pin.x,pin.z),grade:mag<.008?slopes[i][j]:grade.map(n=>n*Math.min(1,.016/mag))};
 });
 let cm=h.cm.map((v,j)=>{
  const x=b.minX+j%h.nx,z=b.minZ+Math.floor(j/h.nx);
  if(Math.abs(x-p.x)>37||Math.abs(z-p.z)>37)return v;
  if(!weight(x,z))return v;
  let y=design(x,z);
  // Blend to a gentle local plane, preserving each pin's designed elevation.
  // Smooth shoulders avoid narrow artificial rings around the pin.
  for(const pin of pins){
   const dx=x-pin.x,dz=z-pin.z,d=Math.hypot(dx,dz);
   if(d>=5.6)continue;
   const [gu,gv]=pin.grade;
   const target=pin.level+gu*(c*dx+s*dz)+gv*(-s*dx+c*dz);
   const blend=1-smooth((d-2.1)/3.5);
   y+=(target-y)*blend;
  }
  return Math.round(100*y);
 });
 // Relax excessive transitions on the putting surface; the fixed centimetre
 // grid is the source of truth. The very fastest preset has ~5.6% static
 // grade budget, so reserve some margin. Do not flatten the entire green.
 const nodes=[];
 for(let z=Math.floor(p.z-24);z<=Math.ceil(p.z+24);z++)for(let x=Math.floor(p.x-24);x<=Math.ceil(p.x+24);x++){
  if(surfaceAt(base,x,z)!=='green')continue;
  nodes.push((z-b.minZ)*h.nx+x-b.minX);
 }
 const active=new Set(nodes),fixed=new Set(nodes.filter(n=>pins.some(pin=>Math.hypot(b.minX+n%h.nx-pin.x,b.minZ+Math.floor(n/h.nx)-pin.z)<=2.75)));
 // Project excessive neighbor gradients onto a 4.7% grade budget, in
 // cardinal and diagonal directions, before quantizing the final field.
 for(let k=0;k<60;k++)for(const n of nodes)for(const [step,limit] of [[1,4.0],[h.nx,4.0],[h.nx+1,5.65],[h.nx-1,5.65]]){
  if(!active.has(n+step))continue;
  const diff=cm[n+step]-cm[n],extra=(Math.abs(diff)-limit)/2;
  if(extra>0){const a=fixed.has(n),b=fixed.has(n+step),adjustment=Math.sign(diff)*extra;if(!a)cm[n]+=adjustment*(b?2:1);if(!b)cm[n+step]-=adjustment*(a?2:1)}
 }
 cm=cm.map(Math.round);
 return validateGeometry({...base,geometryRevision:src.geometryRevision,heightfield:{...h,cm}});
}
export const clusterView=(active,catalog)=>baseView(active,catalog,{revisionSources:sources,paintCourse:paintGroundGame});
