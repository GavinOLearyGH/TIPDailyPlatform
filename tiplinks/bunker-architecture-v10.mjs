// TIPLinks Bunker Architecture V1.0. Course authoring only: new sand polygons
// and local directional cuts in the admitted V21 heightfields.
import * as prior from './atlantic-architecture-cluster-v01.mjs';
import {contains,edgeDistance,groundAt,validateGeometry} from '../construction/geometry.mjs';
const clamp=(t,a=0,b=1)=>Math.min(b,Math.max(a,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const round=n=>Math.round(n*100)/100;
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
const centre=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0]);
// Markup positions in estate metres, along/side radii in metres. Deliberately
// distinct pot/dune-cut silhouettes; these are not repeated circular stamps.
export const marks=[
 [[1494,581,6.0,4.7]],
 [[1617,174,5.0,4.3],[1633,215,6.3,4.0],[1671,297,6.2,4.8]],
 [[1423,307,6.3,4.5]],
 [[1151,328,6.8,4.7],[1190,350,5.0,4.0],[1124,381,7.3,4.6]],
 [[469,122,6.4,5.0],[654,166,7.2,4.8]],
 [[244,297,5.2,4.0]],
 [[544,692,6.1,4.7]],
 [[671,927,6.7,4.8]],
 [[975,866,8.0,5.0]]
];
// Minor local siting adjustments for a genuinely playable escape instead of a
// pot excavated into the wrong side of a dune (metres in hole frame).
const offsets={'3-1':[0,-8],'4-2':[2,0],'5-1':[-6,8],'7-1':[0,2]};
const profiles=[[1,.91,1.12,.97,.92,1.05,.88,1.02],[1.04,1.15,.90,.94,1.08,.86,.97,1.03],[.94,1.08,1.09,.88,1.02,.98,1.13,.89]];
function outline(c,p,rx,rz,seed){
 const a=Math.atan2(p.z-c[1],p.x-c[0]),u=Math.cos(a),v=Math.sin(a),shape=profiles[seed%3];
 return Array.from({length:48},(_,j)=>{const t=j*2*Math.PI/48,s=j/6,k=Math.floor(s),d=shape[k]+(shape[(k+1)%8]-shape[k])*smooth(s-k),x=rx*Math.cos(t)*d,z=rz*Math.sin(t)*d;return [round(c[0]+u*x-v*z),round(c[1]+v*x+u*z)]});
}
function makeModule(m,i){
 const old=prior.sources[i],pins=old.pins, pin=pins.find(p=>p.id==='centre'),sand=old.surfaces.sand.slice(),added=[];
 for(const [ex,sz,rx,rz] of marks[i]){
  const q=m.fromWorld({x:ex,y:0,z:sz}),c=[round(q.x),round(q.z)],shift=offsets[(i+1)+'-'+(added.length+1)]??[0,0],r=outline(c,pin,rx,rz,i+added.length).map(q=>q.map((v,k)=>round(v+shift[k])));
  const blockers=[...old.surfaces.green,...old.surfaces.tee,...old.surfaces.water,...old.surfaces.outOfBounds,...sand];
  if(!r.every(p=>Math.min(p[0]-old.bounds.minX,old.bounds.maxX-p[0],p[1]-old.bounds.minZ,old.bounds.maxZ-p[1])>=2&&blockers.every(b=>gap(p,b)>=2)))throw Error('Unsafe marked bunker H'+(i+1)+' '+c);
  sand.push(r);added.push(c.map((v,k)=>v+shift[k]));
 }
 const src={...old,geometryRevision:'tiplinks-bunker-v1-'+(i+1),packageVersion:'2.3.0',surfaces:{...old.surfaces,sand}};
 return {...m,sources:[src],old,added};
}
export const modules=prior.modules.map(makeModule),sources=modules.map(m=>m.sources[0]),revisionNames=sources.map((s,i)=>'bunker-hole-'+(i+1)+'-g1');
export function frames(src,g){
 const pin=src.pins.find(p=>p.id==='centre');
 return src.surfaces.sand.map((ring,i)=>{
  const c=centre(ring),d=Math.hypot(pin.x-c[0],pin.z-c[1]),dir=[(pin.x-c[0])/d,(pin.z-c[1])/d];
  const rim=sign=>{let t=.05;while(t<40&&contains(c.map((v,k)=>v+sign*t*dir[k]),ring))t+=.05;return c.map((v,k)=>v+sign*t*dir[k])};
  const front=rim(1),back=rim(-1),frontY=groundAt(g,...front),backY=groundAt(g,...back),centreY=groundAt(g,...c);
  return {ring,i,c,dir,front,back,frontY,backY,centreY};
 });
}
// Local bounded terrain projection. Preserve fixed vertices exactly and
// retain the prior grade envelope outside sand so a bunker isn't an
// excuse to put an unplayable dune across the remaining fairway.
function sculpt(src,g,cm,p,isNew,worldY){
 const {ring,c,dir,frontY,backY,centreY}=p,{nx,nz}=g.heightfield,b=g.bounds;
 const feather=7;
 const x0=Math.max(0,Math.floor(Math.min(...ring.map(q=>q[0]))-b.minX-feather-2)),x1=Math.min(nx-1,Math.ceil(Math.max(...ring.map(q=>q[0]))-b.minX+feather+2));
 const z0=Math.max(0,Math.floor(Math.min(...ring.map(q=>q[1]))-b.minZ-feather-2)),z1=Math.min(nz-1,Math.ceil(Math.max(...ring.map(q=>q[1]))-b.minZ+feather+2));
 const W=x1-x0+1,H=z1-z0+1,N=W*H,base=new Int32Array(N),want=new Int32Array(N),fixed=new Uint8Array(N),sand=new Uint8Array(N);
 const other=src.surfaces.sand.filter(r=>r!==ring),protectedRings=[...src.surfaces.green,...src.surfaces.tee,...src.surfaces.outOfBounds,...src.surfaces.water,...other];
 const floor=Math.max(2-worldY,Math.min(centreY-(isNew?1.05:0),frontY-1.65,backY-.40));
 // Preserve the established front crest wherever possible. Unusually steep
 // native ground can limit the depth; no artificial walls or penalty rules.
 const lip=clamp(frontY-floor,1.65,2.15),exit=clamp(backY-floor,.32,.65);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const k=j*W+i,ix=x0+i,iz=z0+j,n=iz*nx+ix,q=[b.minX+ix,b.minZ+iz],xd=q[0]-c[0],zd=q[1]-c[1],r=Math.hypot(xd,zd),de=edgeDistance(q,ring);
  base[k]=want[k]=cm[n];sand[k]=contains(q,ring)?1:0;
  if(i===0||j===0||i===W-1||j===H-1||ix<=1||iz<=1||ix>=nx-2||iz>=nz-2||(!sand[k]&&de>=feather)||protectedRings.some(r=>gap(q,r)<=2)){fixed[k]=1;continue}
  const f=smooth(.5+.66*(xd*dir[0]+zd*dir[1])/Math.max(.1,r)),edge=floor+exit+(lip-exit)*f;
  if(sand[k]){
   // Central plateau and asymmetric face: the greenward face rises
   // much more than the side/rear exit. Height, not a special lie rule.
   const ramp=1.5+f*1.8;
   want[k]=Math.round(100*(floor+(edge-floor)*(1-smooth(de/ramp))));
  }else{
   const w=(1-smooth(de/feather))*Math.min(...protectedRings.map(r=>smooth((gap(q,r)-2)/3)),1);
   want[k]=Math.round(base[k]+(100*edge-base[k])*w);
  }
 }
 const lim=(a,b)=>sand[a]||sand[b]?65:Math.max(22,Math.abs(base[a]-base[b]));
 function envelope(sign,anchors){
  const v=Int32Array.from(want,(h,k)=>anchors&&!fixed[k]?100000:sign*(fixed[k]?base[k]:h));
  for(let pass=0;pass<W+H;pass++){let moved=false;for(const reverse of [false,true])for(let jj=0;jj<H;jj++)for(let ii=0;ii<W;ii++){
   const i=reverse?W-1-ii:ii,j=reverse?H-1-jj:jj,k=j*W+i;
   for(const l of [i?k-1:-1,i<W-1?k+1:-1,j?k-W:-1,j<H-1?k+W:-1])if(l>=0){const t=v[l]+lim(k,l);if(t<v[k]){v[k]=t;moved=true}}
  }if(!moved)break}
  return v;
 }
 const low=envelope(1,false),high=envelope(-1,false),amin=envelope(-1,true),amax=envelope(1,true);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(!fixed[k])cm[(z0+j)*nx+x0+i]=Math.round(clamp((low[k]-high[k])/2,-amin[k],amax[k]))}
}
export function refineGeometry(src,g,m){
 // Prior authoring modules may carry older mowing outlines; use the exact
 // admitted geometry, NEVER replace previously approved non-sand surfaces.
 const surfaces={...g.surfaces,sand:[...g.surfaces.sand,...src.surfaces.sand.slice(m.old.surfaces.sand.length)]};
 const local={...src,surfaces},cm=g.heightfield.cm.slice();
 for(const p of frames(local,g))sculpt(local,g,cm,p,p.i>=g.surfaces.sand.length,m.spec.transform.translation.y);
 return validateGeometry({...g,geometryRevision:src.geometryRevision,surfaces,heightfield:{...g.heightfield,cm}});
}
const cache=new Map();
export function geometryFor(src){
 const m=modules.find(m=>m.sources[0].holeId===src.holeId&&m.sources[0].geometryRevision===src.geometryRevision);
 if(!m)throw Error('Unknown bunker architecture revision');
 if(!cache.has(src.holeId))cache.set(src.holeId,refineGeometry(src,prior.geometryFor(m.old),m));
 return cache.get(src.holeId);
}
