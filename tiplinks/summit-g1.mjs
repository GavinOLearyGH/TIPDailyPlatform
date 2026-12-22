// Hole 3 V0.1 — The Summit. Original site-based, independent practice geometry.
import {FORMAT,validateGeometry,transformPoint,contains,edgeDistance} from '../construction/geometry.mjs';
import {spec as first,fromWorld as firstLocal,rawHeight as firstRawHeight,sources as firstSources} from './opening-g2.mjs';
import {surfaceEdges} from './landscape.mjs';
const round=n=>Math.round(n*100)/100,clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
// Local +x is perpendicular to the adjacent H2 footprint. This leaves the
// approved tee in place, with a compact tee pad and disjoint physics fields.
const yaw=172*Math.PI/180,datum=50;
export const route=Object.freeze([[1535,235],[1395,295]].map(Object.freeze));
export const spec=Object.freeze({slug:'tiplinks-hole-3',name:'TIPLinks — Hole 3',par:3,courseId:'8b4b2b40-72a0-4b42-a632-300000000003',holeId:'8b4b2b40-72a0-4b42-a632-300000000013',transform:Object.freeze({yawRadians:yaw,translation:Object.freeze({x:1535,y:datum,z:235})})});
export const toWorld=(x,z,y=0)=>transformPoint({x,y,z},spec.transform);
export const fromWorld=p=>transformPoint(p,spec.transform,true);
const center=fromWorld({x:1395,z:295,y:datum});
export const length=Math.hypot(center.x,center.z);
const angle=Math.atan2(center.z,center.x),c=Math.cos(angle),s=Math.sin(angle);
export const station=(d,side=0)=>({x:c*d-s*side,z:s*d+c*side});
const axes=(x,z)=>[x*c+z*s,-x*s+z*c];
const point=(d,side)=>{const p=station(d,side);return [round(p.x),round(p.z)]};
function ellipse(d,side,rx,rz,turn=0,irregular=0){return Array.from({length:40},(_,i)=>{const a=i*2*Math.PI/40,r=1+irregular*(.7*Math.sin(3*a+.7)+.3*Math.cos(5*a)),u=rx*r*Math.cos(a),v=rz*r*Math.sin(a);return point(d+u*Math.cos(turn)-v*Math.sin(turn),side+u*Math.sin(turn)+v*Math.cos(turn))})}
const bounds={minX:-4,maxX:195,minZ:-88,maxZ:44};
const green=ellipse(length,0,15.5,14.5,-.27,.065),surround=ellipse(length-6,-2,27,22,-.12,.08);
const sand=ellipse(length-4,20.5,7.5,4.3,.34,.15);
const fairway=ellipse(length-37,-2,42,13,.03,.10);
export const hazard=station(length-4,20.5);
const pins=[['centre','Centre',0,0],['front','Front',-7,-2],['rear-right','Rear right',6,5]].map(([id,name,u,v])=>{const [x,z]=point(length+u,v);return {id,name,x,z}});
const source={...spec,localNumber:3,geometryRevision:'tiplinks-summit-g1',packageVersion:'1.0.0',layoutRevision:'standard-v1',northHeadingRadians:3*Math.PI/2-yaw,bounds,
 surfaces:{tee:[ellipse(0,0,2.85,4.3,0,.02)],fairway:[fairway],surround:[surround],green:[green],sand:[sand],water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,
 pinZone:ellipse(length,0,11,10,-.27),aimPoints:[point(length,0)],palette:{...firstSources[0].palette},flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:Math.round(length/.9144)}],pins,
 presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 3 preview geometry',descriptor:'TIPLinks Hole 3 · The summit · V0.1'}};
export const sources=[source];
export const rawHeight=(x,z)=>{const p=firstLocal(toWorld(x,z));return firstRawHeight(p.x,p.z)+first.transform.translation.y-datum};
const teeY=rawHeight(0,0),greenY=rawHeight(center.x,center.z),clear=surfaceEdges(source.surfaces);
const dunes=[[16,-19,14,9,2.6],[38,23,20,11,3.2],[62,-24,24,13,3.1],[87,31,23,12,3.9],[108,-28,17,11,2.8],[130,32,18,11,3.5],[163,-29,15,11,2.4],[178,15,18,12,2.7]];
export function authorHeight(x,z){
 const raw=rawHeight(x,z),[d,v]=axes(x,z),u=d-length;let h=raw;
 const teeR=Math.hypot(d/16,v/11);if(teeR<1)h+=(teeY+.008*d+.004*v-h)*(1-smooth((teeR-.40)/.60));
 // Lower only the central low crest, leaving its flanking dune shoulders.
 h-=.90*Math.exp(-(((d-66)/48)**2+(v/15)**2))*smooth((d-12)/20)*smooth((length-24-d)/18);
 // A shallow running entrance and receptive front shoulder. Preserve the
 // plateau and its natural descent, with restrained internal green contours.
 const r=Math.hypot(u/43,v/35);if(r<1){const target=greenY+.010*u+.006*v+.07*Math.sin(u/6)-.045*Math.sin(v/5)-.50*smooth((-u-14)/18)+.18*smooth((v-8)/10);h+=(target-h)*(1-smooth((r-.47)/.53))}
 let relief=0;for(const [a,b,rx,rz,rise] of dunes)relief+=rise*Math.exp(-(((d-a)/rx)**2+((v-b)/rz)**2));h+=relief*smooth(clear(x,z,12)/12)*smooth((x-bounds.minX)/12);
 if(contains([x,z],sand))h-=1.05*smooth(edgeDistance([x,z],sand)/3.2);
 // Narrow tee-side transition fits inside the approved gap. All other seams
 // use the normal 12m fade; no sculpting on either approved neighbor.
 const fade=smooth((x-bounds.minX)/1.1)*smooth(Math.min(bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
 return raw+(h-raw)*fade;
}
export function geometryFor(src){
 if(src.holeId!==spec.holeId)throw Error('Unknown TIPLinks summit hole');
 const b=src.bounds,nx=b.maxX-b.minX+1,nz=b.maxZ-b.minZ+1,cm=[];
 for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++)cm.push(Math.round(authorHeight(x,z)*100));
 const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=src;
 return validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds:b,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor});
}
