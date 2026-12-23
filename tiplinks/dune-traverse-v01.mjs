// H13: original valley course authoring on the approved V0.8 route. No engine changes.
import {proposed,routeLength,station as routeStation} from './routing-v08.mjs';
import {estateHeight} from './southern-ridge-v07.mjs';
import {modules as front,sources as frontSources} from './southern-headland-v01.mjs';
import {FORMAT,transformPoint,validateGeometry,validateTopology,surfaceAt,contains,edgeDistance} from '../construction/geometry.mjs';
import {refineGeometry} from './southern-pot-carving-v01.mjs';
const route=proposed[3],a=route.points[0],b=route.points.at(-1),yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),datum=25;
const spec={slug:'tiplinks-hole-13',name:'TIPLinks — Hole 13',par:route.par,courseId:'8b4b2b40-72a0-4b42-a632-300000000013',holeId:'8b4b2b40-72a0-4b42-a632-300000000113',transform:{yawRadians:yaw,translation:{x:a[0],y:datum,z:a[1]}}};
const bounds={minX:-22,maxX:510,minZ:-110,maxZ:55},length=routeLength(route.points);
const toWorld=(x,z,y=0)=>transformPoint({x,z,y},spec.transform),fromWorld=p=>transformPoint(p,spec.transform,true);
const rawHeight=(x,z)=>{const w=toWorld(x,z);return estateHeight(w.x,w.z)-datum};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},smoother=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
const round=v=>Math.round(v*100)/100,pt=(x,z)=>[round(x),round(z)],bell=(u,v,rx,rz)=>Math.exp(-((u/rx)**2+(v/rz)**2));
function station(yards,off=0){
 const {point:p,u}=routeStation(route,yards);const q=fromWorld({x:p[0]-u[1]*off,z:p[1]+u[0]*off,y:datum});
 return {...q,angle:Math.atan2(u[1],u[0])-yaw};
}
const end=station(length/.9144),gframe={...end,angle:end.angle+.23};
const shift=(p,u,v)=>({x:p.x+u*Math.cos(p.angle)-v*Math.sin(p.angle),z:p.z+u*Math.sin(p.angle)+v*Math.cos(p.angle),angle:p.angle});
const axes=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [dx*c+dz*s,-dx*s+dz*c]};
// Width stations: left, right (m), gradually varying with genuine ground folds.
const sections=[[22,6,8],[42,12,13],[65,16,13],[90,17,18],[113,14,16],[135,17,20],[158,20,18],[178,17,21],[195,20,22],[213,23,23],[232,22,24],[253,18,21],[275,18,16],[296,15,19],[318,18,15],[340,19,17],[362,18,21],[382,23,20],[400,22,24],[420,20,23],[440,17,19],[461,18,16],[482,16,19],[501,17,14],[515,14,11]];
function cross(d,v){const p=station(d),a=station(Math.max(0,d-18)),b=station(Math.min(length/.9144,d+18)),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);return pt(p.x-dz/n*v,p.z+dx/n*v)}
function curvedRing(v){return v.flatMap((b,i)=>{const a=v[(i+v.length-1)%v.length],c=v[(i+1)%v.length],d=v[(i+2)%v.length];return [0,.5].map(t=>b.map((y,j)=>round(.5*(2*y+(-a[j]+c[j])*t+(2*a[j]-5*y+4*c[j]-d[j])*t*t+(-a[j]+3*y-3*c[j]+d[j])*t*t*t))))})}
function ellipse(p,rx,rz,irregular=.07,seed=0){return Array.from({length:48},(_,i)=>{const t=i*Math.PI/24,r=1+irregular*(.65*Math.sin(3*t+seed)+.35*Math.cos(5*t-.6)),q=shift(p,rx*r*Math.cos(t),rz*r*Math.sin(t));return pt(q.x,q.z)})}
const fairway=curvedRing([...sections.map(([d,l])=>cross(d,-l)),...sections.slice().reverse().map(([d,l,r])=>cross(d,r))]);
const green=ellipse(gframe,19,14.5,.11,2.0),surround=ellipse(shift(gframe,-6,-2),36,25,.12,1.2);
const pinZone=ellipse(gframe,9.5,7.7,.02),pins=[['centre','Centre',0,0],['front','Front left',-5,-3.6],['rear-right','Rear right',5,3.6]].map(([id,name,u,v])=>{const p=shift(gframe,u,v);return {id,name,x:round(p.x),z:round(p.z)}});
// Five staggered pots: inside bend, outer drive runout, second landing, front-right and rear-left. Open left-center approach.
const potSpecs=[[215,-21,7.2,4.5],[249,21,7.8,4.8],[394,-20,7.0,4.6],[503,19.5,7.3,4.6],[540,-24,6.8,4.5]];
const pots=potSpecs.map(([d,v,rx,rz],i)=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return ellipse(p,rx,rz,.13,i*1.7)});
const brows=potSpecs.map(([d,v,rx,rz])=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return {p,rx,rz}});
const tee=station(0),landing=station(220,3),layup=station(400,3),palette={...frontSources[0].palette};
const source={...spec,localNumber:13,geometryRevision:'tiplinks-h13-dune-traverse-v01-g1',packageVersion:'1.0.0',layoutRevision:'standard-v1',northHeadingRadians:Math.atan2(Math.sin(-Math.PI/2-yaw),Math.cos(-Math.PI/2-yaw)),bounds,
 surfaces:{tee:[ellipse(tee,6.5,5.0,.03)],fairway:[fairway],surround:[surround],green:[green],sand:pots,water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,pinZone,aimPoints:[pt(landing.x,landing.z),pt(layup.x,layup.z),pt(end.x,end.z)],palette,flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:route.yards}],pins,
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 13 preview geometry',descriptor:'TIPLinks Hole 13 · The Dune Traverse V0.1'}};
const boundary=(x,z)=>smoother(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
// Broad, elongated dune shoulders merge into the native valley. Opposing
// folds create different stances rather than alternating artificial bumps.
const features=[[62,-24,42,19,1.8,.22],[102,23,48,19,-.9,-.30],[145,-27,47,20,2.25,.15],[185,26,35,18,-1.2,.32],[209,-31,42,20,1.7,-.24],[250,28,36,20,.7,.15],[282,-25,43,21,1.9,-.20],[318,23,37,20,-1.05,.32],[350,-28,45,20,2.1,.20],[378,28,36,19,-.8,.25],[411,-29,40,20,1.6,-.20],[447,24,44,17,-1.25,-.22],[477,-26,40,18,1.4,.24]].map(([d,v,rx,rz,h,t])=>{const p=station(d,v);return {...p,angle:p.angle+t,rx,rz,h}});
// Native shelf height at the green; no entire-green pad or edge-distance collar.
const gy=rawHeight(end.x,end.z);
function greenTarget(u,v){return gy+.005*u-.006*v+.00030*v*v-.00023*u*u+.16*Math.tanh((v-.36*u)/10)+.12*Math.exp(-(((u+7)/11)**2+((v+6)/10)**2))+.59*smooth((-v-6)/11)-.39*smooth((v-6)/10)+.34*smooth((u-8)/11)}
function naturalHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;
 for(const f of features){const [u,v]=axes(f,x,z);h+=f.h*bell(u,v,f.rx,f.rz)}
 for(const {p,rx,rz} of brows){const [bu,bv]=axes(p,x,z);h+=.82*bell(bu-rx-4,bv,11,rz+4)-.22*bell(bu+rx+3,bv,10,rz+4)}
 // Directional receiving shelves follow native heights. A gentle uphill tongue
 // at the far end of each shelf checks downhill rollout without a barrier/ridge.
 for(const p of [landing,layup]){const [u,v]=axes(p,x,z),w=(1-smoother((Math.abs(u)-10)/34))*(1-smoother((Math.abs(v)-10)/18));
  const target=rawHeight(p.x,p.z)-.012*u+.006*v+.25*Math.tanh(u/10)+.12*Math.sin(v/9+u/18);
  h+=(target-h)*w*.90;
 }
 const [u,v]=axes(gframe,x,z);
 h+=2.2*bell(u+7,v+29,49,18)-1.35*bell(u+6,v-28,42,17)+.85*bell(u-26,v+11,27,20);
 h+=-.85*bell(u+34,v-6,41,22)+.45*bell(u+27,v+13,26,16);
 const w=(1-smoother((Math.abs(u)-21)/((u<0?54:39)-21)))*(1-smoother((Math.abs(v)-17)/((v<0?40:41)-17)));
 h+=(greenTarget(u,v)-h)*w;
 // Tee is part of the headland shoulder; retain its native elevation and 
 // locally grade the brow just in front for a readable first landing.
 const rear=brows.at(-1),[ru,rv]=axes(rear.p,x,z);
 h-=1.8*bell(ru+rear.rx+5,rv,11,11); // low recovery exit cut into the native shoulder
 const [tu,tv]=axes(tee,x,z),tw=1-smoother((Math.hypot(tu/20,tv/17)-.43)/.57);
 const brow=station(25),[bu,bv]=axes(brow,x,z);
 h-=1.05*bell(bu,bv,22,15);
 h+=(rawHeight(0,0)+.002*tu-.004*tv-h)*tw;
 return raw+(h-raw)*boundary(x,z)
}
let geometry;
export function geometryFor(s=source){
 if(s.holeId!==source.holeId||s.geometryRevision!==source.geometryRevision)throw Error('Unknown H13 revision');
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
 // exterior gradients. This is local grading of H13, not a physics adjustment.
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
export const hole13={spec,route,station,toWorld,fromWorld,rawHeight,sources:[source],geometryFor,length};
export const modules=[...front,hole13],sources=[...frontSources,source],newSources=[source];
validateTopology(modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform})),modules.slice(1).map((m,i)=>[modules[i].spec.holeId,m.spec.holeId]));
