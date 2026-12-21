// TIPLinks Opening Sequence V0.2 — original hole, on the approved estate.
// Authored metres, not an engine fork. Standalone practice physics; adjacent
// landscape is visual only until connected playing topology is approved.
import {SITE,elevation} from '../terrain/model.mjs';
import {FORMAT,groundAt,validateGeometry,transformPoint,contains,edgeDistance} from '../construction/geometry.mjs';
import {nativeGrass,paintLinksGround,surfaceEdges} from './landscape.mjs';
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
const source={slug:spec.slug,name:spec.name,courseId:spec.courseId,holeId:spec.holeId,par:4,geometryRevision:'tiplinks-opening-g2',packageVersion:'1.1.0',layoutRevision:'standard-v2',northHeadingRadians:-Math.PI/2-yaw,bounds,
 surfaces:{tee:[ellipse(0,0,7,5,.025)],fairway:[fairway],surround:[surround],green:[green],sand:[sand],water:[],outOfBounds:[]},
 paths:[],trees:[],waterLevel:null,pinZone:ellipse(L,0,10,7),
 aimPoints:[[151,-3],[round(L),0]],palette:{rough:'#72804b',tee:'#819647',fairway:'#82984b',surround:'#889c50',green:'#9fb363',sand:'#d7b77e',water:'#39798c'},flagColor:[1,1,.95],
 tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:Math.round(L/.9144)}],
 pins:[{id:'centre',name:'Centre',x:round(L),z:0},{id:'front',name:'Front left',x:round(L-7),z:-3},{id:'rear-right',name:'Rear right',x:round(L+6),z:4}],
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 1 preview geometry',descriptor:'TIPLinks opening hole · landscape and architectural character V0.2'}};
export const sources=[source];
const clearShort=surfaceEdges(source.surfaces);
// Staggered elongated dune shoulders and lower swales instead of symmetric walls.
// [centre x,z, half-length, half-width, yaw, metre rise]
const DUNES=Object.freeze([[8,-23,18,10,-.24,2.3],[34,31,23,13,.27,3.5],[73,-34,23,13,-.23,4.1],[101,-45,20,10,.33,1.9],[111,34,31,12,.22,3.0],[158,-38,28,13,-.10,4.0],[183,38,16,10,.30,2.2],[211,38,22,12,-.33,3.4],[242,-34,22,13,.26,3.5],[281,31,19,12,-.31,2.9],[296,-25,14,12,.17,2.0],[121,-34,18,12,.07,-.75],[237,42,17,11,.11,-.65]]);
function duneRelief(x,z){
 let h=0;for(const [cx,cz,rx,rz,yaw,rise] of DUNES){const dx=x-cx,dz=z-cz,c=Math.cos(yaw),s=Math.sin(yaw);h+=rise*Math.exp(-(((dx*c+dz*s)/rx)**2+((-dx*s+dz*c)/rz)**2))}
 const distance=clearShort(x,z,16);return h*smooth(distance/16);
}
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
 if(x>=185&&x<=218&&z>=16&&z<=35&&contains([x,z],sand))h-=.88*smooth(edgeDistance([x,z],sand)/3.6);
 // Local relief is part of validated collision terrain: exclude short grass and
 // sand, then feather shoulder crests by true distance from their boundaries.
 h+=duneRelief(x,z);
 // Gently undulate only the wide fairway margins; protect the practiced centre
 // lane, tee and green complex, and do not change the approved outline.
 if(x>36&&x<238&&Math.abs(z)>9&&contains([x,z],fairway)){
  const edge=smooth(edgeDistance([x,z],fairway)/5),lane=smooth((Math.abs(z)-9)/9),ends=smooth((x-36)/25)*smooth((238-x)/25);
  h+=.24*Math.sin((x+z*.65)/13)*lane*edge*ends;
 }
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
 const tufts=nativeGrass({bounds:b,surfaces:g.surfaces,toWorld});
 const visual={...active.course,paintGroundDetails:c=>paintLinksGround(c,{viewBounds:vb,playBounds:b,shapes:active.course.shapes,toWorld,tufts})};
 return {bounds:vb,ground,world:(x,z)=>toWorld(x,z),layers:[{course:visual,foreground:true,transform:{a:1,b:0,x:0,z:0}}],scenery:{trees:[],fescue:tufts},flags:[],waterLayers:[]};
}
