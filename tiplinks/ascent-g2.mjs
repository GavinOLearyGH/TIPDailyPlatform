// Hole 2 V0.2 — approved local routing amendment / inland ascent, no engine or contract fork.
import {FORMAT,groundAt,validateGeometry,transformPoint,contains,edgeDistance} from '../construction/geometry.mjs';
import {spec as first,fromWorld as firstLocal,rawHeight as firstRawHeight,sources as firstSources} from './opening-g2.mjs';
import {surfaceEdges} from './landscape.mjs';
const round=n=>Math.round(n*100)/100,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
const yaw=-98*Math.PI/180,datum=28;
export const route=Object.freeze([[1600,605],[1645,460],[1659,390],[1652,330],[1630,260],[1600,182]].map(Object.freeze));
export const spec=Object.freeze({slug:'tiplinks-hole-2',name:'TIPLinks — Hole 2',par:5,courseId:'8b4b2b40-72a0-4b42-a632-300000000002',holeId:'8b4b2b40-72a0-4b42-a632-300000000012',transform:Object.freeze({yawRadians:yaw,translation:Object.freeze({x:1600,y:datum,z:605})})});
export const toWorld=(x,z,y=0)=>transformPoint({x,y,z},spec.transform);
export const fromWorld=p=>transformPoint(p,spec.transform,true);
const line=route.map(([x,z])=>fromWorld({x,z,y:datum}));
const segments=line.slice(1).map((p,i)=>{const a=line[i],x=p.x-a.x,z=p.z-a.z,len=Math.hypot(x,z);return {a,p,len,dx:x/len,dz:z/len}});
export const length=segments.reduce((n,s)=>n+s.len,0);
export function station(s,offset=0){
 s=clamp(s,0,length);let part=segments[0];for(const seg of segments){part=seg;if(s<=seg.len)break;s-=seg.len}
 return {x:part.a.x+part.dx*s-part.dz*offset,z:part.a.z+part.dz*s+part.dx*offset,angle:Math.atan2(part.dz,part.dx)};
}
const center=line.at(-1),firstAngle=station(0).angle,finalAngle=station(length).angle;
export const firstLanding=station(190*.9144),secondLanding=station(300*.9144);
export const rawHeight=(x,z)=>{const p=firstLocal(toWorld(x,z));return firstRawHeight(p.x,p.z)+first.transform.translation.y-datum};
const point=(x,z)=>[round(x),round(z)];
function ellipse(x,z,rx,rz,angle=0,irregular=0){
 const c=Math.cos(angle),s=Math.sin(angle);return Array.from({length:40},(_,i)=>{const a=i*2*Math.PI/40,r=1+irregular*(.7*Math.sin(3*a+.7)+.3*Math.cos(5*a)),u=rx*r*Math.cos(a),v=rz*r*Math.sin(a);return point(x+u*c-v*s,z+u*s+v*c)});
}
function curvedRing(vertices){return vertices.flatMap((b,i)=>{const a=vertices[(i+vertices.length-1)%vertices.length],c=vertices[(i+1)%vertices.length],d=vertices[(i+2)%vertices.length];return [0,1/3,2/3].map(t=>b.map((v,j)=>round(.5*((2*v)+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(-a[j]+3*v-3*c[j]+d[j])*t*t*t))))})}
// Natural curving corridor. At the elbow use the average direction across a
// 28m chord, avoiding a geometrically sharp kink or lapped inside fairway.
function cross(s,offset){const p=station(s),a=station(s-14),b=station(s+14),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);return point(p.x-dz/n*offset,p.z+dx/n*offset)}
const stations=[[25,7,7],[40,12,14],[66,16,19],[98,20,20],[132,22,23],[158,23,24],[174,24,24],[193,24,25],[219,21,24],[240,18,23],[261,19,24],[281,20,22],[293,20,22],[307,20,22],[324,19,21],[348,18,20],[375,17,18],[401,14,17],[421,10,13]];
const fairway=curvedRing([...stations.map(([s,l])=>cross(s,-l)),...stations.slice().reverse().map(([s,l,r])=>cross(s,r))]);
export const hazard=station(248,-23);
const sand=ellipse(hazard.x,hazard.z,12,7,hazard.angle+.20,.16);

