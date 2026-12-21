// TIPLinks Opening Sequence V0.1 — original hole, on the approved estate.
// Authored metres, not an engine fork. Standalone practice physics; adjacent
// landscape is visual only until connected playing topology is approved.
import {SITE,elevation,noise} from '../terrain/model.mjs';
import {FORMAT,groundAt,validateGeometry,transformPoint,contains,edgeDistance,surfaceAt} from '../construction/geometry.mjs';
const round=n=>Math.round(n*100)/100,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
const yaw=Math.atan2(-155,220),L=Math.hypot(220,155),datum=16;
export const spec=Object.freeze({slug:'tiplinks-hole-1',name:'TIPLinks — Hole 1',par:4,courseId:'8b4b2b40-72a0-4b42-a632-300000000001',holeId:'8b4b2b40-72a0-4b42-a632-300000000011',length:L,transform:Object.freeze({yawRadians:yaw,translation:Object.freeze({x:1300,y:datum,z:735})})});
export const toWorld=(x,z,y=0)=>transformPoint({x,y,z},spec.transform);
export const fromWorld=p=>transformPoint(p,spec.transform,true);
// Cache only raw 5m estate nodes; use the identical triangular interpolation.
const cache=new Map();
function node(x,z){const k=x+':'+z;if(!cache.has(k)){if(cache.size>140000)cache.clear();cache.set(k,elevation(x,z))}return cache.get(k)}
export function rawHeight(x,z){const w=toWorld(x,z),s=SITE.step,ix=Math.floor(w.x/s)*s,iz=Math.floor(w.z/s)*s,u=(w.x-ix)/s,v=(w.z-iz)/s,a=node(ix,iz),b=node(ix+s,iz),c=node(ix,iz+s),d=node(ix+s,iz+s);return (u>=v?a+(b-a)*u+(d-b)*v:a+(d-c)*u+(c-a)*v)-datum}
const ellipse=(x,z,rx,rz,irregular=0)=>Array.from({length:40},(_,i)=>{const a=i*2*Math.PI/40,r=1+irregular*(.7*Math.sin(3*a+.7)+.3*Math.cos(5*a));return [round(x+rx*r*Math.cos(a)),round(z+rz*r*Math.sin(a))]});
// Smooth station-defined outline, with a broad landing and taper towards green.
function curvedRing(vertices){return vertices.flatMap((b,i)=>{const a=vertices[(i+vertices.length-1)%vertices.length],c=vertices[(i+1)%vertices.length],d=vertices[(i+2)%vertices.length];return [0,.25,.5,.75].map(t=>b.map((v,j)=>round(.5*((2*v)+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(-a[j]+3*v-3*c[j]+d[j])*t*t*t))))})}
const bounds={minX:-40,maxX:312,minZ:-62,maxZ:62};
const fairway=curvedRing([[22,0],[40,-15],[76,-18],[112,-22],[149,-24],[166,-23],[190,-21],[216,-19],[240,-15],[258,-10],[269,1],[255,13],[232,15],[215,17],[192,20],[166,22],[149,23],[118,24],[83,20],[48,15]]);
const sand=curvedRing([[188,23],[194,19],[204,19],[211,23],[215,29],[207,32],[199,29],[191,30]]);
const green=ellipse(L,0,16,13,.055),surround=ellipse(L-5,-1,26,19,.075);
const source={slug:spec.slug,name:spec.name,courseId:spec.courseId,holeId:spec.holeId,par:4,geometryRevision:'tiplinks-opening-g1',northHeadingRadians:-Math.PI/2-yaw,bounds,
 surfaces:{tee:[ellipse(0,0,7,5,.025)],fairway:[fairway],surround:[surround],green:[green],sand:[sand],water:[],outOfBounds:[]},
 paths:[],trees:[],waterLevel:null,pinZone:ellipse(L,0,10,7),
 aimPoints:[[151,-3],[round(L),0]],palette:{rough:'#687c46',tee:'#91ab63',fairway:'#8ba45c',surround:'#94ae68',green:'#a7bd77',sand:'#d9bd86',water:'#39798c'},flagColor:[1,1,.95],
 tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:Math.round(L/.9144)}],
 pins:[{id:'centre',name:'Centre',x:round(L),z:0},{id:'front',name:'Front left',x:round(L-7),z:-3},{id:'rear-right',name:'Rear right',x:round(L+6),z:4}],
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 1 preview geometry',descriptor:'TIPLinks opening hole · architectural practice preview'}};
export const sources=[source];
const teeY=rawHeight(0,0),landingY=rawHeight(151,0),greenY=rawHeight(L,0);
function blend(h,x,z,cx,cz,rx,rz,inner,target){const r=Math.hypot((x-cx)/rx,(z-cz)/rz);return h+(target-h)*(1-smooth((r-inner)/(1-inner)))}
export function authorHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;
 h=blend(h,x,z,0,0,23,18,.40,teeY+.005*x+.004*z);
 // Retain an uphill rolling fairway, reducing only the centre landing grade.
 h=blend(h,x,z,151,0,60,38,.48,landingY+.035*(x-151)+.012*z);
 // Continuous green/apron plane with subtle changing gradients, no tier wall.
 const gx=x-L;
 const target=greenY+.007*gx+.008*z+.075*Math.sin(gx/10)+.055*Math.sin(z/9)-.85*smooth((-gx-13)/18);
 h=blend(h,x,z,L,0,40,34,.55,target);
 // Modest dune shoulder and soft-sided sand, open centre-left.
 h+=.55*Math.exp(-(((x-205)/13)**2+((z-33)/7)**2));
 if(x>=185&&x<=218&&z>=16&&z<=35&&contains([x,z],sand))h-=.78*smooth(edgeDistance([x,z],sand)/3.6);
 const fade=smooth(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
 return raw+(h-raw)*fade;
}
export function geometryFor(src){
 if(src.holeId!==spec.holeId)throw Error('Unknown TIPLinks opening hole');
 const b=src.bounds,nx=b.maxX-b.minX+1,nz=b.maxZ-b.minZ+1,cm=[];
 for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++)cm.push(Math.round(authorHeight(x,z)*100));
 const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=src;
 return validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds:b,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor});
}
// Actual course triangle heights inside the rotated local footprint; outside
// use the continuous world field with the boundary's centimetre quantization
// correction tapered away. The render field is never assigned to physics.
export function openingView(active){
 if(active.slot.holeId!==spec.holeId)throw Error('Not TIPLinks Hole 1');
 const g=active.geometry,b=g.bounds;
 const ground=(x,z)=>{
  const cx=clamp(x,b.minX,b.maxX),cz=clamp(z,b.minZ,b.maxZ);
  if(cx===x&&cz===z)return active.course.ground(x,z);
  const correction=active.course.ground(cx,cz)-rawHeight(cx,cz);
  return rawHeight(x,z)+correction*(1-smooth(Math.hypot(x-cx,z-cz)/12));
 };
 const vb={minX:-320,maxX:820,minZ:-365,maxZ:365};
 const path=r=>'M '+r.map(p=>p.join(' ')).join(' L ')+' Z';
 // Material patches on the visual layer are under the real playing surfaces.
 // These native grass patches are not hazards, nor neighboring hole geometry.
 const scrub=[],tufts=[];
 for(let x=vb.minX+12;x<vb.maxX-12;x+=22)for(let z=vb.minZ+12;z<vb.maxZ-12;z+=21){
  const w=toWorld(x,z),n=noise(w.x+820,w.z-500,61);
  if(n>.28)scrub.push(ellipse(x+4*n,z-3*n,9+4*n,6+3*n,.21));
 }
 for(let x=b.minX+3;x<b.maxX-3;x+=3.7)for(let z=b.minZ+3;z<b.maxZ-3;z+=3.7){
  const w=toWorld(x,z),n=noise(w.x+817,w.z-506,19);
  if(n<.30)continue;
  const tx=x+1.2*n,tz=z-1.1*n;
  if(surfaceAt(g,tx,tz)!=='rough'||['fairway','green','surround','tee','sand'].some(k=>g.surfaces[k].some(r=>edgeDistance([tx,tz],r)<2.2)))continue;
  tufts.push({x:tx,z:tz,height:.29+.29*n,radius:.28+.27*n,color:[.66,.61,.37]});
 }
 const visual={...active.course,shapes:{...active.course.shapes,coastalScrub:scrub.map(path).join(' ')},palette:{...active.course.palette,coastalScrub:'#82864d'}};
 return {bounds:vb,ground,world:(x,z)=>toWorld(x,z),layers:[{course:visual,foreground:true,transform:{a:1,b:0,x:0,z:0}}],scenery:{trees:[],fescue:tufts},flags:[],waterLayers:[]};
}
