// Phase A: author only the fairway/rough transition on the admitted V35 field.
// Distances along the approved routing are yards; lateral spans/offsets are metres.
// Signed side follows the local route tangent, not the world x axis.
import {modules,sources} from './homeward-ridge-v01.mjs';
import {validateGeometry,edgeDistance,slopeAt} from '../construction/geometry.mjs';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
const bump=t=>Math.abs(t)>=1?0:(1-t*t)**3;
const round=v=>Math.round(v*100)/100;
// station, side, half-length (m), mowing-edge displacement (m), relief (m),
// skew, transverse reach (m). Positive relief = dune; negative = collecting hollow.
// Individually located to avoid the already approved bunker/green complexes.
export const profiles=[
 // 10: descent to Atlantic; alternating inland shoulders and open ocean-side pockets
 [[62,-1,34,-5.0,2.15,.24,23],[112,1,39,4.4,-1.05,-.25,21],[153,-1,43,-5.8,2.65,-.34,24],[191,1,33,-3.9,1.8,.27,21],[281,-1,35,4.5,-1.10,.18,21]],
 // 11: ridge-fed landforms on inland side; sea-side recovery shelves
 [[66,-1,40,-6.1,2.75,.31,25],[119,1,44,4.6,-.92,-.19,23],[163,-1,40,-6.0,2.85,-.29,24],[205,1,32,3.4,-.8,.17,20],[288,-1,48,-5.1,2.4,.38,25],[334,1,36,4.2,-1.15,-.27,21]],
 // 12: headland, a low inland dune and open, sheltered running channel
 [[70,-1,33,-3.6,1.75,.27,20],[111,1,32,3.8,-.86,-.28,20],[133,-1,30,-3.1,1.4,-.2,19]],
 // 13: returning traverse, long ridge fingers with a pair of lay-up bowls
 [[76,-1,42,-5.5,2.7,.32,25],[128,1,43,4.7,-1.10,-.23,23],[165,-1,43,-6.3,2.75,-.37,25],[213,1,36,-4.4,1.85,.23,22],[294,-1,49,4.8,-1.2,.30,24],[337,1,41,-5.3,2.65,-.32,24],[373,1,31,3.7,-.85,.22,22],[447,-1,36,-4.5,2.15,-.24,23]],
 // 14: downhill long five; staggered dune noses frame broad landing/lay-up shelves
 [[68,1,42,-5.7,2.5,-.26,24],[121,-1,45,4.7,-1.05,.27,23],[163,1,43,-6.6,2.9,.34,26],[211,1,34,3.5,-.76,-.24,20],[286,-1,42,-5.2,2.4,-.33,24],[326,1,48,5.0,-1.22,.21,25],[369,-1,40,-5.3,2.5,.32,25],[450,1,43,-5.0,2.45,-.33,25],[482,-1,31,3.7,-.82,.20,21]],
 // 15: crossing the dune grain, an offset series of shoulders and soft collecting side
 [[65,-1,36,-4.9,2.3,.40,23],[105,1,40,-5.9,2.7,-.42,25],[155,-1,43,5.2,-1.15,-.30,23],[190,1,31,3.6,-.80,.24,23],[283,1,42,-5.4,2.45,.34,24],[303,-1,31,3.1,-.78,-.23,21]],
 // 16: saddle floor, only shape the flanking slopes; do not close the narrow entrance
 [[83,-1,24,-2.0,1.35,.22,17],[90,1,25,2.1,-.66,-.24,17]],
 // 17: rising diagonal, broad ridge-side folds rather than straight walls
 [[63,-1,38,-5.3,2.45,-.32,24],[109,1,42,4.8,-1.13,.25,23],[143,-1,36,-5.2,2.55,.31,23],[187,1,41,-5.6,2.75,-.35,25],[271,1,39,4.3,-.95,.27,23],[302,-1,33,-4.5,2.05,-.24,22]],
 // 18: finishing valley, asymmetric dunes bracket the floor with a clear central route
 [[61,1,39,-5.6,2.6,.26,24],[108,-1,43,4.8,-1.15,-.21,25],[147,1,47,-6.5,2.9,-.30,26],[206,-1,36,3.6,-.76,.26,22],[274,1,40,-5.2,2.35,.31,24],[315,-1,42,-5.5,2.7,-.33,26],[343,1,30,3.6,-.85,.19,21]]
];
function inside(x,z,r){let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes}
const box=r=>({minX:Math.min(...r.map(p=>p[0])),maxX:Math.max(...r.map(p=>p[0])),minZ:Math.min(...r.map(p=>p[1])),maxZ:Math.max(...r.map(p=>p[1]))});
const near=(b,x,z,d)=>x>=b.minX-d&&x<=b.maxX+d&&z>=b.minZ-d&&z<=b.maxZ+d;
function protect(g){
 const areas=Object.entries({tee:[4,8],green:[5,9],surround:[3,9],sand:[5,8],water:[9,10],outOfBounds:[8,10]}).flatMap(([k,[pad,fade]])=>g.surfaces[k].map(r=>({r,pad,fade,b:box(r)})));
 return (x,z)=>{
  let w=smooth(Math.min(x-g.bounds.minX,g.bounds.maxX-x,z-g.bounds.minZ,g.bounds.maxZ-z)/12);
  if(!w)return 0;
  for(const {r,pad,fade,b} of areas)if(near(b,x,z,pad+fade)){if(inside(x,z,r))return 0;w*=smooth((edgeDistance([x,z],r)-pad)/fade);if(!w)return 0}
  return w;
 };
}
function features(m,g,profile){
 return profile.map(([d,side,span,shift,relief,skew,reach])=>{
  const p=m.station(d),a=m.station(d-12),b=m.station(d+12),l=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,nx=-dz*side,nz=dx*side;
  let width=0;while(width<45&&inside(p.x+nx*width,p.z+nz*width,g.surfaces.fairway[0]))width+=.25;
  if(width<5)throw Error('No fairway at selected station '+m.spec.slug+'/'+d);
  return {p,dx,dz,nx,nz,width,span,shift,relief,skew,reach};
 });
}
function coordinates(f,x,z){const u=(x-f.p.x)*f.dx+(z-f.p.z)*f.dz,v=(x-f.p.x)*f.nx+(z-f.p.z)*f.nz;return [u-f.skew*(v-f.width),v]}
function shapeRing(r,fs,safe,old){return r.map(([x,z])=>{
 let xx=x,zz=z;for(const f of fs){const [u,v]=coordinates(f,x,z),w=bump(u/f.span)*smooth((v-5)/Math.max(3,f.width-5));let shift=f.shift*w;if(shift>0){/* Do not mow steep native dune faces into a fairway. */
    let factor=1;for(let d=.5;d<=shift+.5;d+=.5){const x1=x+f.nx*d,z1=z+f.nz*d;if(slopeAt(old,x1,z1)>.18){factor=Math.min(factor,Math.max(0,(d-1)/Math.max(.5,shift)));break}}shift*=factor;
   }xx+=f.nx*shift;zz+=f.nz*shift}
 const w=Math.min(safe(x,z),safe(xx,zz));return [round(x+(xx-x)*w),round(z+(zz-z)*w)];
})}
// Projection of proposed relief onto a local slope envelope. Existing grades
// are never globally reduced; unchanged vertices are anchors. Fairway vertices
// can have meaningful slopes, but we prohibit new runaway walls.
function constrain(base,target,fixed,kind,nx,nz){
 const cap=(a,b)=>Math.max(Math.abs(base[a]-base[b]),kind[a]&&kind[b]?13:kind[a]||kind[b]?20:65);
 function env(sign,anchors=false){
  const v=target.map((h,i)=>anchors&&!fixed[i]?100000:sign*(fixed[i]?base[i]:h));
  for(let n=0;n<nx+nz;n++){let changed=false;
   for(const reverse of [false,true])for(let j0=0;j0<nz;j0++)for(let i0=0;i0<nx;i0++){
    const x=reverse?nx-1-i0:i0,z=reverse?nz-1-j0:j0,i=z*nx+x;
    for(const j of [x?i-1:-1,x<nx-1?i+1:-1,z?i-nx:-1,z<nz-1?i+nx:-1])if(j>=0){const h=v[j]+cap(i,j);if(h<v[i]){v[i]=h;changed=true}}
   }if(!changed)break
  }return v;
 }
 const a=env(1),b=env(-1),lo=env(-1,true),hi=env(1,true);
 return target.map((h,i)=>fixed[i]?base[i]:Math.round(clamp((a[i]-b[i])/2,-lo[i],hi[i])));
}
function refine(m,old,profile){
 const fs=features(m,old,profile),safe=protect(old),surfaces={...old.surfaces,fairway:old.surfaces.fairway.map(r=>shapeRing(r,fs,safe,old))};
 const {nx,nz,cm}=old.heightfield,target=[],fixed=[],kind=[],b=old.bounds,r=surfaces.fairway[0],rb=box(r);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=b.minX+i,z=b.minZ+j,k=j*nx+i;let change=0;
  for(const f of fs){const [u,v]=coordinates(f,x,z);
   // Peak lies outside the mowing edge, with a broad toe inside it.
   // Soft asymmetric toe, never a plateau, fence, or abrupt ridge.
   const w=bump(u/f.span)*bump((v-f.width-3)/f.reach)*smooth((v-4)/9);
   change+=f.relief*w;
  }
  const protectWeight=safe(x,z),delta=Math.round(change*protectWeight*100),isShort=near(rb,x,z,1.5)&&(inside(x,z,r)||edgeDistance([x,z],r)<1.5);
  target.push(cm[k]+delta);fixed.push(delta===0);kind.push(isShort);
 }
 const field=constrain(cm,target,fixed,kind,nx,nz);
 return validateGeometry({...old,geometryRevision:'tiplinks-h'+m.sources[0].localNumber+'-back-nine-phase-a-v10',surfaces,heightfield:{...old.heightfield,cm:field}});
}
export function authorBackNine(baseline){
 const revised=[],byId=new Map();
 for(let i=9;i<18;i++){
  const manifest=baseline.packages[i].manifest,old=JSON.parse(baseline.artifacts.find(a=>a[0]===manifest.artifacts[0].sha256)[1]),h=manifest.holes[0],m=modules[i];
  const g=refine(m,old,profiles[i-9]),source={...sources[i],...g,localNumber:i+1,packageVersion:'2.0.0',layoutRevision:'standard-v2',tees:h.tees.map(t=>({id:t.teeId,name:t.name,x:t.position.x,z:t.position.z,yardage:t.yardage})),pins:h.pins.map(p=>({id:p.pinId,name:p.name,x:p.position.x,z:p.position.z})),presentation:{...sources[i].presentation,descriptor:'TIPLinks Hole '+(i+1)+' · Back Nine Fairway Architecture V1.0'}};
  revised.push(source);byId.set(h.holeId,g);
 }
 return {sources:revised,geometryFor:s=>byId.get(s.holeId)};
}
