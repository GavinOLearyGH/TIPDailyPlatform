// Hole 4 V0.1 — The Descent. Original terrain, immutable engine and contract.
import {FORMAT,validateGeometry,transformPoint,contains,edgeDistance} from '../construction/geometry.mjs';
import {spec as first,fromWorld as firstLocal,rawHeight as firstRawHeight,sources as firstSources} from './opening-g2.mjs';
import {surfaceEdges} from './landscape.mjs';
const round=n=>Math.round(n*100)/100,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
const yaw=172*Math.PI/180,datum=25;
export const route=Object.freeze([[1340,320],[1160,350],[970,385]].map(Object.freeze));
export const spec=Object.freeze({slug:'tiplinks-hole-4',name:'TIPLinks — Hole 4',par:4,courseId:'8b4b2b40-72a0-4b42-a632-300000000004',holeId:'8b4b2b40-72a0-4b42-a632-300000000014',transform:Object.freeze({yawRadians:yaw,translation:Object.freeze({x:1340,y:datum,z:320})})});
export const toWorld=(x,z,y=0)=>transformPoint({x,y,z},spec.transform);
export const fromWorld=p=>transformPoint(p,spec.transform,true);
const line=route.map(([x,z])=>fromWorld({x,z,y:datum}));
const segments=line.slice(1).map((p,i)=>{const a=line[i],x=p.x-a.x,z=p.z-a.z,len=Math.hypot(x,z);return {a,p,len,dx:x/len,dz:z/len}});
export const length=segments.reduce((n,s)=>n+s.len,0);
export function station(d,side=0){d=clamp(d,0,length);let seg=segments[0];for(const q of segments){seg=q;if(d<=q.len)break;d-=q.len}return {x:seg.a.x+seg.dx*d-seg.dz*side,z:seg.a.z+seg.dz*d+seg.dx*side,angle:Math.atan2(seg.dz,seg.dx)}}
const center=line.at(-1),firstAngle=station(0).angle,finalAngle=station(length).angle;
const point=(x,z)=>[round(x),round(z)];
const axes=(x,z,p)=>{const u=x-p.x,v=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [u*c+v*s,-u*s+v*c]};
function ellipse(x,z,rx,rz,angle=0,irregular=0){const c=Math.cos(angle),s=Math.sin(angle);return Array.from({length:40},(_,i)=>{const a=i*2*Math.PI/40,r=1+irregular*(.7*Math.sin(3*a+.7)+.3*Math.cos(5*a)),u=rx*r*Math.cos(a),v=rz*r*Math.sin(a);return point(x+u*c-v*s,z+u*s+v*c)})}
function curvedRing(vertices){return vertices.flatMap((b,i)=>{const a=vertices[(i+vertices.length-1)%vertices.length],c=vertices[(i+1)%vertices.length],d=vertices[(i+2)%vertices.length];return [0,1/3,2/3].map(t=>b.map((v,j)=>round(.5*((2*v)+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(-a[j]+3*v-3*c[j]+d[j])*t*t*t))))})}
function cross(d,off){const p=station(d),a=station(d-14),b=station(d+14),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);return point(p.x-dz/n*off,p.z+dx/n*off)}
// Natural slight sweep, generous right-hand shelf and longer rollout zone.
const stations=[[24,8,8],[43,13,15],[69,18,19],[95,21,21],[128,21,24],[151,22,25],[170,22,27],[188,23,27],[205,22,26],[225,21,25],[246,21,23],[270,19,22],[298,17,21],[320,16,20],[344,14,17],[362,11,12]];
const fairway=curvedRing([...stations.map(([d,l])=>cross(d,-l)),...stations.slice().reverse().map(([d,l,r])=>cross(d,r))]);
const greenAngle=finalAngle-.24;
const green=ellipse(center.x,center.z,16.5,14,greenAngle,.075),apron=station(length-7,3),surround=ellipse(apron.x,apron.z,27,23,greenAngle,.10);
export const hazard=station(length-4,-20.7),firstLanding=station(195*.9144,9);
const sand=ellipse(hazard.x,hazard.z,8.5,4.8,finalAngle+.30,.14);
const bounds={minX:-8,maxX:410,minZ:-65,maxZ:60};
const pins=[['centre','Centre',0,0],['front','Front right',-7,3],['rear-right','Rear corner',6,-4]].map(([id,name,u,v])=>({id,name,x:round(center.x+u*Math.cos(greenAngle)-v*Math.sin(greenAngle)),z:round(center.z+u*Math.sin(greenAngle)+v*Math.cos(greenAngle))}));
const source={...spec,localNumber:4,geometryRevision:'tiplinks-descent-g1',packageVersion:'1.0.0',layoutRevision:'standard-v1',northHeadingRadians:3*Math.PI/2-yaw,bounds,
 surfaces:{tee:[ellipse(0,0,5.7,4.5,firstAngle,.02)],fairway:[fairway],surround:[surround],green:[green],sand:[sand],water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,
 pinZone:ellipse(center.x,center.z,11,9.4,greenAngle),aimPoints:[point(firstLanding.x,firstLanding.z),point(center.x,center.z)],palette:{...firstSources[0].palette},flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:Math.round(length/.9144)}],pins,
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 4 preview geometry',descriptor:'TIPLinks Hole 4 · The descent · V0.1'}};
export const sources=[source];
export const rawHeight=(x,z)=>{const p=firstLocal(toWorld(x,z));return firstRawHeight(p.x,p.z)+first.transform.translation.y-datum};
const teeY=rawHeight(0,0),greenY=rawHeight(center.x,center.z),clear=surfaceEdges(source.surfaces);
const pad=station(0),shelf=station(190*.9144,11),shelfY=rawHeight(shelf.x,shelf.z);
const cuts=[[37,.62,37,17],[81,.72,49,22],[120,.42,40,21]].map(([d,depth,rx,rz])=>({p:station(d,6),depth,rx,rz}));
const dunes=[[18,-24,19,11,3.1],[38,26,26,13,2.5],[72,-31,31,13,3.7],[98,32,30,14,2.9],[128,-33,30,13,3.6],[162,-35,29,13,3.3],[186,38,32,12,2.5],[217,-33,30,13,3.4],[244,34,26,13,2.7],[269,-31,26,12,3.1],[298,30,23,12,2.2],[326,-29,23,11,2.4],[352,29,20,11,2.6],[390,-24,17,11,2.1]].map(([d,v,rx,rz,h])=>({...station(d,v),rx,rz,h}));
export function authorHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;
 const [a,b]=axes(x,z,pad),tr=Math.hypot(a/19,b/12);if(tr<1)h+=(teeY-.012*a+.004*b-h)*(1-smooth((tr-.40)/.60));
 for(const {p,depth,rx,rz} of cuts){const [u,v]=axes(x,z,p);h-=depth*Math.exp(-((u/rx)**2+(v/rz)**2))*smooth((a-5)/12)}
 // Preserve a rolling downhill grade, easing only the northern shelf. The
 // left side continues to follow the estate rather than a flat landing mat.
 const [su,sv]=axes(x,z,shelf),sr=Math.hypot(su/75,sv/31);if(sr<1){const target=shelfY-.091*su-.006*sv+.16*Math.sin(su/15);h+=(target-h)*(1-smooth((sr-.35)/.65))*.88}
 const leftCrest=station(183,-9),[lu,lv]=axes(x,z,leftCrest);h-=.53*Math.exp(-((lu/23)**2+(lv/14)**2));
 const [u,v]=axes(x,z,{...center,angle:greenAngle}),r=Math.hypot(u/45,v/36);
 if(r<1){const target=greenY+.012*u+.009*v+.048*Math.sin(u/7)-.035*Math.sin(v/6)+.24*smooth((u-9)/12)+.38*smooth((-u-15)/19);h+=(target-h)*(1-smooth((r-.48)/.52))}
 let relief=0;for(const d of dunes){const [s,t]=axes(x,z,d);relief+=d.h*Math.exp(-((s/d.rx)**2+(t/d.rz)**2))}
 h+=relief*smooth(clear(x,z,15)/15)*smooth((x-bounds.minX)/12);
 if(contains([x,z],sand))h-=.90*smooth(edgeDistance([x,z],sand)/3.7);
 const fade=smooth((x-bounds.minX)/2)*smooth(Math.min(bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
 return raw+(h-raw)*fade;
}
export function geometryFor(src){
 if(src.holeId!==spec.holeId)throw Error('Unknown TIPLinks descent hole');
 const b=src.bounds,nx=b.maxX-b.minX+1,nz=b.maxZ-b.minZ+1,cm=[];
 for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++)cm.push(Math.round(authorHeight(x,z)*100));
 const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=src;
 return validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds:b,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor});
}
