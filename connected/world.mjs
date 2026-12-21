// V0.3 neutral proof. Placement registry is Platform preview-only, not a
// Course Data Contract extension or a declaration of connected capability.
import {sampleHeight} from '../terrain/model.mjs';
import {FORMAT,groundAt,validateGeometry,validateTopology,transformPoint} from '../construction/geometry.mjs';
import {courseAdapter} from '../construction/provider.mjs';
export const specs=Object.freeze([
 {slug:'world-test-a',name:'World Test A',par:3,courseId:'8b4b2b40-72a0-4b42-a632-200000000001',holeId:'8b4b2b40-72a0-4b42-a632-200000000011',length:140,x:1030,z:1100,yawRadians:0},
 {slug:'world-test-b',name:'World Test B',par:4,courseId:'8b4b2b40-72a0-4b42-a632-200000000002',holeId:'8b4b2b40-72a0-4b42-a632-200000000012',length:310,x:1510,z:1220,yawRadians:Math.PI}
].map(s=>Object.freeze({...s,transform:Object.freeze({yawRadians:s.yawRadians,translation:Object.freeze({x:s.x,z:s.z,y:Math.round(sampleHeight(s.x,s.z))})})})));
const round=(x)=>Math.round(x*100)/100,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const ellipse=(x,z,rx,rz)=>Array.from({length:32},(_,i)=>{const a=i*2*Math.PI/32;return [round(x+rx*Math.cos(a)),round(z+rz*Math.sin(a))]});
const bounds=s=>({minX:-35,maxX:s.length+38,minZ:-45,maxZ:45});
const to=(s,p)=>transformPoint(p,s.transform),from=(s,p)=>transformPoint(p,s.transform,true);
const nodes=specs.map(s=>({holeId:s.holeId,bounds:bounds(s),transform:s.transform}));
validateTopology(nodes,[[nodes[0].holeId,nodes[1].holeId]]);
const features=specs.flatMap(s=>[0,s.length].map((lx,i)=>{const {x,z}=to(s,{x:lx,z:0,y:0});return {x,z,height:sampleHeight(x,z),flat:i?15:8,outer:i?31:22}}));
// One authoring field: terrain unchanged outside the two neutral blend discs.
// All integer samples are rounded in WORLD centimetres before local datum subtraction.
function nodeHeight(x,z){let h=sampleHeight(x,z);for(const f of features){const d=Math.hypot(x-f.x,z-f.z);if(d<f.outer)h=h+(f.height-h)*(1-smooth((d-f.flat)/(f.outer-f.flat)))}return round(h)}
export function worldHeight(x,z){const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=nodeHeight(i,j),b=nodeHeight(i+1,j),c=nodeHeight(i,j+1),d=nodeHeight(i+1,j+1);return u>=v?a+(b-a)*u+(d-b)*v:a+(d-c)*u+(c-a)*v}
export const sources=specs.map(s=>{
 const {slug,name,courseId,holeId,par,length}=s,l=length;
 return {slug,name,courseId,holeId,par,geometryRevision:'connected-g1',northHeadingRadians:s.yawRadians===0?-Math.PI/2:Math.PI/2,
 bounds:bounds(s),surfaces:{tee:[ellipse(0,0,6,5)],fairway:[[[10,-12],[l-18,-15],[l-18,15],[10,12]]],surround:[ellipse(l,0,17,15)],green:[ellipse(l,0,13,11)],sand:[],water:[],outOfBounds:[]},
 paths:[],trees:[],waterLevel:null,pinZone:ellipse(l,0,8,6),aimPoints:par===3?[[l,0]]:[[175,0],[l,0]],
 palette:{rough:'#65874b',tee:'#8eae69',fairway:'#8aaa60',surround:'#98b873',green:'#a6c980',sand:'#d1b17a',water:'#39798c'},flagColor:[1,1,.98],
 tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:Math.round(l/.9144)}],
 pins:[{id:'centre',name:'Centre',x:l,z:0},{id:'left',name:'Left',x:l,z:-4},{id:'right',name:'Right',x:l,z:4}]};
});
export function geometryFor(src){
 const s=specs.find(s=>s.holeId===src.holeId);if(!s)throw Error('Unknown neutral world fixture');
 const b=src.bounds,nx=b.maxX-b.minX+1,nz=b.maxZ-b.minZ+1,cm=[];
 for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++){
  const p=to(s,{x,z,y:0});cm.push(Math.round((worldHeight(p.x,p.z)-s.transform.translation.y)*100))
 }
 const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=src;
 return validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds:b,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor});
}
// Existing engine already supports visual view layers. This returns ONLY a
// render view, never a physics course; local session / conditions stay pinned.
export function connectedView(active,catalog){
 const owner=specs.find(s=>s.holeId===active.slot.holeId);if(!owner)throw Error('Not a neutral connected fixture');
 function localPoint(x,z){return from(owner,{x,y:0,z})}
 const layers=specs.map(s=>{
  const g=catalog.overview(s.slug);if(!g||g.holeId!==s.holeId)throw Error('Missing validated neighbor');
  const local=localPoint(s.x,s.z),yaw=s.yawRadians-owner.yawRadians;
  const c=s.holeId===owner.holeId?active.course:courseAdapter(g,{teeId:'standard',pinId:'centre',teePosition:{x:0,z:0},pinPosition:{x:s.length,z:0}});
  return {course:c,foreground:s===owner,transform:{a:Math.round(Math.cos(yaw)),b:Math.round(Math.sin(yaw)),x:Math.round(local.x),z:Math.round(local.z)}};
 });
 // Fixed shared window includes both entire footprints plus actual dune
 // shoulders. On both views it covers the same world metres.
 const corner1=localPoint(700,700),corner2=localPoint(1850,1500);
 const viewBounds={minX:Math.round(Math.min(corner1.x,corner2.x)),maxX:Math.round(Math.max(corner1.x,corner2.x)),minZ:Math.round(Math.min(corner1.z,corner2.z)),maxZ:Math.round(Math.max(corner1.z,corner2.z))};
 const neighbor=layers.find(l=>!l.foreground),b=neighbor.course.bounds,t=neighbor.transform;
 const d={minX:Math.min(t.a*b.minX+t.x,t.a*b.maxX+t.x),maxX:Math.max(t.a*b.minX+t.x,t.a*b.maxX+t.x),minZ:Math.min(t.a*b.minZ+t.z,t.a*b.maxZ+t.z),maxZ:Math.max(t.a*b.minZ+t.z,t.a*b.maxZ+t.z)};
 const ground=(x,z)=>{const w=to(owner,{x,y:0,z});return worldHeight(w.x,w.z)-owner.transform.translation.y};
 return {bounds:viewBounds,detailBounds:d,layers,ground,world:(x,z)=>to(owner,{x,y:0,z}),scenery:{trees:[]},flags:[],waterLayers:[]};
}
