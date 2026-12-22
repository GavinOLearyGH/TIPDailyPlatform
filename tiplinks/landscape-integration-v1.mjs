// Landscape Integration V0.1 — original Hole 2 reference prototype.
// Start with the estate's continuous ridge, not isolated green-side lobes.
// The only authored terrain is the approved H2 field; no gameplay code.
import * as previous from './green-complex-v2.mjs';
import {groundAt,contains,edgeDistance,validateGeometry} from '../construction/geometry.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const index=1,prior=previous.sources[index],m=previous.modules[index],f=previous.frame(prior);
const land=Object.freeze({approach:92,rear:48,side:64,coreAlong:24,coreAcross:19,outer:2.25});
export const study=land;
function spline(pts){
 return pts.flatMap((b,i)=>{const a=pts[(i+pts.length-1)%pts.length],c=pts[(i+1)%pts.length],d=pts[(i+2)%pts.length];return [0,.2,.4,.6,.8].map(t=>f.toHole(...b.map((v,k)=>.5*(2*v+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t))))});
}
// Short grass follows the low side of the actual ridge into the fairway,
// rather than forming a concentric apron. The established green and sand
// polygons are retained; neither an extra bunker nor a false lie is added.
const surround=spline([[24,-5],[23,6],[17,15],[6,20],[-8,22],[-24,18],[-32,12],[-40,4],[-34,-8],[-27,-13],[-17,-15],[-5,-17],[8,-19],[18,-18]]);
const revised={...prior,geometryRevision:'tiplinks-ascent-g6',packageVersion:'1.5.0',surfaces:{...prior.surfaces,surround:[surround]},presentation:{...prior.presentation,descriptor:'TIPLinks Hole 2 · The Ridge & Saddle · Landscape Integration V0.1'}};
export const sources=previous.sources.map((s,i)=>i===index?revised:s);
export const modules=previous.modules,placements=previous.placements;
export const frame=previous.frame;
// A gentle falling shelf continuous with the native downslope and crossfall.
// Small diagonal shoulder, not a set of individually flattened pin pads.
function shelf(u,v){return -.026*u-.012*v+.0008*v*v+.17*(smooth((u+.4*v+8)/21)-smooth(8/21))}
export function influence(u,v){
 return (1-smooth((-u-52)/(land.approach-52)))*(1-smooth((u-28)/(land.rear-28)))*(1-smooth((Math.abs(v)-37)/(land.side-37)));
}
let cache;
export function geometryFor(src){
 if(src.holeId!==prior.holeId)return previous.geometryFor(src);
 if(src.geometryRevision!==revised.geometryRevision)throw Error('Unknown landscape revision');
 if(cache)return cache;
 const base=previous.geometryFor(prior),b=base.bounds,h=base.heightfield,p=f.p,center=groundAt(base,p.x,p.z),rawCenter=m.rawHeight(p.x,p.z),pot=src.surfaces.sand[1],cm=h.cm.slice();
 const minX=Math.max(b.minX,Math.floor(p.x-115)),maxX=Math.min(b.maxX,Math.ceil(p.x+80)),minZ=Math.max(b.minZ,Math.floor(p.z-100)),maxZ=Math.min(b.maxZ,Math.ceil(p.z+100));
 for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++){
  const [u,v]=f.toLocal(x,z),w=influence(u,v)*smooth(Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)/12);
  if(w<=0)continue;
  const n=(z-b.minZ)*h.nx+x-b.minX,old=h.cm[n]/100,raw=center+m.rawHeight(x,z)-rawCenter;
  // Retain the long natural slope outside the shallow buildable green shelf.
  const r=Math.hypot(u/land.coreAlong,v/land.coreAcross),blend=1-smooth((r-1.05)/(land.outer-1.05));
  let target=raw+(center+shelf(u,v)-raw)*blend;
  // The single greenside pot is cut INTO the left high shoulder, with no
  // separate raised lip or collar mound. The original fairway bunker is
  // outside this work area and remains unchanged.
  if(Math.hypot(u+8,v+18.2)<10&&contains([x,z],pot))target-=.88*smooth(edgeDistance([x,z],pot)/2.7);
  cm[n]=Math.round(100*(old+w*(target-old)));
 }
 return cache=validateGeometry({...base,geometryRevision:src.geometryRevision,surfaces:src.surfaces,heightfield:{...h,cm}});
}