const green=ellipse(center.x,center.z,17.5,13.5,finalAngle,.07);
const apron=station(length-6),surround=ellipse(apron.x,apron.z,29,20,finalAngle,.11);
const bounds={minX:-25,maxX:470,minZ:-8,maxZ:145};
const pins=[['centre','Centre',0,0],['front','Front right',-7,3],['rear-right','Rear side',6,-4]].map(([id,name,u,v])=>({id,name,x:round(center.x+u*Math.cos(finalAngle)-v*Math.sin(finalAngle)),z:round(center.z+u*Math.sin(finalAngle)+v*Math.cos(finalAngle))}));
const source={...spec,localNumber:2,geometryRevision:'tiplinks-ascent-g2',packageVersion:'1.1.0',layoutRevision:'standard-v2',northHeadingRadians:-Math.PI/2-yaw,bounds,
 surfaces:{tee:[ellipse(0,0,7,4.8,firstAngle,.02)],fairway:[fairway],surround:[surround],green:[green],sand:[sand],water:[],outOfBounds:[]},
 paths:[],trees:[],waterLevel:null,pinZone:ellipse(center.x,center.z,11,7.2,finalAngle),
 aimPoints:[point(firstLanding.x,firstLanding.z),point(secondLanding.x,secondLanding.z),point(center.x,center.z)],
 palette:{...firstSources[0].palette},flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:Math.round(length/.9144)}],pins,
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 2 preview geometry',descriptor:'TIPLinks Hole 2 · The ascent · V0.2'}};
export const sources=[source];
const clear=surfaceEdges(source.surfaces);
const pads=[
 {p:station(0),rx:28,rz:13,inner:.26,dx:.051,dz:.005},
 {p:firstLanding,rx:54,rz:34,inner:.48,dx:.090,dz:.009},
 {p:station(320*.9144),rx:43,rz:33,inner:.44,dx:.012,dz:.012}
].map(o=>({...o,y:rawHeight(o.p.x,o.p.z)}));
const greenY=rawHeight(center.x,center.z);
// Small cuts only along the playing corridor: keep the flanking ridge, but
// reveal the lay-up and, after the climb, the pin beyond the crest.
const sightlineCuts=[[212,.92,24,20],[265,.95,32,18],[370,1.20,42,18]].map(([s,depth,rx,rz])=>({p:station(s),depth,rx,rz}));
const dunes=[[48,24,26,12,1.9],[76,-27,24,11,2.4],[105,35,28,14,3.6],[148,-34,29,13,2.6],[180,39,30,14,3.8],[216,-30,22,12,1.8],[249,39,26,12,3.5],[282,-31,26,12,3.1],[314,34,22,12,3.0],[352,-31,22,10,2.5],[393,28,25,12,3.1],[420,-28,19,12,2.4]].map(([s,off,rx,rz,h])=>({...station(s,off),rx,rz,h}));
function axes(x,z,p){const dx=x-p.x,dz=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [dx*c+dz*s,-dx*s+dz*c]}
export function authorHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;
 for(const {p,rx,rz,inner,y,dx,dz} of pads){const [u,v]=axes(x,z,p),r=Math.hypot(u/rx,v/rz);if(r<1)h+=(y+u*dx+v*dz-h)*(1-smooth((r-inner)/(1-inner)))}
 // Ease only the low fairway crest on the visible lay-up line; leave the inside ridge intact.
 for(const {p,depth,rx,rz} of sightlineCuts){const [u,v]=axes(x,z,p);h-=depth*Math.exp(-((u/rx)**2+(v/rz)**2))}
 const [u,v]=axes(x,z,{...center,angle:finalAngle}),r=Math.hypot(u/48,v/43);
 if(r<1){const target=greenY+.009*u-.007*v+.065*Math.sin(u/7)+.05*Math.sin(v/6)-.7*smooth((-u-14)/17)+.36*smooth((u-10)/10);h+=(target-h)*(1-smooth((r-.44)/.56))}
 let relief=0;for(const d of dunes){const [u,v]=axes(x,z,d);if(Math.abs(u)<d.rx*3&&Math.abs(v)<d.rz*3)relief+=d.h*Math.exp(-((u/d.rx)**2+(v/d.rz)**2))}
 if(relief>.0001)h+=relief*smooth(clear(x,z,15)/15);
 if(Math.hypot(x-hazard.x,z-hazard.z)<18&&contains([x,z],sand))h-=.83*smooth(edgeDistance([x,z],sand)/3.4);
 // Boundaries share the unmodified estate. H1's approved package is never touched.
 const fade=smooth(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
 return raw+(h-raw)*fade;
}
export function geometryFor(src){
 if(src.holeId!==spec.holeId)throw Error('Unknown TIPLinks ascent hole');
 const b=src.bounds,nx=b.maxX-b.minX+1,nz=b.maxZ-b.minZ+1,cm=[];
 for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++)cm.push(Math.round(authorHeight(x,z)*100));
 const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=src;
 return validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds:b,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor});
}
