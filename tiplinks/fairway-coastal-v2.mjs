// Fairway & Coastal Architecture V0.2. Local, asymmetric shaping of existing
// corridors. The previous green complexes, directional bunker lips and
// approved route are protected; only fairway mowing edges and adjacent ground
// outside the protected zones may change.
import * as previous from './opening-six-landforms-v1.mjs';
import {influence} from './landform-character-v2.mjs';
import {contains,edgeDistance,validateGeometry} from '../construction/geometry.mjs';
export const {modules,placements,characters}=previous;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const kernel=x=>Math.abs(x)>=1?0:(1-x*x)**2;
export const revisionNames=['opening-g7','ascent-g8','summit-g6','descent-g6','long-climb-g4','atlantic-window-g4'];
// Station along approved corridor (m), side, longitudinal half span (m),
// fairway widening (+) or intrusion (-), physical shoulder (+) or hollow (-).
// Independently placed, not a repeated wave or centreline modification.
export const profiles=[
 [[62,-1,35,-5.5,1.65],[103,1,43,5.4,-1.0],[143,-1,37,-6.1,1.8],[187,1,36,-4.8,1.4]],
 [[72,1,45,-5.8,1.6],[136,-1,55,6.2,-1.15],[193,1,36,-5.7,1.8],[243,-1,34,-6.2,1.8],[301,1,41,5.7,-1.2],[349,-1,35,-4.8,1.4]],
 [[80,-1,20,-3.8,.95],[81,1,20,3.3,-.65]],
 [[70,-1,40,-6.4,1.8],[122,1,50,6.3,-1.2],[191,1,42,-6.5,1.9],[242,-1,46,-5.8,1.55],[300,1,35,4.1,-.85]],
 [[80,-1,45,-6.4,1.85],[139,1,48,5.7,-1.05],[198,1,42,-6.5,1.9],[260,-1,49,-6.7,2.0],[322,1,48,6.7,-1.25],[391,-1,38,-5.3,1.5]],
 [[40,-1,22,-3.4,.85],[41,1,22,3.0,-.6]]
];
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
const station=(m,d,z=0)=>m.station?m.station(d,z):{x:d,z};
function features(i,g){
 const m=modules[i],ring=g.surfaces.fairway[0];
 return profiles[i].map(([d,side,span,offset,height])=>{
  const p=station(m,d),a=station(m,d-1),b=station(m,d+1),len=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,nx=-dz*side,nz=dx*side;
  let width=0;for(let t=0;t<55;t+=.25)if(contains([p.x+nx*t,p.z+nz*t],ring))width=t;
  if(width<3)throw Error('Missing fairway at named station '+i+'/'+d);
  return {p,dx,dz,nx,nz,width,span,offset,height};
 });
}
// Exact preservation of the existing complex's full shaping envelope, plus
// independently authored H2's influence, and all hazard floors/lips.
export function protection(src,g,x,z){
 const q=[x,z],f=previous.frame(src),[u,v]=f.toLocal(x,z);
 const complex=src.localNumber===2?influence(u,v):previous.envelope(u,v);
 if(complex>0)return 0;
 const b=g.bounds,seam=smooth(Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)/12);
 if(!seam)return 0;
 const feather=src.localNumber===2?Math.max(-u-80,u-52,Math.abs(v)-61):Math.max(-u-69,u-50,Math.abs(v)-53);
 let w=seam*smooth(feather/8)*smooth((gap(q,g.surfaces.green[0])-35)/24);
 if(!w)return 0;
 for(const r of [...g.surfaces.tee,...g.surfaces.sand,...g.surfaces.surround]){w*=smooth((gap(q,r)-8)/9);if(!w)return 0}
 return w;
}
function components(f,x,z){const a=x-f.p.x,b=z-f.p.z;return [a*f.dx+b*f.dz,a*f.nx+b*f.nz]}
const cache=new Map();
function make(i){
 if(cache.has(i))return cache.get(i);
 const old=previous.sources[i],g=previous.geometryFor(old),fs=features(i,g),revision='tiplinks-'+revisionNames[i],ring=g.surfaces.fairway[0];
 const revised=ring.map(([x,z])=>{
  let xx=x,zz=z;
  for(const f of fs){const [u,v]=components(f,x,z),w=kernel(u/f.span)*smooth((v-3)/Math.max(3,f.width-5));if(!w)continue;xx+=f.nx*f.offset*w;zz+=f.nz*f.offset*w}
  const w=Math.min(protection(old,g,x,z),protection(old,g,xx,zz));
  return w?[Math.round((x+(xx-x)*w)*100)/100,Math.round((z+(zz-z)*w)*100)/100]:[x,z];
 });
 const h=g.heightfield,b=g.bounds,cm=h.cm.slice(),changed=new Set();
 for(let z=b.minZ+1;z<b.maxZ;z++)for(let x=b.minX+1;x<b.maxX;x++){
  let dy=0;
  for(const f of fs){const [u,v]=components(f,x,z),k=kernel(u/f.span);if(!k||v<4)continue;
   // Shoulder follows the same movement as the mowing edge, but continues
   // across it into the native rough; safe central landing lanes are retained.
   const axis=f.width+f.offset*k*.60;
   dy+=f.height*k*kernel((v-axis)/16)*smooth((v-4)/8);
  }
  if(Math.abs(dy)<.004)continue;
  const w=protection(old,g,x,z);if(!w)continue;
  const n=(z-b.minZ)*h.nx+x-b.minX;cm[n]+=Math.round(100*dy*w);if(cm[n]!==h.cm[n])changed.add(n);
 }
 // Preserve exact protected samples even during grade relaxation.
 for(let k=0;k<32;k++)for(const n of changed)for(const o of [1,-1,h.nx,-h.nx]){
  const j=n+o;if(j<0||j>=cm.length||Math.abs(o)===1&&Math.floor(n/h.nx)!==Math.floor(j/h.nx))continue;
  const diff=cm[j]-cm[n],over=Math.abs(diff)-64;if(over<=0)continue;
  if(changed.has(j)){cm[n]+=Math.sign(diff)*Math.ceil(over/2);cm[j]-=Math.sign(diff)*Math.floor(over/2)}else cm[n]+=Math.sign(diff)*over;
 }
 const surfaces={...g.surfaces,fairway:[revised]};
 const next=validateGeometry({...g,geometryRevision:revision,surfaces,heightfield:{...h,cm}});
 cache.set(i,next);return next;
}
export const sources=previous.sources.map((s,i)=>({...s,geometryRevision:'tiplinks-'+revisionNames[i],packageVersion:['1.6.0','1.7.0','1.5.0','1.5.0','1.3.0','1.3.0'][i],presentation:{...s.presentation,descriptor:'TIPLinks Hole '+(i+1)+' · '+characters[i]+' · Fairway & Coastal Architecture V0.2'}}));
export function geometryFor(src){const i=sources.findIndex(s=>s.holeId===src.holeId&&s.geometryRevision===src.geometryRevision);if(i<0)throw Error('Unknown fairway revision');return make(i)}
