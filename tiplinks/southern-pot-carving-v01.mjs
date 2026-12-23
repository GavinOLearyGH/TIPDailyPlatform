// Dedicated southern links pots; the historical bunker authoring remains immutable.
// Physical sand floors and a taller flagward face; no rules or collision changes.
import {contains,edgeDistance,groundAt,validateGeometry} from '../construction/geometry.mjs';
const clamp=(t,a=0,b=1)=>Math.min(b,Math.max(a,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
const centre=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0]);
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
 const floor=Math.max(2-worldY,Math.min(centreY-(isNew?1.3:0),frontY-1.90,backY-.40));
 // Preserve the established front crest wherever possible. Unusually steep
 // native ground can limit the depth; no artificial walls or penalty rules.
 const lip=clamp(frontY-floor,1.90,2.35),exit=clamp(backY-floor,.32,.65);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const k=j*W+i,ix=x0+i,iz=z0+j,n=iz*nx+ix,q=[b.minX+ix,b.minZ+iz],xd=q[0]-c[0],zd=q[1]-c[1],r=Math.hypot(xd,zd),de=edgeDistance(q,ring);
  base[k]=want[k]=cm[n];sand[k]=contains(q,ring)?1:0;
  if(i===0||j===0||i===W-1||j===H-1||ix<=1||iz<=1||ix>=nx-2||iz>=nz-2||(!sand[k]&&de>=feather)||protectedRings.some(r=>gap(q,r)<=2)){fixed[k]=1;continue}
  const f=smooth(.5+.66*(xd*dir[0]+zd*dir[1])/Math.max(.1,r)),edge=floor+exit+(lip-exit)*f;
  if(sand[k]){
   // Central plateau and asymmetric face: the greenward face rises
   // much more than the side/rear exit. Height, not a special lie rule.
   const ramp=1.6+f*2.0;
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
