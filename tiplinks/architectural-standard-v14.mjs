// Opening Six V1.4 — the approved Summit seam method, applied to the
// character-rich pre-V1.1 landforms, not the flattened transition fields.
// H3's signed V1.3 geometry is carried forward unmodified.
import * as prior from './architectural-integration-v13.mjs';
import * as character from './fairway-coastal-v2.mjs';
import {contains,edgeDistance,validateGeometry} from '../construction/geometry.mjs';
export const {modules,placements,characters}=prior;
export const revisionNames=['opening-g9','ascent-g10','summit-g9','descent-g8','long-climb-g6','atlantic-window-g6'];
export const sources=prior.sources.map((s,i)=>i===2?s:{...s,geometryRevision:'tiplinks-'+revisionNames[i],packageVersion:['1.8.0','1.9.0','1.8.0','1.7.0','1.5.0','1.5.0'][i],presentation:{...s.presentation,descriptor:'TIPLinks Hole '+(i+1)+' · '+characters[i]+' · Opening Six Architectural Standard V1.4'}});
export const seamReach=8;
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function segments(a,b,c,d){
 const lo=(a,b,c,d)=>Math.max(Math.min(a,b),Math.min(c,d))<=Math.min(Math.max(a,b),Math.max(c,d))+1e-9;
 return lo(a[0],b[0],c[0],d[0])&&lo(a[1],b[1],c[1],d[1])&&cross(a,b,c)*cross(a,b,d)<=1e-9&&cross(c,d,a)*cross(c,d,b)<=1e-9;
}
function touches(tri,ring){
 if(tri.some(p=>contains(p,ring))||ring.some(p=>tri.every((q,i)=>cross(q,tri[(i+1)%3],p)>=-1e-9)))return true;
 return tri.some((q,i)=>ring.some((p,j)=>segments(q,tri[(i+1)%3],p,ring[(j+1)%ring.length])));
}
// Exact protection of triangles intersecting the actual mowing polygon,
// rather than freezing an extra polygon-shaped fringe collar.
export function greenVertices(g){
 const ring=g.surfaces.green[0],b=g.bounds,h=g.heightfield,indices=new Set();
 const minX=Math.floor(Math.min(...ring.map(q=>q[0])))-1,maxX=Math.ceil(Math.max(...ring.map(q=>q[0])))+1;
 const minZ=Math.floor(Math.min(...ring.map(q=>q[1])))-1,maxZ=Math.ceil(Math.max(...ring.map(q=>q[1])))+1;
 for(let z=minZ;z<maxZ;z++)for(let x=minX;x<maxX;x++){
  if(gap([x+.5,z+.5],ring)>Math.SQRT1_2+1e-8)continue;
  const n=(z-b.minZ)*h.nx+x-b.minX;
  if(touches([[x,z],[x+1,z],[x+1,z+1]],ring))for(const id of [n,n+1,n+h.nx+1])indices.add(id);
  if(touches([[x,z],[x+1,z+1],[x,z+1]],ring))for(const id of [n,n+h.nx+1,n+h.nx])indices.add(id);
 }
 return indices;
}
// Minimize discrete bending (xx, zz and mixed partial terms) with all
// boundary heights held to the admitted field. Unlike independent radial
// profiles, a shared sparse solve couples neighbouring rows and columns.
// A weak data term retains local relief while the hard outer anchors retain
// the entire native dune/approach landform. No explicit flatness objective.
function solve(g){
 const h=g.heightfield,b=g.bounds,ring=g.surfaces.green[0],fixed=greenVertices(g),nx=h.nx,cm=h.cm.slice(),ids=[],local=new Map();
 const protectedRings=[...g.surfaces.sand,...g.surfaces.tee,...g.surfaces.water];
 for(let z=Math.max(b.minZ+2,Math.floor(Math.min(...ring.map(q=>q[1]))-seamReach));z<=Math.min(b.maxZ-2,Math.ceil(Math.max(...ring.map(q=>q[1]))+seamReach));z++)for(let x=Math.max(b.minX+2,Math.floor(Math.min(...ring.map(q=>q[0]))-seamReach));x<=Math.min(b.maxX-2,Math.ceil(Math.max(...ring.map(q=>q[0]))+seamReach));x++){
  const n=(z-b.minZ)*nx+x-b.minX,q=[x,z];
  if(fixed.has(n)||contains(q,ring)||gap(q,ring)>=seamReach||protectedRings.some(r=>gap(q,r)<=1.6))continue;
  local.set(n,ids.length);ids.push(n);
 }
 const N=ids.length,terms=[],rhs=new Float64Array(N),diag=new Float64Array(N);
 const add=(pairs,weight,target=0)=>{
  let constant=-target,free=[];
  for(const [n,c] of pairs){const i=local.get(n);if(i===undefined)constant+=cm[n]*c;else free.push([i,c])}
  if(!free.length)return;
  for(const [i,c] of free){rhs[i]-=weight*c*constant;diag[i]+=weight*c*c}
  terms.push({free,weight});
 };
 const centres=new Set();for(const n of ids)for(const o of [0,1,-1,nx,-nx,nx+1,nx-1,-nx+1,-nx-1])centres.add(n+o);
 for(const n of centres){
  add([[n-1,1],[n,-2],[n+1,1]],1);
  add([[n-nx,1],[n,-2],[n+nx,1]],1);
  // Integral Hessian Frobenius norm: two times mixed derivative squared.
  add([[n,1],[n+1,-1],[n+nx,-1],[n+nx+1,1]],2);
 }
 for(const n of ids)add([[n,1]],.012,cm[n]);
 const dot=(a,b)=>a.reduce((s,x,j)=>s+x*b[j],0),mul=(x,out)=>{out.fill(0);for(const {free,weight} of terms){let q=0;for(const [i,c] of free)q+=x[i]*c;for(const [i,c] of free)out[i]+=weight*q*c}return out};
 const x=Float64Array.from(ids,n=>cm[n]),ax=new Float64Array(N),r=new Float64Array(N);
 mul(x,ax);for(let i=0;i<N;i++)r[i]=rhs[i]-ax[i];
 const z=Float64Array.from(r,(v,i)=>v/diag[i]),d=z.slice(),ad=new Float64Array(N);
 let rz=dot(r,z);
 for(let k=0;k<1000&&dot(r,r)>1e-12;k++){
  mul(d,ad);const alpha=rz/dot(d,ad);
  for(let j=0;j<N;j++){x[j]+=alpha*d[j];r[j]-=alpha*ad[j];z[j]=r[j]/diag[j]}
  const next=dot(r,z),beta=next/rz;for(let j=0;j<N;j++)d[j]=z[j]+beta*d[j];rz=next;
 }
 for(let i=0;i<N;i++)cm[ids[i]]=Math.round(x[i]);
 // Only project over-budget edges within the solve region. Existing
 // sand faces, putting triangles and estate anchors never move.
 for(let k=0;k<64;k++){
  let corrections=0;
  for(const n of ids)for(const o of [1,-1,nx,-nx]){
   const j=n+o,d=cm[j]-cm[n],over=Math.abs(d)-65;
   if(over<=0)continue;
   if(local.has(j)){cm[n]+=Math.sign(d)*Math.ceil(over/2);cm[j]-=Math.sign(d)*Math.floor(over/2)}
   else cm[n]+=Math.sign(d)*over;
   corrections++;
  }
  if(!corrections)break;
 }
 return cm;
}
const cache=new Map();
export function geometryFor(src){
 const i=sources.findIndex(s=>s.holeId===src.holeId&&s.geometryRevision===src.geometryRevision);
 if(i<0)throw Error('Unknown opening six revision');
 if(i===2)return prior.geometryFor(prior.sources[2]);
 if(cache.has(i))return cache.get(i);
 const g=character.geometryFor(character.sources[i]),cm=solve(g);
 const geometry=validateGeometry({...g,geometryRevision:src.geometryRevision,heightfield:{...g.heightfield,cm}});
 cache.set(i,geometry);return geometry;
}
