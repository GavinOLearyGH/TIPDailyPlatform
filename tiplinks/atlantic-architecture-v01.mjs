// Atlantic Corridor Architectural Refinement V0.1.
// Course-authoring only: signed V20 geometry is the starting landform.
// Named, non-periodic contours cross mowing edges; no engine or visual-only displacement.
import {newModules as previous,geometryFor as previousGeometry} from './atlantic-holes-v04.mjs';
import {contains,edgeDistance,validateGeometry} from '../construction/geometry.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*v*(10+v*(-15+6*v))};
const cap=v=>Math.abs(v)>=1?0:(1-v*v)**2;
const round=v=>Math.round(v*100)/100;
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
// Station, signed side, longitudinal half-span, mowing-edge shift, relief, diagonal skew.
// Each entering dune has an accompanying playable collecting area. The driving
// corridor remains broad, and H8's established braking shelf stays intact.
export const hatchProfiles=[
 [[48,-1,27,-3.3,1.35,.20],[78,1,28,3.0,-.66,-.16],[113,-1,28,-3.9,1.08,-.22],[136,1,19,2.5,-.55,.23]],
 [[64,-1,34,-5.2,1.65,.27],[110,1,43,5.4,-1.03,-.18],[157,-1,32,-5.9,1.8,-.25],[211,1,36,4.2,-.65,.20],[249,-1,40,-5.2,1.65,.20],[304,1,37,-4.6,.98,-.30],[344,-1,33,4.5,-.75,.20]],
 [[56,-1,33,-5.2,1.65,.3],[100,1,42,4.2,-.75,.20],[146,-1,36,4.3,-.70,-.26],[186,1,38,-4.5,1.15,-.24],[236,-1,39,-5.5,1.6,.25],[273,1,30,3.8,-.50,.23]],
 [[58,1,34,-5.6,1.75,.22],[101,-1,42,5.8,-1.05,-.22],[153,1,36,-6,1.9,.26],[200,-1,39,4.3,-.68,.18],[247,1,43,-5.6,1.7,-.28],[293,-1,38,-5.4,1.5,.22],[337,1,34,4.5,-.80,-.20]]
];
// Final-approach coordinates u (forward), v (side). Distinct silhouettes
// are expressed as broad directional lobes, not a repeated wavy edge.
const complexes=[
 {angle:0,outline:[1.4,-.8,1.7,-.5,1.4,.3],apron:[1.0,.5,-.4,.8],reach:[38,29,26,29], // exposed head
  relief:[[1,-16,26,12,1.35],[-10,15,27,13,-.76],[-25,-4,21,12,.58]],
  shape:(u,v)=>.011*u-.020*v+.19*Math.tanh((v+.38*u)/9)-.0004*u*u-.00030*v*v+.11*Math.tanh((u-.45*v-7)/7)},
 {angle:-.24,outline:[-.4,1.8,.7,-1.3,2.4,.4],apron:[.7,-.2,1.7,.6],reach:[49,38,35,40], // shelf & diagonal gathering swale
  relief:[[-4,-24,30,14,1.65],[7,22,29,16,-.86],[-28,9,25,13,-.60],[17,-8,20,13,.73]],
  shape:(u,v)=>.012*u+.012*v+.20*Math.tanh((u-.75*v)/12)-.00043*v*v+.00032*u*u+.10*Math.tanh((v+.3*u-7)/7)},
 {angle:.28,outline:[1.6,-.6,2.2,-1.2,.6,1.5],apron:[.7,1.4,-.3,.5],reach:[48,37,33,41], // bay, rising open entrance
  relief:[[-23,-11,28,14,.80],[8,-20,31,12,1.20],[10,21,28,15,-.92],[-20,13,24,12,-.48]],
  shape:(u,v)=>.023*u-.010*v+.16*Math.tanh((v+.50*u)/9)+.00028*u*u-.00031*v*v-.085*Math.tanh((u-7)/7)},
 {angle:-.22,outline:[1.9,.4,-.9,1.8,-.6,.9],apron:[.9,.5,1.6,-.2],reach:[50,39,36,35], // valley amphitheatre
  relief:[[8,-24,37,14,1.55],[21,14,24,13,1.14],[-26,11,25,15,-.83],[-4,19,26,13,.56]],
  shape:(u,v)=>.019*u-.011*v+.16*Math.tanh((v-.55*u)/10)+.00030*u*u-.00045*v*v+.075*Math.tanh((u+v-6)/8)}
];
export const revisionNames=['atlantic-head-g2','atlantic-shelf-g2','atlantic-bay-g2','atlantic-inlet-g2'];
function basis(m,d,off=0){
 const p=m.station(d,off),a=m.station(d-14),b=m.station(d+14),l=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
 return {p,dx,dz};
}
function frame(m,c){
 const p=m.station(m.length),angle=p.angle+c.angle,dx=Math.cos(angle),dz=Math.sin(angle);
 return {p,xy:(x,z)=>[(x-p.x)*dx+(z-p.z)*dz,-(x-p.x)*dz+(z-p.z)*dx],point:(u,v)=>[p.x+u*dx-v*dz,p.z+u*dz+v*dx]};
}
function features(m,src,i){
 return hatchProfiles[i].map(([d,side,span,shift,height,skew])=>{
  const {p,dx,dz}=basis(m,d),nx=-dz*side,nz=dx*side;
  let width=0;for(let r=0;r<=42;r+=.25)if(contains([p.x+nx*r,p.z+nz*r],src.surfaces.fairway[0]))width=r;
  if(width<5)throw Error('Missing hatch station '+src.localNumber+'/'+d);
  return {p,dx,dz,nx,nz,width,span,shift,height,skew};
 });
}
const coords=(f,x,z)=>[(x-f.p.x)*f.dx+(z-f.p.z)*f.dz,(x-f.p.x)*f.nx+(z-f.p.z)*f.nz];
const boundary=(b,x,z)=>smooth(Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)/9);
const safe=(src,q,margin=2.2,fade=5)=>{
 let w=boundary(src.bounds,...q);
 for(const r of [...src.surfaces.sand,...src.surfaces.tee,...src.surfaces.outOfBounds]){w*=smooth((gap(q,r)-margin)/fade);if(!w)break}
 return w;
};
function fairwayRing(src,fs,fr){
 return src.surfaces.fairway[0].map(q=>{
  let x=q[0],z=q[1]; const [u]=fr.xy(x,z);
  const w0=smooth((-u-34)/16); // apron belongs to the green design
  for(const f of fs){const [a,b]=coords(f,x,z),w=cap((a-f.skew*(b-f.width))/f.span)*smooth((b-5)/Math.max(3,f.width-6))*w0;
   x+=f.nx*f.shift*w;z+=f.nz*f.shift*w;}
  const w=Math.min(safe(src,q,1,3),safe(src,[x,z],1,3));
  return [round(q[0]+(x-q[0])*w),round(q[1]+(z-q[1])*w)];
 });
}
// Interpolate broad independently authored radial outlines with C1 transitions.
function radial(values,theta){let t=((theta/(2*Math.PI)+1)%1)*values.length,j=Math.floor(t),f=t-j;return values[j]+(values[(j+1)%values.length]-values[j])*(f*f*(3-2*f))}
function shapeRing(src,ring,fr,values,isGreen){
 return ring.map(q=>{
  const [u,v]=fr.xy(...q),r=Math.hypot(u,v),angle=Math.atan2(v,u),d=radial(values,angle),candidate=fr.point(u*(1+d/r),v*(1+d/r));
  const w=isGreen?Math.min(safe(src,q,1.5,2.5),safe(src,candidate,1.5,2.5)):Math.min(safe(src,q,3.2,3),safe(src,candidate,3.2,3));
  // Give the existing playable pin zone ample clearance even on narrowed wings.
  const out=[round(q[0]+(candidate[0]-q[0])*w),round(q[1]+(candidate[1]-q[1])*w)];
  return isGreen&&gap(out,src.pinZone)<.8?q:out;
 });
}
function makeModule(m,i){
 const old=m.sources[0],cfg=complexes[i],fr=frame(m,cfg),fs=features(m,old,i);
 const surfaces={...old.surfaces,fairway:[fairwayRing(old,fs,fr)],green:[shapeRing(old,old.surfaces.green[0],fr,cfg.outline,true)],surround:[shapeRing(old,old.surfaces.surround[0],fr,cfg.apron,false)]};
 const source={...old,geometryRevision:'tiplinks-atlantic-v04-'+old.localNumber+'-g2',packageVersion:'2.1.0',surfaces,presentation:{...old.presentation,descriptor:old.presentation.descriptor.replace('Atlantic Corridor V0.1','Atlantic Architecture V0.1')}};
 return {...m,sources:[source],old,fr,fs,cfg};
}
export const newModules=previous.map(makeModule),newSources=newModules.map(m=>m.sources[0]);
const cache=new Map();
const bell=(u,v,rx,rz)=>cap(u/rx)*cap(v/rz);
// Constrain only offending local edges. Exact seam, tee, sand and coastal OB
// anchors never move. Two distance envelopes produce a minimal bounded
// correction of the authored field, not a smoothing pass over the estate.
function constrain(cm,base,kind,fixed,nx,nz,retainBaselineCaps=false){
 const limit=(a,b)=>{
  let A=kind[a],B=kind[b];
  if(A===5&&B===5)return 2; // protected pin neighbourhood only
  if(A>=4&&B>=4)return 4;
  if(A>=3&&B>=3)return 12;
  if(A>=3||B>=3)return 14;
  return 65;
 };
 const edge=(a,b)=>retainBaselineCaps||fixed[a]&&fixed[b]?Math.max(limit(a,b),Math.abs(base[a]-base[b])):limit(a,b);
 function env(sign,anchors=false){
  const out=cm.map((h,k)=>anchors&&!fixed[k]?100000:sign*(fixed[k]?base[k]:h));
  for(let pass=0;pass<nx+nz;pass++){
   let moved=false;
   for(const reverse of [false,true])for(let j0=0;j0<nz;j0++)for(let i0=0;i0<nx;i0++){
    const i=reverse?nx-1-i0:i0,j=reverse?nz-1-j0:j0,k=j*nx+i;
    for(const l of [i?k-1:-1,i<nx-1?k+1:-1,j?k-nx:-1,j<nz-1?k+nx:-1])if(l>=0){const v=out[l]+edge(k,l);if(v<out[k]){out[k]=v;moved=true}}
   }
   if(!moved)break;
  }return out;
 }
 const low=env(1),high=env(-1),anchLow=env(-1,true),anchHigh=env(1,true);
 return cm.map((h,k)=>fixed[k]?base[k]:Math.round(clamp((low[k]-high[k])/2,-anchLow[k],anchHigh[k])));
}
// H7 has a steep inherited shoulder on the rear/seaward side. Couple the
// two-dimensional derivatives in a small join region only, preserving the
// green, bunker, named dune outside the join and the original estate anchors.
// Weak data term attracts heights to the authored landform, not a plane.
function repairShelfJoin(cm,kind,g,src,fr){
 const {nx,nz}=g.heightfield,b=g.bounds,ring=src.surfaces.green[0],ids=[],local=new Map();
 for(let j=3;j<nz-3;j++)for(let i=3;i<nx-3;i++){
  const x=b.minX+i,z=b.minZ+j,q=[x,z],d=gap(q,ring),[u,v]=fr.xy(x,z);
  if(d<=1.5||d>=12||u< -8&&v<9||src.surfaces.sand.some(r=>gap(q,r)<=2.1)||src.surfaces.outOfBounds.some(r=>gap(q,r)<=2))continue;
  const k=j*nx+i;local.set(k,ids.length);ids.push(k);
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
  add([[n-1,1],[n,-2],[n+1,1]],1);add([[n-nx,1],[n,-2],[n+nx,1]],1);
  add([[n,1],[n+1,-1],[n+nx,-1],[n+nx+1,1]],2);
 }
 for(const n of ids)add([[n,1]],.10,cm[n]);
 const dot=(a,b)=>a.reduce((s,x,j)=>s+x*b[j],0),mul=(x,out)=>{out.fill(0);for(const {free,weight} of terms){let q=0;for(const [i,c] of free)q+=x[i]*c;for(const [i,c] of free)out[i]+=weight*q*c}return out};
 const x=Float64Array.from(ids,n=>cm[n]),ax=new Float64Array(N),r=new Float64Array(N);
 mul(x,ax);for(let i=0;i<N;i++)r[i]=rhs[i]-ax[i];
 const z=Float64Array.from(r,(v,i)=>v/diag[i]),d=z.slice(),ad=new Float64Array(N);let rz=dot(r,z);
 for(let k=0;k<1000&&dot(r,r)>1e-10;k++){
  mul(d,ad);const alpha=rz/dot(d,ad);for(let j=0;j<N;j++){x[j]+=alpha*d[j];r[j]-=alpha*ad[j];z[j]=r[j]/diag[j]}
  const next=dot(r,z),beta=next/rz;for(let j=0;j<N;j++)d[j]=z[j]+beta*d[j];rz=next;
 }
 const original=cm.slice();
 for(let i=0;i<N;i++)cm[ids[i]]=Math.round(x[i]);
 // Preserve the playable width, exact green triangles and height constraints.
 // All prior edges are feasible under the retained cap, so the constrained
 // envelopes cannot introduce a new violation at the frozen join anchors.
 const fixed=new Uint8Array(cm.length).fill(1);for(const n of ids)fixed[n]=0;
 const out=constrain(cm,original,kind,fixed,nx,nz,true);
 for(const n of ids)cm[n]=out[n];
 return cm;
}
export function geometryFor(src){
 const m=newModules.find(m=>m.sources[0].geometryRevision===src.geometryRevision&&m.spec.holeId===src.holeId);
 if(!m)throw Error('Unknown Atlantic architecture revision');if(cache.has(src.holeId))return cache.get(src.holeId);
 const {old,fr,fs,cfg}=m,g=previousGeometry(old),h=g.heightfield,b=g.bounds,cm=h.cm.slice(),kind=new Uint8Array(cm.length),fixed=new Uint8Array(cm.length);
 const greenY=m.rawHeight(fr.p.x,fr.p.z),anchor=cfg.shape(0,0),[front,rear,left,right]=cfg.reach;
 // The green is a single continuous topographic surface, not a height
 // correction driven by the mowing outline. A broad anisotropic transition
 // preserves the pre-existing native slopes away from the putting surface.
 for(let j=0;j<h.nz;j++)for(let i=0;i<h.nx;i++){
  const k=j*h.nx+i,x=b.minX+i,z=b.minZ+j,q=[x,z],[u,v]=fr.xy(x,z),base=h.cm[k]/100;
  const w=safe(old,q,1.7,5.0);
  const dg=gap(q,src.surfaces.green[0]),ds=gap(q,src.surfaces.surround[0]),df=gap(q,src.surfaces.fairway[0]);
  const pin=src.pins.some(p=>Math.hypot(x-p.x,z-p.z)<3.0);
  kind[k]=pin?5:dg<=1.45?4:Math.min(ds,df)<=.8?3:0;
  if(!w){fixed[k]=1;continue}
  let dh=0;
  for(const f of fs){
   const [a,t]=coords(f,x,z),k0=cap((a-f.skew*(t-f.width))/f.span),axis=f.width+f.shift*k0*.65;
   if(t>3&&k0)dh+=f.height*k0*cap((t-axis)/17)*smooth((t-3)/7)*smooth((-u-33)/17);
  }
  // Broad directional shoulders and hollows carry beyond the green.
  for(const [cu,cv,rx,rz,a] of cfg.relief)dh+=a*bell(u-cu,v-cv,rx,rz);
  // Core target supplies richer, distinct putting contours. Feather through
  // surrounding land, across irregular mowing edges, with no perimeter ridge.
  const gu=1-smooth((Math.abs(u)-20)/Math.max(1,(u<0?front:rear)-20)),
        gv=1-smooth((Math.abs(v)-16)/Math.max(1,(v<0?left:right)-16));
  const influence=gu*gv;
  const greenTarget=greenY+cfg.shape(u,v)-anchor;
  dh=dh*(1-influence*.92)+(greenTarget-base)*influence;
  cm[k]=h.cm[k]+Math.round(dh*w*100);
  // Preserve all old field vertices outside the named work envelope, except
  // for a narrow guard band which may absorb an excessive new mowing-edge grade.
  if(Math.abs(dh*w)<.004&&Math.min(dg,ds,df)>7)fixed[k]=1;
 }
 const solved=constrain(cm,h.cm,kind,fixed,h.nx,h.nz);
 if(src.localNumber===7)repairShelfJoin(solved,kind,g,src,fr);
 const result=validateGeometry({...g,geometryRevision:src.geometryRevision,surfaces:src.surfaces,heightfield:{...h,cm:solved}});
 cache.set(src.holeId,result);return result;
}
