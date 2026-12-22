// TIPLinks Hole 6 V0.1. Original headland short hole, pinned estate and physics.
import {FORMAT,validateGeometry,transformPoint,contains,edgeDistance} from '../construction/geometry.mjs';
import {sampleHeight} from '../terrain/model.mjs';
import {sources as firstSources} from './opening-g2.mjs';
import {surfaceEdges} from './landscape.mjs';
const round=n=>Math.round(n*100)/100,clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
export const route=Object.freeze([[345,110],[315,220]].map(Object.freeze));
const yaw=Math.atan2(110,-30),datum=30;
export const spec=Object.freeze({slug:'tiplinks-hole-6',name:'TIPLinks — Hole 6',par:3,courseId:'8b4b2b40-72a0-4b42-a632-300000000006',holeId:'8b4b2b40-72a0-4b42-a632-300000000016',transform:Object.freeze({yawRadians:yaw,translation:Object.freeze({x:345,y:datum,z:110})})});
export const toWorld=(x,z,y=0)=>transformPoint({x,y,z},spec.transform),fromWorld=p=>transformPoint(p,spec.transform,true);
export const length=Math.hypot(30,110),station=(d,side=0)=>({x:d,z:side});
const L=length,greenAngle=.33;
function ellipse(x,z,rx,rz,angle=0,irregular=0){const c=Math.cos(angle),s=Math.sin(angle);return Array.from({length:48},(_,i)=>{const a=i*Math.PI/24,r=1+irregular*(.65*Math.sin(a*3+.6)+.35*Math.cos(a*5)),u=rx*r*Math.cos(a),v=rz*r*Math.sin(a);return [round(x+c*u-s*v),round(z+s*u+c*v)]})}
const green=ellipse(L,0,13.8,12.2,greenAngle,.085);
const surround=ellipse(L-7,-2,25,19,greenAngle,.10);
const fairway=ellipse(L-40,-3,43,13,.12,.12);
export const hazards=[{x:L-2,z:17.3,rx:6.2,rz:4.6,angle:.4,depth:1.04},{x:L+19.7,z:3.4,rx:4.9,rz:6.0,angle:-.3,depth:.88}];
const sand=hazards.map(h=>ellipse(h.x,h.z,h.rx,h.rz,h.angle,.14));
const bounds={minX:-22,maxX:159,minZ:-42,maxZ:44};
const pins=[['centre','Centre',0,0],['front','Front left',-6.5,-3.5],['rear-right','Rear right',6.2,3.3]].map(([id,name,u,v])=>({id,name,x:round(L+u*Math.cos(greenAngle)-v*Math.sin(greenAngle)),z:round(u*Math.sin(greenAngle)+v*Math.cos(greenAngle))}));
const source={...spec,localNumber:6,geometryRevision:'tiplinks-atlantic-window-g1',packageVersion:'1.0.0',layoutRevision:'standard-v1',northHeadingRadians:3*Math.PI/2-yaw,bounds,
surfaces:{tee:[ellipse(0,0,5,4.4,0,.035)],fairway:[fairway],surround:[surround],green:[green],sand,water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,
pinZone:ellipse(L,0,10,8.25,greenAngle,.02),aimPoints:[[round(L),0]],palette:{...firstSources[0].palette},flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:Math.round(L/.9144)}],pins,
presentation:{rightsRef:'tiplinks-original',attribution:'The Irish Par — original TIPLinks Hole 6 preview geometry',descriptor:'TIPLinks Hole 6 · The Atlantic Window · V0.1'}};
export const sources=[source];
export function rawHeight(x,z){const p=toWorld(x,z);return sampleHeight(p.x,p.z)-datum}
const teeY=rawHeight(0,0),greenY=rawHeight(L,0),clear=surfaceEdges(source.surfaces);
const relief=[[23,-22,19,11,2.7],[52,-25,25,12,3.8],[82,-27,22,12,3.0],[113,-29,22,13,2.55],[139,-24,19,12,2.1],[30,24,20,11,1.55],[64,27,21,12,1.9],[92,28,19,11,1.6],[132,31,21,12,1.8]];
const c=Math.cos(greenAngle),s=Math.sin(greenAngle);
export function authorHeight(x,z){
 const raw=rawHeight(x,z);let h=raw;const t=Math.hypot(x/17,z/13);
 if(t<1)h+=(teeY+.009*x-.004*z-h)*(1-smooth((t-.4)/.6));
 // Open view through the true headland swell, without levelling its sides.
 h-=.52*Math.exp(-(((x-57)/36)**2+(z/14)**2))*smooth((x-11)/15)*smooth((L-21-x)/15);
 h+=.3*Math.exp(-(((x-77)/23)**2+((z+8)/10)**2))*smooth((L-22-x)/14);
 const u=(x-L)*c+z*s,v=-(x-L)*s+z*c,r=Math.hypot(u/38,v/31);
 if(r<1){
  // Asymmetric, low internal ridge, receptive front-left and modest shelves.
  const g=greenY+.007*u+.004*v+.072*Math.tanh((u-.65*v)/5.5)+.00080*v*v-.00035*u*u-.48*smooth((-u-12)/12)-.38*smooth((v-11)/11);
  h+=(g-h)*(1-smooth((r-.56)/.44));
 }
 let d=0;for(const [a,b,rx,rz,rise] of relief)d+=rise*Math.exp(-(((x-a)/rx)**2+((z-b)/rz)**2));
 h+=.84*d*smooth(clear(x,z,14)/14);
 for(const [i,ring] of sand.entries())if(contains([x,z],ring))h-=hazards[i].depth*smooth(edgeDistance([x,z],ring)/3.4);
 const fade=smooth(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/13);
 return raw+(h-raw)*fade;
}
export function geometryFor(src){
 if(src.holeId!==spec.holeId||src.geometryRevision!==source.geometryRevision)throw Error('Unknown TIPLinks Atlantic Window revision');
 const b=src.bounds,nx=b.maxX-b.minX+1,nz=b.maxZ-b.minZ+1,cm=[];
 for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++)cm.push(Math.round(authorHeight(x,z)*100));
 const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=src;
 return validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds:b,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor});
}
