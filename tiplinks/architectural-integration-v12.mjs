// Hole 3 only — Character Preservation. Start from the last character-rich
// field (V13), not the broad V14 surround regrade. Reconnect the narrow
// cut-induced trough to the existing uphill/downhill contour. The rest of the
// estate and the other five admitted V14 packages are fixed.
import * as character from './fairway-coastal-v2.mjs';
import * as approved from './architectural-integration-v11.mjs';
import {groundAt,contains,edgeDistance,validateGeometry} from '../construction/geometry.mjs';
export const {modules,placements,characters}=approved;
export const revisionNames=approved.revisionNames.map((n,i)=>i===2?'summit-g8':n);
const index=2,original=character.sources[index],revised={...approved.sources[index],geometryRevision:'tiplinks-summit-g8',packageVersion:'1.7.0',presentation:{...original.presentation,descriptor:'TIPLinks Hole 3 · Exposed crown · Architectural Integration V1.2 — Character Preservation'}};
export const sources=approved.sources.map((s,i)=>i===index?revised:s);
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const hermite=(a,b,da,db,t,l)=>{const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a+(t3-2*t2+t)*l*da+(-2*t3+3*t2)*b+(t3-t2)*l*db};
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
// A narrow native join, never a broad green-complex envelope. The maximum
// radial reach is 8m; all land outside this band is exactly the V13 geometry.
export const seamReach=8;
export function seamProfile(g,p,x,z){
 const dx=x-p.x,dz=z-p.z,r=Math.hypot(dx,dz),a=dx/r,c=dz/r,point=t=>[p.x+a*t,p.z+c*t];
 let lo=0,hi=r;for(let i=0;i<18;i++){const m=(lo+hi)/2;if(contains(point(m),g.surfaces.green[0]))lo=m;else hi=m}
 const edge=(lo+hi)/2,d=r-edge;if(d>=seamReach||d<=0)return null;
 const sample=t=>groundAt(g,...point(edge+t));
 // Quantify the anomalous local V-shaped trough. No correction for a
 // gently changing directional slope. An abrupt step into a real
 // lower hollow is repaired at the step, without filling the hollow.
 const y0=sample(.5),inner=(sample(.5)-sample(-2.5))/3;
 const h=[1,2,3,4,5,6,7,8].map(sample);
 const abrupt=Math.max(...h.slice(1,4).map((y,i)=>Math.abs(y-2*h[i]+(i===0?y0:h[i-1]))));
 const excessDrop=Math.max(...h.slice(0,4).map((y,i)=>y0+inner*(i+.5)-y));
 const strength=smooth((abrupt-.055)/.16)*smooth((excessDrop-.07)/.23);
 if(strength===0)return null;
 // Match the original slope AND elevation at the join's outer end, not
 // the height of a remote crest. A rising shoulder remains a rising shoulder;
 // a fallaway remains a fallaway. No global slope/flatness target.
 const end=seamReach,y1=sample(end),outer=(sample(end+.9)-sample(end-.9))/1.8;
 const target=hermite(y0,y1,inner,outer,clamp((d-.5)/(end-.5)),end-.5);
 return {target,strength,d};
}
let cache;
export function geometryFor(src){
 if(src.holeId!==revised.holeId||src.geometryRevision!==revised.geometryRevision)return approved.geometryFor(src);
 if(cache)return cache;
 const g=character.geometryFor(original),b=g.bounds,h=g.heightfield,ring=g.surfaces.green[0],p=original.pins.find(pin=>pin.id==='centre'),cm=h.cm.slice(),changed=new Set();
 for(let z=Math.floor(Math.min(...ring.map(q=>q[1]))-seamReach);z<=Math.ceil(Math.max(...ring.map(q=>q[1]))+seamReach);z++)for(let x=Math.floor(Math.min(...ring.map(q=>q[0]))-seamReach);x<=Math.ceil(Math.max(...ring.map(q=>q[0]))+seamReach);x++){
  if(x<=b.minX||x>=b.maxX||z<=b.minZ||z>=b.maxZ)continue;
  const q=[x,z],d=gap(q,ring);if(d<=1.45||d>=seamReach||approved.isProtected(g,x,z))continue;
  const profile=seamProfile(g,p,x,z);if(!profile)continue;
  const n=(z-b.minZ)*h.nx+x-b.minX,y=h.cm[n]/100;
  let weight=profile.strength*smooth((d-1.45)/.65);
  // An approved directional lip and all triangles feeding the sand are immutable.
  for(const sand of g.surfaces.sand)weight*=smooth((gap(q,sand)-1.6)/2.8);
  const next=Math.round(100*(y+(profile.target-y)*weight));if(next!==cm[n]){cm[n]=next;changed.add(n)}
 }
 // Only adjust modified vertices if necessary to remain within the existing
 // grade budget. No averaging/filtering or smoothing of surrounding land.
 for(let k=0;k<32;k++)for(const n of changed)for(const o of [1,-1,h.nx,-h.nx]){
  const j=n+o,d=cm[j]-cm[n],over=Math.abs(d)-64;if(over<=0)continue;
  if(changed.has(j)){cm[n]+=Math.sign(d)*Math.ceil(over/2);cm[j]-=Math.sign(d)*Math.floor(over/2)}else cm[n]+=Math.sign(d)*over;
 }
 return cache=validateGeometry({...g,geometryRevision:revised.geometryRevision,heightfield:{...h,cm}});
}
