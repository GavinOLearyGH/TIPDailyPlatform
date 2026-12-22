// Opening Six — Architectural Integration V1.1. The mowing plan is unchanged;
// the terrain is connected across the green boundary by grade-matched profiles
// leading into the existing surrounding land. All materials, putting surface,
// tees, pins, directional sand profiles and world-footprint seams are fixed.
import * as previous from './fairway-coastal-v2.mjs';
import {groundAt,contains,edgeDistance,validateGeometry} from '../construction/geometry.mjs';
export const {modules,placements,characters}=previous;
export const revisionNames=['opening-g8','ascent-g9','summit-g7','descent-g7','long-climb-g5','atlantic-window-g5'];
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
const hermite=(a,b,da,db,t,l)=>{const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a+(t3-2*t2+t)*l*da+(-2*t3+3*t2)*b+(t3-t2)*l*db};
const approachWidth=[24,30,25,28,26,25];
// Keep every triangle touching the putting surface, and every sample that
// controls a sand rim or floor. These are local physical constraints, not
// new material rules. The broad shoulder fades into the pot landform.
export function isProtected(g,x,z){
 const q=[x,z],b=g.bounds;
 return x<=b.minX||x>=b.maxX||z<=b.minZ||z>=b.maxZ||gap(q,g.surfaces.green[0])<=1.45||
  [...g.surfaces.sand,...g.surfaces.tee,...g.surfaces.water].some(r=>gap(q,r)<=1.6);
}
function profile(g,p,x,z,width){
 const dx=x-p.x,dz=z-p.z,r=Math.hypot(dx,dz),a=dx/r,c=dz/r;
 const point=d=>[p.x+a*d,p.z+c*d];
 let lo=0,hi=r;
 for(let k=0;k<18;k++){const m=(lo+hi)/2;if(contains(point(m),g.surfaces.green[0]))lo=m;else hi=m}
 const edge=(lo+hi)/2,b=g.bounds;
 const boundary=Math.min(a>0?(b.maxX-p.x)/a:a<0?(b.minX-p.x)/a:Infinity,c>0?(b.maxZ-p.z)/c:c<0?(b.minZ-p.z)/c:Infinity);
 // At the existing green use the actual inner tangent; at the far end
 // use the existing topographic elevation and tangent, not a flat target.
 const start=edge+.35,end=Math.min(edge+width,boundary-1.5),length=end-start;
 if(length<6||r>=end)return null;
 const sample=d=>groundAt(g,...point(d)),y0=sample(start),y1=sample(end);
 const inGrade=(sample(edge-.3)-sample(edge-3.3))/3;
 const outGrade=(sample(end+1.2)-sample(end-1.2))/2.4;
 return hermite(y0,y1,inGrade,outGrade,clamp((r-start)/length),length);
}
const cache=new Map();
function make(i){
 if(cache.has(i))return cache.get(i);
 const old=previous.sources[i],g=previous.geometryFor(old),b=g.bounds,h=g.heightfield,ring=g.surfaces.green[0],p=old.pins.find(p=>p.id==='centre'),cm=h.cm.slice(),changed=new Set(),width=approachWidth[i];
 const minX=Math.max(b.minX+1,Math.floor(Math.min(...ring.map(q=>q[0]))-width)),maxX=Math.min(b.maxX-1,Math.ceil(Math.max(...ring.map(q=>q[0]))+width));
 const minZ=Math.max(b.minZ+1,Math.floor(Math.min(...ring.map(q=>q[1]))-width)),maxZ=Math.min(b.maxZ-1,Math.ceil(Math.max(...ring.map(q=>q[1]))+width));
 for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++){
  const q=[x,z],d=gap(q,ring);if(d<=1.45||d>=width||isProtected(g,x,z))continue;
  const target=profile(g,p,x,z,width);if(target===null)continue;
  const h0=groundAt(g,x,z);
  let w=smooth((d-1.45)/.7)*smooth(Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)/5);
  for(const sand of [...g.surfaces.sand,...g.surfaces.tee,...g.surfaces.water])w*=smooth((gap(q,sand)-1.6)/7);
  const n=(z-b.minZ)*h.nx+x-b.minX;
  cm[n]=Math.round(100*(h0+(target-h0)*w));if(cm[n]!==h.cm[n])changed.add(n);
 }
 // Jacobi filtering of the authored transition only, with the original
 // immutable contour/lie/seam constraints. Removes triangle-scale knuckles
 // from radial interpolation while retaining longer, directional landforms.
 for(let k=0;k<4;k++){
  const next=cm.slice();
  for(const n of changed){const average=(cm[n-1]+cm[n+1]+cm[n-h.nx]+cm[n+h.nx])/4;next[n]=Math.round(cm[n]*.65+average*.35)}
  for(const n of changed)cm[n]=next[n];
 }
 // Validate at the existing contract grade budget; never move a protected node.
 for(let k=0;k<44;k++)for(const n of changed)for(const o of [1,-1,h.nx,-h.nx]){
  const j=n+o;if(j<0||j>=cm.length||Math.abs(o)===1&&Math.floor(n/h.nx)!==Math.floor(j/h.nx))continue;
  const d=cm[j]-cm[n],over=Math.abs(d)-64;if(over<=0)continue;
  if(changed.has(j)){cm[n]+=Math.sign(d)*Math.ceil(over/2);cm[j]-=Math.sign(d)*Math.floor(over/2)}else cm[n]+=Math.sign(d)*over;
 }
 const next=validateGeometry({...g,geometryRevision:'tiplinks-'+revisionNames[i],heightfield:{...h,cm}});
 cache.set(i,next);return next;
}
export const sources=previous.sources.map((s,i)=>({...s,geometryRevision:'tiplinks-'+revisionNames[i],packageVersion:['1.7.0','1.8.0','1.6.0','1.6.0','1.4.0','1.4.0'][i],presentation:{...s.presentation,descriptor:'TIPLinks Hole '+(i+1)+' · '+characters[i]+' · Architectural Integration V1.1'}}));
export function geometryFor(src){const i=sources.findIndex(s=>s.holeId===src.holeId&&s.geometryRevision===src.geometryRevision);if(i<0)throw Error('Unknown integration revision');return make(i)}
