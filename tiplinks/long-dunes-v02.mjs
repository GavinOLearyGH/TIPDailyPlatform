// H14: original valley course authoring on the approved V0.9 owner-approved lengthening. No engine changes.
import {proposed,routeLength,station as routeStation} from './routing-v09.mjs';
import {estateHeight} from './southern-ridge-v07.mjs';
import {modules as front,sources as frontSources} from './dune-traverse-v01.mjs';
import {FORMAT,transformPoint,validateGeometry,validateTopology,surfaceAt,contains,edgeDistance} from '../construction/geometry.mjs';
import {refineGeometry} from './southern-pot-carving-v01.mjs';
const route=proposed[4],a=route.points[0],b=route.points.at(-1),yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),datum=10;
const spec={slug:'tiplinks-hole-14',name:'TIPLinks — Hole 14',par:route.par,courseId:'8b4b2b40-72a0-4b42-a632-300000000014',holeId:'8b4b2b40-72a0-4b42-a632-300000000114',transform:{yawRadians:yaw,translation:{x:a[0],y:datum,z:a[1]}}};
const bounds={minX:-22,maxX:539,minZ:-48,maxZ:119},length=routeLength(route.points);
const toWorld=(x,z,y=0)=>transformPoint({x,z,y},spec.transform),fromWorld=p=>transformPoint(p,spec.transform,true);
const rawHeight=(x,z)=>{const w=toWorld(x,z);return estateHeight(w.x,w.z)-datum};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},smoother=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
const round=v=>Math.round(v*100)/100,pt=(x,z)=>[round(x),round(z)],bell=(u,v,rx,rz)=>Math.exp(-((u/rx)**2+(v/rz)**2));
function station(yards,off=0){
 const {point:p,u}=routeStation(route,yards);const q=fromWorld({x:p[0]-u[1]*off,z:p[1]+u[0]*off,y:datum});
 return {...q,angle:Math.atan2(u[1],u[0])-yaw};
}
const end=station(length/.9144),gframe={...end,angle:end.angle-.32};
const shift=(p,u,v)=>({x:p.x+u*Math.cos(p.angle)-v*Math.sin(p.angle),z:p.z+u*Math.sin(p.angle)+v*Math.cos(p.angle),angle:p.angle});
const axes=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [dx*c+dz*s,-dx*s+dz*c]};
// Width stations: left, right (m), gradually varying with genuine ground folds.
const sections=[[22,7,8],[42,13,15],[64,17,18],[87,21,17],[109,18,22],[131,20,25],[153,16,23],[175,19,25],[195,23,25],[215,23,27],[235,25,26],[253,21,23],[270,17,20],[288,19,18],[310,23,17],[332,25,19],[351,21,23],[370,19,23],[389,20,24],[407,25,20],[425,22,18],[443,18,16],[462,21,21],[481,19,22],[500,22,18],[520,17,19],[537,13,14]];
function cross(d,v){const p=station(d),a=station(Math.max(0,d-18)),b=station(Math.min(length/.9144,d+18)),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);return pt(p.x-dz/n*v,p.z+dx/n*v)}
function curvedRing(v){return v.flatMap((b,i)=>{const a=v[(i+v.length-1)%v.length],c=v[(i+1)%v.length],d=v[(i+2)%v.length];return [0,.5].map(t=>b.map((y,j)=>round(.5*(2*y+(-a[j]+c[j])*t+(2*a[j]-5*y+4*c[j]-d[j])*t*t+(-a[j]+3*y-3*c[j]+d[j])*t*t*t))))})}
function ellipse(p,rx,rz,irregular=.07,seed=0){return Array.from({length:48},(_,i)=>{const t=i*Math.PI/24,r=1+irregular*(.65*Math.sin(3*t+seed)+.35*Math.cos(5*t-.6)),q=shift(p,rx*r*Math.cos(t),rz*r*Math.sin(t));return pt(q.x,q.z)})}
const fairway=curvedRing([...sections.map(([d,l])=>cross(d,-l)),...sections.slice().reverse().map(([d,l,r])=>cross(d,r))]);
const green=ellipse(gframe,22,15.5,.13,3.4),surround=ellipse(shift(gframe,-8,-3),36,26,.12,2.1);
const pinZone=ellipse(gframe,9.5,7.7,.02),pins=[['centre','Centre',0,0],['front','Front left',-5,-3.6],['rear-right','Rear right',5,3.6]].map(([id,name,u,v])=>{const p=shift(gframe,u,v);return {id,name,x:round(p.x),z:round(p.z)}});
// Five staggered pots: inside bend, outer drive runout, second landing, front-right and rear-right. Open left-center approach.
const potSpecs=[[220,-23,7.0,4.6],[259,23,8.0,4.7],[415,-22,7.6,4.7],[525,23,7.3,4.8],[565,27,7.0,4.5]];
const pots=potSpecs.map(([d,v,rx,rz],i)=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return ellipse(p,rx,rz,.13,i*1.7)});
const brows=potSpecs.map(([d,v,rx,rz])=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return {p,rx,rz}});
const tee=station(0),landing=station(225,4),layup=station(438,4),palette={...frontSources[0].palette};
const source={...spec,localNumber:14,geometryRevision:'tiplinks-h14-long-dunes-v02-g1',packageVersion:'1.0.0',layoutRevision:'standard-v1',northHeadingRadians:Math.atan2(Math.sin(-Math.PI/2-yaw),Math.cos(-Math.PI/2-yaw)),bounds,
 surfaces:{tee:[ellipse(tee,6.5,5.0,.03)],fairway:[fairway],surround:[surround],green:[green],sand:pots,water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,pinZone,aimPoints:[pt(landing.x,landing.z),pt(layup.x,layup.z),pt(end.x,end.z)],palette,flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:route.yards}],pins,
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 14 preview geometry',descriptor:'TIPLinks Hole 14 · The Long Dunes V0.2'}};
const boundary=(x,z)=>smoother(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
// Long diagonal sand ridges open into a low, broad valley. Ground feeds into
// the fairway from the north/left; the right-side hollows collect misses.
const features=[[52,-27,50,21,1.5,-.10],[91,29,62,24,-.8,.12],[138,-30,63,28,2.8,-.17],[174,29,47,23,-.65,.2],[222,-35,53,20,2.25,.10],[251,32,50,18,1.5,-.3],[298,-29,57,21,2.0,.35],[334,24,46,17,-.9,.15],[374,-31,46,22,1.65,.25],[417,29,48,20,-.65,-.20],[454,-27,42,17,1.6,.22],[495,28,47,20,-.75,.16],[516,-30,43,19,1.5,-.2]].map(([d,v,rx,rz,h,t])=>{const p=station(d,v);return {...p,angle:p.angle+t,rx,rz,h}});
// Native shelf height at the green; no entire-green pad or edge-distance collar.
const gy=rawHeight(end.x,end.z);
function greenTarget(u,v){return gy+.009*u-.004*v+.00024*v*v-.00015*u*u+.19*Math.tanh((v+.45*u)/10)+.13*Math.exp(-(((u+5)/14)**2+((v+5)/11)**2))+.62*smooth((-v-7)/13)-.24*smooth((v-8)/11)+.28*smooth((u-10)/12)}
function naturalHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;
 for(const f of features){const [u,v]=axes(f,x,z);h+=f.h*bell(u,v,f.rx,f.rz)}
 for(const {p,rx,rz} of brows){const [bu,bv]=axes(p,x,z);h+=.82*bell(bu-rx-4,bv,11,rz+4)-.22*bell(bu+rx+3,bv,10,rz+4)}
 // Directional receiving shelves follow native heights. A gentle uphill tongue
 // at the far end of each shelf checks downhill rollout without a barrier/ridge.
 for(const p of [landing,layup]){const [u,v]=axes(p,x,z),w=(1-smoother((Math.abs(u)-10)/34))*(1-smoother((Math.abs(v)-10)/18));
  const target=rawHeight(p.x,p.z)-.006*u-.006*v+.36*Math.tanh(u/13)+.18*Math.sin(v/13+u/24);
  h+=(target-h)*w*.90;
 }
 const [u,v]=axes(gframe,x,z);
 h+=2.1*bell(u+4,v+29,51,21)-.8*bell(u+5,v-30,44,19)+.95*bell(u-20,v+9,30,23);
 h+=-.35*bell(u+34,v-9,41,22)+.65*bell(u+27,v+13,28,18);
 const w=(1-smoother((Math.abs(u)-24)/((u<0?59:44)-24)))*(1-smoother((Math.abs(v)-19)/((v<0?42:43)-19)));
 h+=(greenTarget(u,v)-h)*w;
 // Tee is part of the headland shoulder; retain its native elevation and 
 // locally grade the brow just in front for a readable first landing.
 const third=brows[2], [lu,lv]=axes(third.p,x,z);
 h-=1.0*bell(lu+third.rx+5,lv,12,10); // low escape into the dune valley
 const rear=brows.at(-1),[ru,rv]=axes(rear.p,x,z);
 h-=.85*bell(ru+rear.rx+5,rv,11,11); // low recovery exit cut into the native shoulder
 const [tu,tv]=axes(tee,x,z),tw=1-smoother((Math.hypot(tu/20,tv/17)-.43)/.57);
 const brow=station(25),[bu,bv]=axes(brow,x,z);
 h-=.45*bell(bu,bv,22,15);
 h+=(rawHeight(0,0)+.002*tu-.004*tv-h)*tw;
 return raw+(h-raw)*boundary(x,z)
}
let geometry;
export function geometryFor(s=source){
 if(s.holeId!==source.holeId||s.geometryRevision!==source.geometryRevision)throw Error('Unknown H14 revision');
 if(geometry)return geometry;
 const nx=bounds.maxX-bounds.minX+1,nz=bounds.maxZ-bounds.minZ+1,cm=[],kind=[];
 const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,aimPoints,palette,flagColor}=source;
 // Grade only edges exceeding the playable envelope; preserve internal
 // contours, including green surface, exactly where already compliant.
 const pre={format:FORMAT,courseId,holeId,geometryRevision,bounds,surfaces:{...surfaces,sand:[]},paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor};
 for(let z=bounds.minZ;z<=bounds.maxZ;z++)for(let x=bounds.minX;x<=bounds.maxX;x++){
  cm.push(Math.round(naturalHeight(x,z)*100));const lie=surfaceAt(pre,x,z);
  kind.push(lie==='green'||lie==='tee'?2:lie==='fairway'||lie==='surround'?1:0)
 }
 const cap=(a,b)=>kind[a]===2&&kind[b]===2?8:kind[a]&&kind[b]?10:kind[a]||kind[b]?14:62;
 function env(sign,anchors=false){const v=cm.map((h,i)=>anchors&&kind[i]!==2?100000:sign*h);for(let n=0;n<nx+nz;n++){let changed=false;
  for(const rev of [false,true])for(let j0=0;j0<nz;j0++)for(let i0=0;i0<nx;i0++){
   const i=rev?nx-1-i0:i0,j=rev?nz-1-j0:j0,k=j*nx+i;
   for(const l of [i?k-1:-1,i<nx-1?k+1:-1,j?k-nx:-1,j<nz-1?k+nx:-1])if(l>=0&&v[l]+cap(k,l)<v[k]){v[k]=v[l]+cap(k,l);changed=true}
  }if(!changed)break
 }return v}
 const lo=env(1),hi=env(-1),amin=env(-1,true),amax=env(1,true),base=validateGeometry({...pre,heightfield:{spacing:1,nx,nz,cm:cm.map((h,i)=>kind[i]===2||i%nx===0||i%nx===nx-1||i<nx||i>=nx*(nz-1)?h:Math.round(clamp((lo[i]-hi[i])/2,-amin[i],amax[i])) )}});
 const carved=refineGeometry(source,base,{old:{surfaces:{sand:[]}},spec});
 // Fairway-side shoulders of the pots must join a playable ground surface.
 // Keep the sand and putting/tee cores intact, and constrain only excessive
 // exterior gradients. This is local grading of H14, not a physics adjustment.
 const dist=[],fixed=[],heights=carved.heightfield.cm;
 for(let z=bounds.minZ;z<=bounds.maxZ;z++)for(let x=bounds.minX;x<=bounds.maxX;x++){
  const i=dist.length,q=[x,z],d=Math.min(...pots.map(r=>contains(q,r)?0:edgeDistance(q,r)));
  dist.push(d);fixed.push(kind[i]===2||d===0||x===bounds.minX||x===bounds.maxX||z===bounds.minZ||z===bounds.maxZ)
 }
 const grade=(a,b)=>{const d=Math.min(dist[a],dist[b]),normal=kind[a]&&kind[b]?10:kind[a]||kind[b]?14:62;return d<4?Math.round(normal+(65-normal)*(1-smooth(d/4))):normal};
 function limit(sign,anchors=false){const v=heights.map((h,i)=>anchors&&!fixed[i]?100000:sign*h);
  for(let n=0;n<nx+nz;n++){let changed=false;
   for(const rev of [false,true])for(let j0=0;j0<nz;j0++)for(let i0=0;i0<nx;i0++){
    const i=rev?nx-1-i0:i0,j=rev?nz-1-j0:j0,k=j*nx+i;
    for(const l of [i?k-1:-1,i<nx-1?k+1:-1,j?k-nx:-1,j<nz-1?k+nx:-1])if(l>=0&&v[l]+grade(k,l)<v[k]){v[k]=v[l]+grade(k,l);changed=true}
   }if(!changed)break
  }return v
 }
 const lower=limit(1),upper=limit(-1),min=limit(-1,true),max=limit(1,true);
 const solved=heights.map((h,i)=>fixed[i]?h:Math.round(clamp((lower[i]-upper[i])/2,-min[i],max[i])));
 geometry=validateGeometry({...carved,heightfield:{...carved.heightfield,cm:solved}});return geometry
}
export const hole14={spec,route,station,toWorld,fromWorld,rawHeight,sources:[source],geometryFor,length};
export const modules=[...front,hole14],sources=[...frontSources,source],newSources=[source];
validateTopology(modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform})),modules.slice(1).map((m,i)=>[modules[i].spec.holeId,m.spec.holeId]));
