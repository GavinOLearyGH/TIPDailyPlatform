// H18: original finishing-hole architecture on the approved V0.9 route. No engine changes.
import {proposed,routeLength,station as routeStation} from './routing-v09.mjs';
import {estateHeight} from './southern-ridge-v07.mjs';
import {modules as front,sources as frontSources} from './rising-diagonal-v01.mjs';
import {FORMAT,transformPoint,validateGeometry,validateTopology,surfaceAt,contains,edgeDistance} from '../construction/geometry.mjs';
import {refineGeometry} from './southern-pot-carving-v01.mjs';
const route=proposed[8],a=route.points[0],b=route.points.at(-1),yaw=Math.atan2(b[1]-a[1],b[0]-a[0])-.31,datum=18;
const spec={slug:'tiplinks-hole-18',name:'TIPLinks — Hole 18',par:route.par,courseId:'8b4b2b40-72a0-4b42-a632-300000000018',holeId:'8b4b2b40-72a0-4b42-a632-300000000118',transform:{yawRadians:yaw,translation:{x:a[0],y:datum,z:a[1]}}};
const bounds={minX:-23,maxX:394,minZ:-22,maxZ:157},length=routeLength(route.points);
const toWorld=(x,z,y=0)=>transformPoint({x,z,y},spec.transform),fromWorld=p=>transformPoint(p,spec.transform,true);
const rawHeight=(x,z)=>{const w=toWorld(x,z);return estateHeight(w.x,w.z)-datum};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},smoother=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
const round=v=>Math.round(v*100)/100,pt=(x,z)=>[round(x),round(z)],bell=(u,v,rx,rz)=>Math.exp(-((u/rx)**2+(v/rz)**2));
function station(yards,off=0){
 const {point:p,u}=routeStation(route,yards);const q=fromWorld({x:p[0]-u[1]*off,z:p[1]+u[0]*off,y:datum});
 return {...q,angle:Math.atan2(u[1],u[0])-yaw};
}
const end=station(length/.9144),gframe={...end,angle:end.angle+.27};
const shift=(p,u,v)=>({x:p.x+u*Math.cos(p.angle)-v*Math.sin(p.angle),z:p.z+u*Math.sin(p.angle)+v*Math.cos(p.angle),angle:p.angle});
const axes=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [dx*c+dz*s,-dx*s+dz*c]};
// Width stations: left, right (m), gradually varying with genuine ground folds.
const sections=[[22,9,10],[42,16,17],[65,22,24],[86,25,26],[108,24,28],[130,22,26],[154,25,29],[176,27,29],[198,24,30],[220,29,31],[242,29,29],[262,24,28],[283,23,28],[304,26,24],[325,23,23],[345,22,23],[365,19,20],[385,17,18],[398,15,17]];
function cross(d,v){const p=station(d),a=station(Math.max(0,d-18)),b=station(Math.min(length/.9144,d+18)),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);return pt(p.x-dz/n*v,p.z+dx/n*v)}
function curvedRing(v){return v.flatMap((b,i)=>{const a=v[(i+v.length-1)%v.length],c=v[(i+1)%v.length],d=v[(i+2)%v.length];return [0,.5].map(t=>b.map((y,j)=>round(.5*(2*y+(-a[j]+c[j])*t+(2*a[j]-5*y+4*c[j]-d[j])*t*t+(-a[j]+3*y-3*c[j]+d[j])*t*t*t))))})}
function ellipse(p,rx,rz,irregular=.07,seed=0){return Array.from({length:48},(_,i)=>{const t=i*Math.PI/24,r=1+irregular*(.65*Math.sin(3*t+seed)+.35*Math.cos(5*t-.6)),q=shift(p,rx*r*Math.cos(t),rz*r*Math.sin(t));return pt(q.x,q.z)})}
const fairway=curvedRing([...sections.map(([d,l])=>cross(d,-l)),...sections.slice().reverse().map(([d,l,r])=>cross(d,r))]);
const green=ellipse(gframe,25,18.5,.16,2.3),surround=ellipse(shift(gframe,-8,1),37,28,.14,1.6);
const pinZone=ellipse(gframe,15,10.5,.04),pins=[['centre','Centre',0,0],['front','Front left',-9,-5],['rear-right','Rear right',10,5]].map(([id,name,u,v])=>{const p=shift(gframe,u,v);return {id,name,x:round(p.x),z:round(p.z)}});
// Two inside driving pots, an outside drive trap, an approach trap,
 // a front-right pot and a rear-left defender. The centre/left mouth stays open.
