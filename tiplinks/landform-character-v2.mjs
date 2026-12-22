// Hole 2 prototype V0.2: sculpt a connected ridge and saddle, not a flat shelf.
// All coordinates are metres in the established final-approach frame.
import * as integrated from './landscape-integration-v1.mjs';
import * as complex from './green-complex-v2.mjs';
import {groundAt,contains,edgeDistance,validateGeometry} from '../construction/geometry.mjs';
const prior=integrated.sources[1],f=integrated.frame(prior);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const bell=(x,w)=>Math.exp(-((x/w)**2)); // finite via the envelope below
const revised={...prior,geometryRevision:'tiplinks-ascent-g7',packageVersion:'1.6.0',presentation:{...prior.presentation,descriptor:'TIPLinks Hole 2 · The Ridge & Saddle · Landform Character V0.2'}};
export const sources=integrated.sources.map((s,i)=>i===1?revised:s);
export const {modules,placements,frame}=integrated;
export function influence(u,v){
 return (1-smooth((-u-48)/32))*(1-smooth((u-32)/20))*(1-smooth((Math.abs(v)-39)/22));
}
// Physical bunker profiles, directional toward the pin. The grass-side
// shoulder peaks at its greenward edge; the open side remains lower.
// A sloping sand face and real lowered floor make the lip affect the ball.
export function bunkerFrames(src){return src.surfaces.sand.map((ring,i)=>{
 const c=ring.reduce((a,p)=>[a[0]+p[0]/ring.length,a[1]+p[1]/ring.length],[0,0]),d=Math.hypot(f.p.x-c[0],f.p.z-c[1]),dir=[(f.p.x-c[0])/d,(f.p.z-c[1])/d];
 const radius=Math.max(...ring.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])));
 return {ring,c,dir,radius,i}
})}
function bunkerDelta(q,{ring,c,dir,radius,i},green){
 const dx=q[0]-c[0],dz=q[1]-c[1],r=Math.hypot(dx,dz);
 if(r>radius+6)return 0;
 const inside=contains(q,ring),de=edgeDistance(q,ring),gd=contains(q,green)?0:edgeDistance(q,green);
 const face=smooth(.5+.7*(dx*dir[0]+dz*dir[1])/Math.max(1,r));
 // Long taper into the dune body. Do not put a ring around the whole pot.
 const lip=.73*face* (inside?1-smooth(de/1.8):1-smooth(de/5.5))*smooth(gd/3);
 const cut=inside?.65*smooth(de/3.1):0;
 return lip-cut;
}
// The small greenside pot is cut down through the actual dune flank, with
// a low entry and higher steep greenward face. Outside sand the cut feathers
// back into the continuous ridge. Its floor is a real collidable heightfield.
function potProfile(q,y,cy,pot,green){
 const {ring,c,dir,radius}=pot,dx=q[0]-c[0],dz=q[1]-c[1],r=Math.hypot(dx,dz);
 if(r>radius+9)return y;
 const inside=contains(q,ring),de=edgeDistance(q,ring),gd=contains(q,green)?0:edgeDistance(q,green);
 const front=smooth(.5+.7*(dx*dir[0]+dz*dir[1])/Math.max(1,r));
 const entry=smooth(.5-.7*(f.c*dx+f.s*dz)/Math.max(1,r));
 const edge=cy+.43+.75*front-.35*entry;
 if(inside)return edge+(cy-.85-edge)*smooth(de/2.9);
 const mix=(1-smooth(de/8))*smooth((gd-2.2)/1.6);
 return y+mix*(edge-y);
}
let cache;
export function geometryFor(src){
 if(src.holeId!==prior.holeId)return integrated.geometryFor(src);
 if(src.geometryRevision!==revised.geometryRevision)throw Error('Unknown landform revision');
 if(cache)return cache;
 const base=integrated.geometryFor(prior),old=complex.geometryFor(complex.sources[1]),b=base.bounds,h=base.heightfield,green=src.surfaces.green[0],cm=h.cm.slice(),pots=bunkerFrames(src);
 const changed=new Set(),fixed=new Set(),cy=groundAt(base,f.p.x,f.p.z);
 for(let z=b.minZ+1;z<b.maxZ;z++)for(let x=b.minX+1;x<b.maxX;x++){
  const q=[x,z],[u,v]=f.toLocal(x,z),w=influence(u,v),nearPot=pots.some(p=>Math.hypot(x-p.c[0],z-p.c[1])<p.radius+9);
  if(w<=0&&!nearPot)continue;
  const n=(z-b.minZ)*h.nx+x-b.minX,existing=h.cm[n]/100;
  const inGreen=contains(q,green),gap=inGreen?0:edgeDistance(q,green),off=smooth((gap-2.5)/7);
  // Restore the earlier green's diagonal shelves with a quieter continuous
  // apron blend. The prior pin-safe contours remain within the putting budget.
  const core=(1-smooth((gap-2.5)/8))*.82;
  let y=existing+w*core*(groundAt(old,x,z)-existing);
  // A single curving left dune spine runs from the high approach flank behind
  // the green. Cross-sections change width and depth along the same ridge.
  // Its ridge line bends toward the rear; the root merges into native land.
  const leftAxis=-29+10*smooth((u+18)/50);
  const leftAmp=1.2+3.5*bell(u-7,30);
  const left=leftAmp*bell(v-leftAxis,11+2*bell(u,32))*bell(u-1,45);
  // A lower rear spur flows out of that dune through the back of the complex.
  // It is a long contour, not an isolated circular mound.
  const rearAxis=29-5*smooth((-v+5)/35)+3*smooth((v+12)/35);
  const rear=3.8*bell(u-rearAxis,12)*bell(v+2,27);
  // The short-grass entry is a sinuous dip between the ridge and a low
  // right-hand shoulder; light rolls reveal change in elevation from 53 yd.
  const approach=-1.55*bell(u+38,21)*bell(v-2-5*Math.sin((u+32)/22),18);
  const right=.95*bell(v-(24+3*Math.sin(u/21)),9)*bell(u+7,28);
  const hollow=-.75*bell(v-15,7)*bell(u+6,23);
  y+=w*off*(left+rear+approach+right+hollow);
  y+=bunkerDelta(q,pots[0],green);y=potProfile(q,y,cy,pots[1],green);
  const seam=smooth(Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)/12);
  cm[n]=100*(existing+(y-existing)*seam);
  if(Math.abs(cm[n]-h.cm[n])>.001)changed.add(n);
  if(inGreen)fixed.add(n);
 }
 // Contract grade limits and original one-metre mesh are preserved. Keep the
 // validated putting surface immutable during relaxation of steep sand faces.
 for(let k=0;k<24;k++)for(const n of changed)for(const offset of [1,-1,h.nx,-h.nx]){
  const m=n+offset;if(m<0||m>=cm.length||Math.abs(offset)===1&&Math.floor(n/h.nx)!==Math.floor(m/h.nx))continue;
  const diff=cm[m]-cm[n],ex=(Math.abs(diff)-61)/2;if(ex<=0)continue;
  const a=fixed.has(n),b=fixed.has(m)||!changed.has(m),d=Math.sign(diff)*ex;
  if(!a)cm[n]+=d*(b?2:1);if(!b)cm[m]-=d*(a?2:1);
 }
 return cache=validateGeometry({...base,geometryRevision:src.geometryRevision,heightfield:{...h,cm:cm.map(Math.round)}});
}
