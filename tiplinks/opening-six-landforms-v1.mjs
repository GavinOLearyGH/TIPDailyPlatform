// Opening Six Architectural Standard V1.0 — apply the approved H2 language,
// not its geometry. New sealed packages for H1 and H3–6 only.
import * as approved from './landform-character-v2.mjs';
import * as natural from './atlantic-cluster-v2.mjs';
import {groundAt,contains,edgeDistance,validateGeometry} from '../construction/geometry.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},bell=(x,w)=>Math.exp(-((x/w)**2));
export const {frame,modules,placements}=approved;
export const revisionNames=['opening-g6','ascent-g7','summit-g5','descent-g5','long-climb-g3','atlantic-window-g3'];
export const characters=['Gathering hollow','Ridge & Saddle','Exposed crown','Dune amphitheatre','Split saddle','Atlantic shoulder'];
export const sources=approved.sources.map((src,i)=>i===1?src:{...src,geometryRevision:'tiplinks-'+revisionNames[i],packageVersion:['1.5.0','1.6.0','1.4.0','1.4.0','1.2.0','1.2.0'][i],presentation:{...src.presentation,descriptor:'TIPLinks Hole '+(i+1)+' · '+characters[i]+' · Opening Six Architectural Standard V1.0'}});
// Each shoulder follows a continuous longitudinal axis; the rear spur grows
// out of the flank, not out of the centre of a manufactured green surround.
// Coefficients in local metres. H6's seaward (positive-v) skyline is protected.
const profiles=[
 {left:2.55,lAxis:-29,lBend:6,lWidth:13,lLength:43,right:1.25,rAxis:27,rBend:-5,rWidth:11,rLength:32,rear:2.05,rearU:27,rearV:-9,rearW:27,swale:-.62,swaleV:11,approach:-.46},
 null,
 {left:2.65,lAxis:-25,lBend:4,lWidth:12,lLength:32,right:1.20,rAxis:29,rBend:2,rWidth:11,rLength:29,rear:.75,rearU:26,rearV:-15,rearW:20,swale:-.65,swaleV:-15,approach:-.38},
 {left:1.65,lAxis:-28,lBend:9,lWidth:11,lLength:37,right:3.15,rAxis:27,rBend:-7,rWidth:13,rLength:40,rear:3.05,rearU:26,rearV:5,rearW:27,swale:-.75,swaleV:-13,approach:-.64},
 {left:2.95,lAxis:-28,lBend:7,lWidth:12,lLength:41,right:2.30,rAxis:28,rBend:-4,rWidth:12,rLength:38,rear:1.10,rearU:29,rearV:-12,rearW:23,swale:-.90,swaleV:12,approach:-.48},
 {left:2.45,lAxis:-27,lBend:5,lWidth:11,lLength:34,right:0,rAxis:27,rBend:0,rWidth:11,rLength:30,rear:.70,rearU:25,rearV:-19,rearW:13,swale:-.35,swaleV:17,approach:-.34}
];
export function envelope(u,v){return (1-smooth((-u-38)/31))*(1-smooth((u-27)/23))*(1-smooth((Math.abs(v)-32)/21))}
function form(d,u,v){
 const leftAxis=d.lAxis+d.lBend*smooth((u+20)/51)+2*Math.sin(u/29);
 const rightAxis=d.rAxis+d.rBend*smooth((u+15)/45)-2*Math.sin(u/22);
 const left=d.left*bell(u+2,d.lLength)*bell(v-leftAxis,d.lWidth)*( .8+.2*bell(u-7,23));
 const right=d.right*bell(u+4,d.rLength)*bell(v-rightAxis,d.rWidth);
 const rear=d.rear*bell(u-d.rearU+3*Math.sin(v/21),12.5)*bell(v-d.rearV,d.rearW);
 const swale=d.swale*bell(v-d.swaleV-2*Math.sin(u/19),7.5)*bell(u+9,25);
 const approach=d.approach*bell(u+34,16)*bell(v-2*Math.sin(u/18),15);
 return left+right+rear+swale+approach;
}
export function bunkerFrames(src,g){
 const p=frame(src).p,green=src.surfaces.green[0];
 return src.surfaces.sand.map((ring,i)=>{
  const c=ring.reduce((a,p)=>[a[0]+p[0]/ring.length,a[1]+p[1]/ring.length],[0,0]),d=Math.hypot(p.x-c[0],p.z-c[1]),dir=[(p.x-c[0])/d,(p.z-c[1])/d],radius=Math.max(...ring.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1])));
  const rim=sign=>{for(let t=.05;t<=radius+1;t+=.05){const q=c.map((x,k)=>x+sign*t*dir[k]);if(!contains(q,ring))return q}throw Error('Invalid bunker centre')};
  const front=rim(1),back=rim(-1),near=edgeDistance(c,green)<25,frontY=groundAt(g,...front),backY=groundAt(g,...back),centreY=groundAt(g,...c);
  // Cut the bowl BELOW the existing green-facing rim, rather than raising a
  // grassy donut. On an already effective fairway bunker, make a restrained
  // adjustment to its lip. On greenside pots preserve adjacent pin grades.
  const floor=near?Math.min(centreY-.32,frontY-1.52):Math.min(centreY-.28,frontY-1.27,backY-.48);
  return {ring,c,dir,radius,i,near,front,back,frontY,backY,centreY,floor,inset:Math.max(1.8,edgeDistance(c,ring)*.87)};
 })
}
function sculptBunker(q,y,p,green,isCoastal){
 const {ring,c,dir,radius,floor,inset,near,frontY,backY}=p,dx=q[0]-c[0],dz=q[1]-c[1],r=Math.hypot(dx,dz);
 if(r>radius+8)return y;
 const inside=contains(q,ring),de=edgeDistance(q,ring),gd=contains(q,green)?0:edgeDistance(q,green);
 const face=smooth(.5+.72*(dx*dir[0]+dz*dir[1])/Math.max(1,r));
 // Use the measured pre-existing greenward rim with modest extra face only
 // where there is room. On the coastal green keep the horizon no higher.
 const faceY=Math.max(floor+1.48,frontY+(isCoastal?0:near?.15:.20));
 const rearY=floor+Math.min(.92,Math.max(.52,backY-floor));
 const edge=rearY+(faceY-rearY)*face;
 if(inside){
  const target=edge+(floor-edge)*smooth(de/inset);
  return y+(target-y)*smooth((gd-1.7)/1.4);
 }
 // Long feather into existing slope. Sand remains the exact approved polygon.
 const feather=(near?7.5:6.5),mix=(1-smooth(de/feather))*smooth((gd-2.3)/2);
 return y+(edge-y)*mix;
}
const cache=new Map();
export function geometryFor(src){
 const i=sources.findIndex(s=>s.holeId===src.holeId&&s.geometryRevision===src.geometryRevision);if(i<0)throw Error('Unknown opening six revision');
 if(i===1)return approved.geometryFor(approved.sources[1]);if(cache.has(i))return cache.get(i);
 const base=approved.geometryFor(approved.sources[i]),old=natural.geometryFor(natural.sources[i]),b=base.bounds,h=base.heightfield,green=src.surfaces.green[0],f=frame(src),d=profiles[i],pots=bunkerFrames(src,base),cm=h.cm.slice(),changed=new Set(),fixed=new Set();
 for(let z=b.minZ+1;z<b.maxZ;z++)for(let x=b.minX+1;x<b.maxX;x++){
  const q=[x,z],[u,v]=f.toLocal(x,z),w=envelope(u,v),nearPot=pots.some(p=>Math.hypot(x-p.c[0],z-p.c[1])<p.radius+8);
  if(w<=0&&!nearPot)continue;
  const n=(z-b.minZ)*h.nx+x-b.minX,existing=h.cm[n]/100;
  const inGreen=contains(q,green),gap=inGreen?0:edgeDistance(q,green),off=smooth((gap-2.5)/8.5);
  // Preserve exact putting surface and vicinity. On the surrounds remove
  // most of the isolated V9 bank relief before laying continuous landforms.
  // Avoid levelling the original land or shaving the prominent coastal dune.
  const blend=i===5?.25:.64;
  let delta=w*off*(blend*(groundAt(old,x,z)-existing)+form(d,u,v));
  // Leave coastal seaward view no higher than the approved V9 terrain,
  // including the lowered sightline shoulder. Maintain the two real pots.
  if(i===5&&v>6)delta=Math.min(delta,0)-.28*w*off*smooth((v-6)/12);
  let y=existing+delta;
  for(const p of pots)y=sculptBunker(q,y,p,green,i===5);
  // The seaward outer rims may not rise above the previous horizon;
  // retain the green-facing face without a raised ocean-side obstruction.
  if(i===5&&v>6&&pots.every(p=>!contains(q,p.ring)||(x-p.c[0])*p.dir[0]+(z-p.c[1])*p.dir[1]<0))y=Math.min(y,existing);
  const seam=smooth(Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)/12);
  if(gap<=2.5){y=existing;fixed.add(n)}
  cm[n]=100*(existing+(y-existing)*seam);
  if(Math.abs(cm[n]-h.cm[n])>.001)changed.add(n);
 }
 // Relax steep slopes against the actual preserved boundary and exact green.
 for(let k=0;k<35;k++)for(const n of changed)for(const offset of [1,-1,h.nx,-h.nx]){
  const m=n+offset;if(m<0||m>=cm.length||Math.abs(offset)===1&&Math.floor(n/h.nx)!==Math.floor(m/h.nx))continue;
  const diff=cm[m]-cm[n],ex=(Math.abs(diff)-60)/2;if(ex<=0)continue;
  const a=fixed.has(n),b=fixed.has(m)||!changed.has(m),p=Math.sign(diff)*ex;
  if(!a)cm[n]+=p*(b?2:1);if(!b)cm[m]-=p*(a?2:1);
 }
 const g=validateGeometry({...base,geometryRevision:src.geometryRevision,heightfield:{...h,cm:cm.map(Math.round)}});cache.set(i,g);return g;
}
