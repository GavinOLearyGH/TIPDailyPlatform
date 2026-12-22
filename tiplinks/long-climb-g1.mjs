// Hole 5 V0.1 — The Long Climb, original TIPLinks authoring on the approved estate.
// Fairway relief, bunker bowls and saddle contours are real geometry, never engine rules.
import {FORMAT,validateGeometry,transformPoint,contains,edgeDistance} from '../construction/geometry.mjs';
import {spec as first,fromWorld as firstLocal,rawHeight as firstRawHeight,sources as firstSources} from './opening-g2.mjs';
import {surfaceEdges} from './landscape.mjs';
const round=n=>Math.round(n*100)/100,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
const yaw=Math.atan2(-205,-445),datum=8;
export const route=Object.freeze([[895,295],[750,240],[450,90]].map(Object.freeze));
export const spec=Object.freeze({slug:'tiplinks-hole-5',name:'TIPLinks — Hole 5',par:5,courseId:'8b4b2b40-72a0-4b42-a632-300000000005',holeId:'8b4b2b40-72a0-4b42-a632-300000000015',transform:Object.freeze({yawRadians:yaw,translation:Object.freeze({x:895,y:datum,z:295})})});
export const toWorld=(x,z,y=0)=>transformPoint({x,y,z},spec.transform);
export const fromWorld=p=>transformPoint(p,spec.transform,true);
const line=route.map(([x,z])=>fromWorld({x,z,y:datum}));
const segments=line.slice(1).map((p,i)=>{const a=line[i],x=p.x-a.x,z=p.z-a.z,len=Math.hypot(x,z);return {a,p,len,dx:x/len,dz:z/len}});
export const length=segments.reduce((n,s)=>n+s.len,0);
export function station(d,side=0){d=clamp(d,0,length);let seg=segments[0];for(const q of segments){seg=q;if(d<=q.len)break;d-=q.len}return {x:seg.a.x+seg.dx*d-seg.dz*side,z:seg.a.z+seg.dz*d+seg.dx*side,angle:Math.atan2(seg.dz,seg.dx)}}
const center=line.at(-1),firstAngle=station(0).angle,finalAngle=station(length).angle;
const point=(x,z)=>[round(x),round(z)],yd=n=>n*.9144;
const axes=(x,z,p)=>{const u=x-p.x,v=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [u*c+v*s,-u*s+v*c]};
function ellipse(x,z,rx,rz,angle=0,irregular=0){const c=Math.cos(angle),s=Math.sin(angle);return Array.from({length:40},(_,i)=>{const a=i*2*Math.PI/40,r=1+irregular*(.7*Math.sin(3*a+.7)+.3*Math.cos(5*a)),u=rx*r*Math.cos(a),v=rz*r*Math.sin(a);return point(x+u*c-v*s,z+u*s+v*c)})}
function curvedRing(vertices){return vertices.flatMap((b,i)=>{const a=vertices[(i+vertices.length-1)%vertices.length],c=vertices[(i+1)%vertices.length],d=vertices[(i+2)%vertices.length];return [0,1/3,2/3].map(t=>b.map((v,j)=>round(.5*((2*v)+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(-a[j]+3*v-3*c[j]+d[j])*t*t*t))))})}
function cross(d,off){const p=station(d),a=station(d-14),b=station(d+14),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);return point(p.x-dz/n*off,p.z+dx/n*off)}
// Wider valley landing followed by a narrowing climb, a generous intermediate
// shelf and an offset upper landing. One continuous run-up, no forced carry.
const sections=[[25,7,8],[43,13,15],[66,18,20],[93,21,22],[123,22,24],[154,24,25],[180,23,26],[205,23,25],[230,21,23],[255,18,22],[280,19,21],[306,20,21],[329,22,22],[349,23,23],[368,21,23],[390,19,21],[410,18,17],[433,19,16],[453,17,15],[471,11,12]];
const fairway=curvedRing([...sections.map(([d,l])=>cross(d,-l)),...sections.slice().reverse().map(([d,l,r])=>cross(d,r))]);
const greenAngle=finalAngle+.29,green=ellipse(center.x,center.z,19,13.6,greenAngle,.10),apron=station(length-7,-1),surround=ellipse(apron.x,apron.z,29,21,greenAngle,.09);
export const firstLanding=station(yd(208),6),secondLanding=station(yd(375),1),upperLanding=station(yd(438),-7);
export const hazards=[station(yd(218),-20),station(yd(427),17),station(length-5,19)].map((p,i)=>({...p,rx:[7.3,9.5,8.2][i],rz:[5.5,5.5,4.4][i],depth:[.95,1.04,.90][i]}));
const sand=hazards.map((p,i)=>ellipse(p.x,p.z,p.rx,p.rz,p.angle+[.30,-.32,.4][i],.16));
const bounds={minX:-23,maxX:525,minZ:-53,maxZ:50};
const pins=[['centre','Centre',0,0],['front','Front left',-8,-3],['rear-right','Rear right',8,3]].map(([id,name,u,v])=>({id,name,x:round(center.x+u*Math.cos(greenAngle)-v*Math.sin(greenAngle)),z:round(center.z+u*Math.sin(greenAngle)+v*Math.cos(greenAngle))}));
const source={...spec,localNumber:5,geometryRevision:'tiplinks-long-climb-g1',packageVersion:'1.0.0',layoutRevision:'standard-v1',northHeadingRadians:-Math.PI/2-yaw,bounds,
 surfaces:{tee:[ellipse(0,0,6.4,4.8,firstAngle,.03)],fairway:[fairway],surround:[surround],green:[green],sand,water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,
 pinZone:ellipse(center.x,center.z,13,8,greenAngle),aimPoints:[point(firstLanding.x,firstLanding.z),point(secondLanding.x,secondLanding.z),point(center.x,center.z)],
 palette:{...firstSources[0].palette},flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:Math.round(length/.9144)}],pins,
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 5 preview geometry',descriptor:'TIPLinks Hole 5 · The Long Climb · V0.1'}};
export const sources=[source];
export const rawHeight=(x,z)=>{const p=firstLocal(toWorld(x,z));return firstRawHeight(p.x,p.z)+first.transform.translation.y-datum};
const teeY=rawHeight(0,0),greenY=rawHeight(center.x,center.z),clear=surfaceEdges(source.surfaces);
const pads=[
 {p:station(0),rx:21,rz:14,inner:.4,dy:.007,dz:.004},
 {p:firstLanding,rx:58,rz:31,inner:.34,dy:.038,dz:-.010},
 {p:secondLanding,rx:49,rz:32,inner:.32,dy:.073,dz:.008},
].map(o=>({...o,y:rawHeight(o.p.x,o.p.z)}));
const feature=(d,v,rx,rz,h,turn=0)=>{const p=station(d,v);return {...p,rx,rz,h,angle:p.angle+turn}};
const fairwayRelief=[
 feature(301,2,39,24,-.55,0),feature(321,2,37,24,-.65,0),feature(379,1,25,20,-.62,0),
 feature(67,-12,26,19,.70,-.25),feature(100,9,32,19,-.48,.2),
 feature(135,-15,34,18,.92,-.30),feature(173,11,31,20,-.60,.18),
 feature(206,-11,33,17,.89,-.25),feature(239,9,32,19,-.66,.30),
 feature(266,-13,33,19,1.12,-.38),feature(299,12,35,22,.48,.20),
 feature(331,-14,30,20,.70,-.25),feature(355,11,28,18,-.42,.15),
 feature(386,-12,28,18,.85,-.18),feature(415,8,30,18,-.68,.22),
 feature(440,-10,24,14,.55,-.35)
];
const dunes=[
 feature(24,-23,21,13,2.6),feature(50,29,28,12,3.0),feature(87,-32,30,14,3.6),
 feature(125,34,31,13,2.9),feature(163,-35,35,12,4.1),feature(199,36,36,13,3.2),
 feature(231,-32,30,12,3.5),feature(261,34,34,12,4.2),feature(298,-35,31,13,4.5),
 feature(331,33,27,13,3.2),feature(362,-33,31,14,3.8),feature(396,31,29,12,4.0),
 feature(432,-30,28,13,4.5),feature(456,30,25,12,3.9),feature(482,-26,22,12,4.4),
 feature(length,29,20,12,3.3)
];
function lobe(f,x,z){const [u,v]=axes(x,z,f),r=(u/f.rx)**2+(v/f.rz)**2;return r<1?f.h*(1-r)**2:0}
export function authorHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;
 for(const {p,rx,rz,inner,y,dy,dz} of pads){const [u,v]=axes(x,z,p),r=Math.hypot(u/rx,v/rz);if(r<1)h+=(y+dy*u+dz*v-h)*(1-smooth((r-inner)/(1-inner)))}
 // Preserve a clear centre-right driving line, with broad rolls/swales
 // away from the tee. The crest still separates the valley and plateau.
 for(const f of fairwayRelief)h+=lobe(f,x,z);
 const [u,v]=axes(x,z,{...center,angle:greenAngle}),r=Math.hypot(u/43,v/35);
 if(r<1){
  // Saddle: along-axis shallow concavity transversely with gently rolling depth.
  // The cups lie away from the sharper shoulder and recovery gradients.
  const target=greenY+.008*u+.004*v+.00115*v*v-.00055*u*u+.055*Math.tanh((u+.35*v)/7)-.45*smooth((-u-17)/15)-.40*smooth((v-15)/11);
  h+=(target-h)*(1-smooth((r-.57)/.43));
 }
 let relief=0;for(const d of dunes){const [a,b]=axes(x,z,d);if(Math.abs(a)<d.rx*3&&Math.abs(b)<d.rz*3)relief+=d.h*Math.exp(-((a/d.rx)**2+(b/d.rz)**2))}
 if(relief>.0001)h+=.90*relief*smooth(clear(x,z,15)/15);
 for(const [i,ring] of sand.entries()){const f=hazards[i];if(Math.hypot(x-f.x,z-f.z)<f.rx+4&&contains([x,z],ring))h-=f.depth*smooth(edgeDistance([x,z],ring)/3.7)}
 const fade=smooth(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/18);
 return raw+(h-raw)*fade;
}
export function geometryFor(src){
 if(src.holeId!==spec.holeId||src.geometryRevision!==source.geometryRevision)throw Error('Unknown TIPLinks Long Climb revision');
 const b=src.bounds,nx=b.maxX-b.minX+1,nz=b.maxZ-b.minZ+1,cm=[];
 for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++)cm.push(Math.round(authorHeight(x,z)*100));
 const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=src;
 return validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds:b,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor});
}
