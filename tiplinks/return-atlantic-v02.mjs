import {geometryFor as priorGeometry,newSources as priorSources} from './return-atlantic-v01.mjs';
// H10: original course authoring on the approved V0.6 route. No engine changes.
import {proposed,routeLength,station as routeStation} from './routing-v06.mjs';
import {estateHeight} from './estate-expansion-v05.mjs';
import {modules as front,sources as frontSources} from './headland-architecture-v01.mjs';
import {FORMAT,transformPoint,validateGeometry,validateTopology,surfaceAt,contains,edgeDistance} from '../construction/geometry.mjs';
import {refineGeometry} from './southern-pot-carving-v01.mjs';
const route=proposed[0],a=route.points[0],b=route.points.at(-1),yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),datum=25;
const spec={slug:'tiplinks-hole-10',name:'TIPLinks — Hole 10',par:route.par,courseId:'8b4b2b40-72a0-4b42-a632-300000000010',holeId:'8b4b2b40-72a0-4b42-a632-300000000110',transform:{yawRadians:yaw,translation:{x:a[0],y:datum,z:a[1]}}};
const bounds={minX:-20,maxX:355,minZ:-47,maxZ:48},length=routeLength(route.points);
const toWorld=(x,z,y=0)=>transformPoint({x,z,y},spec.transform),fromWorld=p=>transformPoint(p,spec.transform,true);
const rawHeight=(x,z)=>{const w=toWorld(x,z);return estateHeight(w.x,w.z)-datum};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},smoother=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
const round=v=>Math.round(v*100)/100,pt=(x,z)=>[round(x),round(z)],bell=(u,v,rx,rz)=>Math.exp(-((u/rx)**2+(v/rz)**2));
function station(yards,off=0){
 const {point:p,u}=routeStation(route,yards);const q=fromWorld({x:p[0]-u[1]*off,z:p[1]+u[0]*off,y:datum});
 return {...q,angle:Math.atan2(u[1],u[0])-yaw};
}
const end=station(length/.9144),gframe={...end,angle:end.angle-.23};
const shift=(p,u,v)=>({x:p.x+u*Math.cos(p.angle)-v*Math.sin(p.angle),z:p.z+u*Math.sin(p.angle)+v*Math.cos(p.angle),angle:p.angle});
const axes=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [dx*c+dz*s,-dx*s+dz*c]};
// Width stations: left, right (m), gradually varying with genuine ground folds.
const sections=[[17,6,7],[30,12,10],[54,17,16],[78,18,20],[100,16,19],[120,19,16],[140,17,20],[162,20,18],[182,19,19],[200,20,19],[218,21,19],[238,18,21],[258,19,19],[280,16,19],[300,18,15],[318,15,14],[335,12,11]];
function cross(d,v){const p=station(d),a=station(Math.max(0,d-18)),b=station(Math.min(length/.9144,d+18)),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);return pt(p.x-dz/n*v,p.z+dx/n*v)}
function curvedRing(v){return v.flatMap((b,i)=>{const a=v[(i+v.length-1)%v.length],c=v[(i+1)%v.length],d=v[(i+2)%v.length];return [0,1/3,2/3].map(t=>b.map((y,j)=>round(.5*(2*y+(-a[j]+c[j])*t+(2*a[j]-5*y+4*c[j]-d[j])*t*t+(-a[j]+3*y-3*c[j]+d[j])*t*t*t))))})}
function ellipse(p,rx,rz,irregular=.07,seed=0){return Array.from({length:48},(_,i)=>{const t=i*Math.PI/24,r=1+irregular*(.65*Math.sin(3*t+seed)+.35*Math.cos(5*t-.6)),q=shift(p,rx*r*Math.cos(t),rz*r*Math.sin(t));return pt(q.x,q.z)})}
const fairway=curvedRing([...sections.map(([d,l])=>cross(d,-l)),...sections.slice().reverse().map(([d,l,r])=>cross(d,r))]);
const green=ellipse(gframe,15.6,13.6,.13,.8),surround=ellipse(shift(gframe,-5,-2),29,22,.12,1.2);
const pinZone=ellipse(gframe,9.5,7.7,.02),pins=[['centre','Centre',0,0],['front','Front left',-5,-3.6],['rear-right','Rear right',5,3.6]].map(([id,name,u,v])=>{const p=shift(gframe,u,v);return {id,name,x:round(p.x),z:round(p.z)}});
// The left pot guards the favorable angle; the right pot catches long drives.
// The right approach pot leaves an open left/central entrance. The fourth pot
// sits on the lower rear-right flank, where the native terrain permits a rear escape; the left approach stays open.
const potSpecs=[[220,-17.5,6.8,4.8],[255,18,7.0,4.6],[330,18.5,6.9,4.7],[365,18.5,6.1,4.5]];
const pots=potSpecs.map(([d,v,rx,rz],i)=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return ellipse(p,rx,rz,.13,i*1.7)});
const brows=potSpecs.map(([d,v,rx,rz])=>{const p=station(d,v);p.angle=Math.atan2(end.z-p.z,end.x-p.x);return {p,rx,rz}});
const tee=station(0),landing=station(208,4),palette={...frontSources[0].palette};
const source={...spec,localNumber:10,geometryRevision:'tiplinks-h10-return-v02-g1',packageVersion:'1.1.0',layoutRevision:'standard-v1',northHeadingRadians:Math.atan2(Math.sin(-Math.PI/2-yaw),Math.cos(-Math.PI/2-yaw)),bounds,
 surfaces:{tee:[ellipse(tee,5.7,4.8,.03)],fairway:[fairway],surround:[surround],green:[green],sand:pots,water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,pinZone,aimPoints:[pt(station(137).x,station(137).z),pt(landing.x,landing.z),pt(end.x,end.z)],palette,flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:route.yards}],pins,
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 10 preview geometry',descriptor:'TIPLinks Hole 10 · The Return to the Atlantic V0.2'}};
const boundary=(x,z)=>smoother(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
const features=[[63,-20,38,16,.8,.30],[108,25,47,17,1.6,-.16],[138,-21,44,16,-.8,.18],[175,24,40,17,1.3,.21],[206,-12,34,16,.55,-.35],[238,23,40,19,-.65,.27],[276,-22,43,16,1.1,-.24],[303,20,32,17,-.75,.18]].map(([d,v,rx,rz,h,t])=>{const p=station(d,v);return {...p,angle:p.angle+t,rx,rz,h}});
const gy=rawHeight(end.x,end.z);
// Continuous putting contours and a diagonal fold. Use a broad directional
// support, independent of the mowing boundary; never an edge-distance collar.
function greenTarget(u,v){return gy-.010*u-.008*v+.00036*v*v-.00030*u*u+.105*Math.tanh((v-.4*u)/6.8)+.09*Math.exp(-(((u+4)/7)**2+((v+5)/6)**2)) + .26*smooth((-v-6)/10)-.21*smooth((u-8)/11)}
function naturalHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;
 for(const f of features){const [u,v]=axes(f,x,z);h+=f.h*bell(u,v,f.rx,f.rz)}
 for(const {p,rx,rz} of brows){const [bu,bv]=axes(p,x,z);h+=.88*bell(bu-rx-4,bv,10,rz+4)-.24*bell(bu+rx+3,bv,9,rz+4)}
 const [u,v]=axes(gframe,x,z);
 // Left gathering dune, right recovery hollow: directional and continuous.
 h+=2.15*bell(u+1,v+27,42,17)-1.25*bell(u+10,v-28,33,17) + .85*bell(u-22,v+11,26,18);
 // A slight receiving apron at the bottom of the descent, not a hard shelf.
 h+=.62*bell(u+29,v+4,25,18) - .48*bell(u+25,v-10,23,14);
 const w=(1-smoother((Math.abs(u)-17)/((u<0?55:35)-17)))*(1-smoother((Math.abs(v)-15)/((v<0?39:38)-15)));
 h+=(greenTarget(u,v)-h)*w;
 const [tu,tv]=axes(tee,x,z),tw=1-smoother((Math.hypot(tu/14,tv/13)-.45)/.55);
 h+=(rawHeight(0,0)+.002*tu-.004*tv-h)*tw;
 return raw+(h-raw)*boundary(x,z)
}
let geometry;
export function geometryFor(s=source){
 if(s.holeId!==source.holeId||s.geometryRevision!==source.geometryRevision)throw Error('Unknown H10 revision');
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
 const cap=(a,b)=>kind[a]===2&&kind[b]===2?8:kind[a]&&kind[b]?11:kind[a]||kind[b]?15:62;
 function env(sign,anchors=false){const v=cm.map((h,i)=>anchors&&kind[i]!==2?100000:sign*h);for(let n=0;n<nx+nz;n++){let changed=false;
  for(const rev of [false,true])for(let j0=0;j0<nz;j0++)for(let i0=0;i0<nx;i0++){
   const i=rev?nx-1-i0:i0,j=rev?nz-1-j0:j0,k=j*nx+i;
   for(const l of [i?k-1:-1,i<nx-1?k+1:-1,j?k-nx:-1,j<nz-1?k+nx:-1])if(l>=0&&v[l]+cap(k,l)<v[k]){v[k]=v[l]+cap(k,l);changed=true}
  }if(!changed)break
 }return v}
 const lo=env(1),hi=env(-1),amin=env(-1,true),amax=env(1,true),base=validateGeometry({...pre,heightfield:{spacing:1,nx,nz,cm:cm.map((h,i)=>kind[i]===2?h:Math.round(clamp((lo[i]-hi[i])/2,-amin[i],amax[i])) )}});
 const carved=refineGeometry(source,base,{old:{surfaces:{sand:[]}},spec});
 // Fairway-side shoulders of the pots must join a playable ground surface.
 // Keep the sand and putting/tee cores intact, and constrain only excessive
 // exterior gradients. This is local grading of H10, not a physics adjustment.
 const dist=[],fixed=[],heights=carved.heightfield.cm;
 for(let z=bounds.minZ;z<=bounds.maxZ;z++)for(let x=bounds.minX;x<=bounds.maxX;x++){
  const i=dist.length,q=[x,z],d=Math.min(...pots.map(r=>contains(q,r)?0:edgeDistance(q,r)));
  dist.push(d);fixed.push(kind[i]===2||d===0||x===bounds.minX||x===bounds.maxX||z===bounds.minZ||z===bounds.maxZ)
 }
 const grade=(a,b)=>{const d=Math.min(dist[a],dist[b]),normal=kind[a]&&kind[b]?11:kind[a]||kind[b]?15:62;return d<4?Math.round(normal+(65-normal)*(1-smooth(d/4))):normal};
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
 // Keep prior ground byte-exact outside the bunker/green work envelopes and at field joins.
 const oldCm=priorGeometry(priorSources[0]).heightfield.cm;
 const local=solved.map((h,i)=>{
  const x=bounds.minX+i%nx,z=bounds.minZ+Math.floor(i/nx);
  const greenInfluence=1-smoother((Math.hypot(x-end.x,z-end.z)-48)/22);
  const potInfluence=Math.max(...brows.map(({p})=>1-smoother((Math.hypot(x-p.x,z-p.z)-24)/15)));
  const edge=smoother(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/6);
  return Math.round(oldCm[i]+(h-oldCm[i])*Math.max(greenInfluence,potInfluence)*edge)
 });
 geometry=validateGeometry({...carved,heightfield:{...carved.heightfield,cm:local}});return geometry
}
export const hole10={spec,route,station,toWorld,fromWorld,rawHeight,sources:[source],geometryFor,length};
export const modules=[...front,hole10],sources=[...frontSources,source],newSources=[source];
validateTopology(modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform})),modules.slice(1).map((m,i)=>[modules[i].spec.holeId,m.spec.holeId]));