const potSpecs=[[190,-23,6.9,5.1],[252,-27,7.1,5.2],[231,29,7.0,5.2],[321,23,6.8,5.2],[385,24,7.4,5.3],[434,-23,7.0,5.0]];
const pots=potSpecs.map(([d,v,rx,rz],i)=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return ellipse(p,rx,rz,.13,i*1.7)});
const brows=potSpecs.map(([d,v,rx,rz])=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return {p,rx,rz}});
const tee=station(0),landing=station(225,0),palette={...frontSources[0].palette};
const source={...spec,localNumber:18,geometryRevision:'tiplinks-h18-homeward-ridge-v01-g1',packageVersion:'1.0.0',layoutRevision:'standard-v1',northHeadingRadians:Math.atan2(Math.sin(-Math.PI/2-yaw),Math.cos(-Math.PI/2-yaw)),bounds,
 surfaces:{tee:[ellipse(tee,6.5,5.0,.03)],fairway:[fairway],surround:[surround],green:[green],sand:pots,water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,pinZone,aimPoints:[pt(landing.x,landing.z),pt(end.x,end.z)],palette,flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:route.yards}],pins,
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 18 preview geometry',descriptor:'TIPLinks Hole 18 · The Homeward Ridge V0.1'}};
const boundary=(x,z)=>smoother(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
// The native hollow descends from tee to the bend before rising to the
// home green. Two broken dune shoulders extend the existing hill forms;
// the broad valley floor is never flattened into an isolated strip.
const features=[[55,32,52,19,1.7,.05],[98,34,56,21,2.5,.12],[147,34,49,23,2.35,-.13],[174,-32,40,19,1.35,.15],[220,-36,43,21,1.50,.12],[257,36,47,21,1.55,-.10],[289,-37,47,18,1.2,-.22],[328,33,52,22,1.8,.15],[350,-32,43,19,-.68,.10]].map(([d,v,rx,rz,h,t])=>{const p=station(d,v);return {...p,angle:p.angle+t,rx,rz,h}});
const gy=rawHeight(end.x,end.z);
// A broad diagonal break separates two gently sloped putting areas;
// low pin grades and an open left-centre entrance continue onto the apron.
function greenTarget(u,v){
 const diagonal=(u-.50*v);
 return gy+.003*u+.003*v+.16*Math.tanh(diagonal/9)
   +.12*bell(u+10,v+8,14,11)-.30*smooth((v-8)/13)
   -.24*smooth((-u-11)/13)+.22*smooth((u-11)/13)
}
function naturalHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;
 for(const f of features){const [u,v]=axes(f,x,z);h+=f.h*bell(u,v,f.rx,f.rz)}
 for(const {p,rx,rz} of brows){const [bu,bv]=axes(p,x,z);h+=.77*bell(bu-rx-4,bv,11,rz+4)-.30*bell(bu+rx+3,bv,11,rz+4)}
 const [lu,lv]=axes(landing,x,z),lw=(1-smoother((Math.abs(lu)-15)/43))*(1-smoother((Math.abs(lv)-13)/23));
 const target=rawHeight(landing.x,landing.z)+.005*lu+.014*lv+.20*Math.tanh(lu/19)+.14*Math.sin(lv/12+lu/23);
 h+=(target-h)*lw*.75;
 const [u,v]=axes(gframe,x,z);
 // Back shoulder belongs to the surrounding dunes, with a shallow
 // collection hollow left of the green and a stronger right-side brow.
 h+=1.9*bell(u-21,v+26,43,22)-.87*bell(u+1,v-31,48,18)+1.4*bell(u-28,v+7,36,24);
 const w=(1-smoother((Math.abs(u)-26)/((u<0?71:42)-26)))*(1-smoother((Math.abs(v)-21)/((v<0?43:46)-21)));
 h+=(greenTarget(u,v)-h)*w;
 // Integrate green-side pots into the local shoulders, not into a rim.
 for(const p of [brows[4],brows[5]]){const [bu,bv]=axes(p.p,x,z);h-=.55*bell(bu+p.rx+4,bv,11,10)*smoother((Math.hypot(u/25,v/19)-.6)/.65)}
 const [tu,tv]=axes(tee,x,z),tw=1-smoother((Math.hypot(tu/20,tv/17)-.43)/.57);
 h+=(rawHeight(0,0)+.75+.001*tu-.002*tv-h)*tw;
 return raw+(h-raw)*boundary(x,z)
}
let geometry;
export function geometryFor(s=source){
 if(s.holeId!==source.holeId||s.geometryRevision!==source.geometryRevision)throw Error('Unknown H18 revision');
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
 // exterior gradients. This is local grading of H18, not a physics adjustment.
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
export const hole18={spec,route,station,toWorld,fromWorld,rawHeight,sources:[source],geometryFor,length};
export const modules=[...front,hole18],sources=[...frontSources,source],newSources=[source];
validateTopology(modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform})),modules.slice(1).map((m,i)=>[modules[i].spec.holeId,m.spec.holeId]));
