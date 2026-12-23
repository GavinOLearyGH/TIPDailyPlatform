// H15: original valley course authoring on the approved V0.9 route. No engine changes.
import {proposed,routeLength,station as routeStation} from './routing-v09.mjs';
import {estateHeight} from './southern-ridge-v07.mjs';
import {modules as front,sources as frontSources} from './long-dunes-v02.mjs';
import {FORMAT,transformPoint,validateGeometry,validateTopology,surfaceAt,contains,edgeDistance} from '../construction/geometry.mjs';
import {refineGeometry} from './southern-pot-carving-v01.mjs';
const route=proposed[5],a=route.points[0],b=route.points.at(-1),yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),datum=12;
const spec={slug:'tiplinks-hole-15',name:'TIPLinks — Hole 15',par:route.par,courseId:'8b4b2b40-72a0-4b42-a632-300000000015',holeId:'8b4b2b40-72a0-4b42-a632-300000000115',transform:{yawRadians:yaw,translation:{x:a[0],y:datum,z:a[1]}}};
const bounds={minX:-22,maxX:380,minZ:-42,maxZ:54},length=routeLength(route.points);
const toWorld=(x,z,y=0)=>transformPoint({x,z,y},spec.transform),fromWorld=p=>transformPoint(p,spec.transform,true);
const rawHeight=(x,z)=>{const w=toWorld(x,z);return estateHeight(w.x,w.z)-datum};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},smoother=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
const round=v=>Math.round(v*100)/100,pt=(x,z)=>[round(x),round(z)],bell=(u,v,rx,rz)=>Math.exp(-((u/rx)**2+(v/rz)**2));
function station(yards,off=0){
 const {point:p,u}=routeStation(route,yards);const q=fromWorld({x:p[0]-u[1]*off,z:p[1]+u[0]*off,y:datum});
 return {...q,angle:Math.atan2(u[1],u[0])-yaw};
}
const end=station(length/.9144),gframe={...end,angle:end.angle+.35};
const shift=(p,u,v)=>({x:p.x+u*Math.cos(p.angle)-v*Math.sin(p.angle),z:p.z+u*Math.sin(p.angle)+v*Math.cos(p.angle),angle:p.angle});
const axes=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [dx*c+dz*s,-dx*s+dz*c]};
// Width stations: left, right (m), gradually varying with genuine ground folds.
const sections=[[22,7,8],[42,14,16],[64,18,20],[86,23,22],[108,22,24],[130,19,23],[152,20,20],[174,23,18],[195,25,21],[215,22,24],[235,24,26],[253,23,24],[270,19,20],[288,21,22],[305,20,18],[322,18,17],[340,16,18],[357,15,14]];
function cross(d,v){const p=station(d),a=station(Math.max(0,d-18)),b=station(Math.min(length/.9144,d+18)),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);return pt(p.x-dz/n*v,p.z+dx/n*v)}
function curvedRing(v){return v.flatMap((b,i)=>{const a=v[(i+v.length-1)%v.length],c=v[(i+1)%v.length],d=v[(i+2)%v.length];return [0,.5].map(t=>b.map((y,j)=>round(.5*(2*y+(-a[j]+c[j])*t+(2*a[j]-5*y+4*c[j]-d[j])*t*t+(-a[j]+3*y-3*c[j]+d[j])*t*t*t))))})}
function ellipse(p,rx,rz,irregular=.07,seed=0){return Array.from({length:48},(_,i)=>{const t=i*Math.PI/24,r=1+irregular*(.65*Math.sin(3*t+seed)+.35*Math.cos(5*t-.6)),q=shift(p,rx*r*Math.cos(t),rz*r*Math.sin(t));return pt(q.x,q.z)})}
const fairway=curvedRing([...sections.map(([d,l])=>cross(d,-l)),...sections.slice().reverse().map(([d,l,r])=>cross(d,r))]);
const green=ellipse(gframe,20,14.5,.14,2.3),surround=ellipse(shift(gframe,-7,1),32,24,.13,1.6);
const pinZone=ellipse(gframe,9.5,7.7,.02),pins=[['centre','Centre',0,0],['front','Front left',-5,-3.6],['rear-right','Rear right',5,3.6]].map(([id,name,u,v])=>{const p=shift(gframe,u,v);return {id,name,x:round(p.x),z:round(p.z)}});
// Four strategic pots: preferred drive edge, long left miss, front-left and rear-right. Open right entrance.
const potSpecs=[[216,22,6.4,4.5],[255,-24,7.0,4.5],[342,-19,6.7,4.5],[384,18,6.5,4.4]];
const pots=potSpecs.map(([d,v,rx,rz],i)=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return ellipse(p,rx,rz,.13,i*1.7)});
const brows=potSpecs.map(([d,v,rx,rz])=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return {p,rx,rz}});
const tee=station(0),landing=station(223,6),palette={...frontSources[0].palette};
const source={...spec,localNumber:15,geometryRevision:'tiplinks-h15-cross-dune-v01-g1',packageVersion:'1.0.0',layoutRevision:'standard-v1',northHeadingRadians:Math.atan2(Math.sin(-Math.PI/2-yaw),Math.cos(-Math.PI/2-yaw)),bounds,
 surfaces:{tee:[ellipse(tee,6.5,5.0,.03)],fairway:[fairway],surround:[surround],green:[green],sand:pots,water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,pinZone,aimPoints:[pt(landing.x,landing.z),pt(end.x,end.z)],palette,flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:route.yards}],pins,
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 15 preview geometry',descriptor:'TIPLinks Hole 15 · The Cross-Dune V0.1'}};
const boundary=(x,z)=>smoother(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
// A long shoulder on the higher right follows the ridge, opposite irregular
// collecting hollows on the lower left. Ground contours cross mowing edges.
const features=[[58,25,43,19,1.0,.15],[95,-24,44,17,-.75,.12],[138,28,62,19,2.2,-.27],[180,28,55,21,2.1,-.22],[215,-26,45,18,-.85,.18],[250,31,52,18,1.55,.24],[288,-26,43,18,-1.0,.20],[316,26,49,19,1.6,-.18]].map(([d,v,rx,rz,h,t])=>{const p=station(d,v);return {...p,angle:p.angle+t,rx,rz,h}});
const gy=rawHeight(end.x,end.z);
function greenTarget(u,v){return gy+.011*u+.008*v+.21*Math.tanh((v+.42*u)/10)+.14*Math.exp(-(((u+5)/14)**2+((v+5)/11)**2))-.45*smooth((-v-6)/13)-.25*smooth((-u-9)/12)+.24*smooth((u-9)/12)}
function naturalHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;
 for(const f of features){const [u,v]=axes(f,x,z);h+=f.h*bell(u,v,f.rx,f.rz)}
 for(const {p,rx,rz} of brows){const [bu,bv]=axes(p,x,z);h+=.82*bell(bu-rx-4,bv,11,rz+4)-.38*bell(bu+rx+3,bv,11,rz+4)}
 const [lu,lv]=axes(landing,x,z),lw=(1-smoother((Math.abs(lu)-12)/34))*(1-smoother((Math.abs(lv)-9)/19));
 const target=rawHeight(landing.x,landing.z)+.011*lu+.017*lv+.24*Math.tanh(lu/17)+.13*Math.sin(lv/11+lu/23);
 h+=(target-h)*lw*.88;
 const [u,v]=axes(gframe,x,z);
 h+=1.8*bell(u-14,v-23,44,19)-1.2*bell(u+6,v+27,42,17)+.85*bell(u+25,v-13,37,20);
 // Broad anisotropic feather into the actual ridge; no collar ring.
 const w=(1-smoother((Math.abs(u)-22)/((u<0?61:38)-22)))*(1-smoother((Math.abs(v)-17)/((v<0?38:40)-17)));
 h+=(greenTarget(u,v)-h)*w;
 for(const p of [brows[2],brows[3]]){const [bu,bv]=axes(p.p,x,z);h-=.8*bell(bu+p.rx+4,bv,11,9)}
 const [tu,tv]=axes(tee,x,z),tw=1-smoother((Math.hypot(tu/20,tv/17)-.43)/.57);
 const brow=station(25),[bu,bv]=axes(brow,x,z);
 h-=.25*bell(bu,bv,22,15);
 h+=(rawHeight(0,0)+.002*tu-.004*tv-h)*tw;
 return raw+(h-raw)*boundary(x,z)
}
let geometry;
export function geometryFor(s=source){
 if(s.holeId!==source.holeId||s.geometryRevision!==source.geometryRevision)throw Error('Unknown H15 revision');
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
 // exterior gradients. This is local grading of H15, not a physics adjustment.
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
export const hole15={spec,route,station,toWorld,fromWorld,rawHeight,sources:[source],geometryFor,length};
export const modules=[...front,hole15],sources=[...frontSources,source],newSources=[source];
validateTopology(modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform})),modules.slice(1).map((m,i)=>[modules[i].spec.holeId,m.spec.holeId]));
