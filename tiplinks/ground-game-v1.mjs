// TIPLinks Fairway Architecture & Ground Game V0.1.
// A course-authoring layer, NOT a physics rule. Original four sealed geometries
// remain reproducible; this revision sculpts the actual centimetre heightfields.
import * as one from './opening-g2.mjs';
import * as two from './ascent-g2.mjs';
import * as three from './summit-g1.mjs';
import * as four from './descent-g1.mjs';
import {clusterView as baseView,placements} from './cluster-v5-base.mjs';
import {contains,edgeDistance,validateGeometry} from '../construction/geometry.mjs';
import {paintGroundGame} from './ground-game-paint-v1.mjs';
export {placements};
const modules=[one,two,three,four];
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
const oneStation=(d,side)=>({x:d,z:side,angle:0});
const summitStation=(d,side)=>({...three.station(d,side),angle:Math.atan2(three.station(1).z,three.station(1).x)});
const stationFns=[oneStation,two.station,summitStation,four.station];
// Named elongated features: [name, station metres, offset metres, two support
// radii, clockwise turn (radians), signed height in metres]. Compact smooth
// lobes overlap organically, rather than periodic waves or a grid of mounds.
// Positive offsets refer to the local right, not a new routing.
const definitions=[
 [
 ['opening-left-shoulder',67,-14,31,18,-.25,1.15],
 ['opening-early-swale',94,7,32,19,.30,-.85],
 ['opening-diagonal-ridge',124,-16,32,16,-.30,1.12],
 ['opening-collecting-hollow',156,-15,34,18,.12,-.65],
 ['opening-right-roll',170,14,28,19,-.28,.85],
 ['opening-running-hollow',198,-7,30,20,.28,-.72],
 ['opening-approach-shoulder',225,11,24,15,-.30,.75]
 ],
 [
 ['ascent-shoulder',73,15,35,23,-.40,1.25],
 ['ascent-early-swale',102,-7,31,20,.35,-.95],
 ['ascent-diagonal-ridge',138,-17,31,15,-.26,1.30],
 ['ascent-collecting-shelf',174,-14,42,18,.10,-.74],
 ['ascent-outside-shoulder',195,17,31,20,-.30,1.3],
 ['ascent-elbow-ridge',246,10,37,23,-.48,1.2],
 ['ascent-layup-swale',280,0,34,21,.28,-.9],
 ['ascent-layup-shoulder',306,-13,30,20,-.40,1.15],
 ['ascent-approach-roll',349,11,34,19,.28,1.1],
 ['ascent-running-entrance',380,-7,34,20,.20,-.75]
 ],
 [
 ['summit-short-left-crest',three.length-66,-15,26,15,-.18,1.0],
 ['summit-front-swale',three.length-45,8,25,14,.15,-.72],
 ['summit-right-shoulder',three.length-30,15,28,15,-.45,.8],
 ['summit-left-recovery',three.length-12,-18,22,12,.18,-.72],
 ['summit-rear-shoulder',three.length+13,16,19,13,-.35,.65]
 ],
 [
 ['descent-opening-shoulder',67,-16,39,23,-.28,1.25],
 ['descent-first-swale',100,7,33,21,.42,-.95],
 ['descent-diagonal-ridge',135,-15,36,22,-.54,1.35],
 ['descent-safe-shelf',170,9,36,22,.15,.20],
 ['descent-left-roll',191,-13,34,21,-.36,1.3],
 ['descent-collecting-swale',223,-7,38,23,.12,-1.02],
 ['descent-right-shoulder',250,20,34,19,-.20,1.22],
 ['descent-long-roll',283,-11,36,19,.12,-.8],
 ['descent-approach-ridge',315,14,32,19,-.40,.95],
 ['descent-running-entrance',343,-6,29,18,.26,-.65]
 ]
];
export const features=Object.freeze(definitions.map((entries,i)=>Object.freeze(entries.map(([name,d,side,rx,rz,turn,height])=>{
 const p=stationFns[i](d,side);return Object.freeze({name,x:p.x,z:p.z,angle:p.angle+turn,rx,rz,height});
}))));
// Smooth compact support, zero slope at its perimeter. Elliptical axes can
// describe a broad ridge, dome, or trough without a discontinuous cut.
export function lobe(f,x,z){
 const dx=x-f.x,dz=z-f.z,c=Math.cos(f.angle),s=Math.sin(f.angle);
 const u=(c*dx+s*dz)/f.rx,v=(-s*dx+c*dz)/f.rz,r=u*u+v*v;
 return r>=1?0:f.height*(1-r)**2;
}
const protectedSurfaces=['tee','green','sand','water','outOfBounds'];
function protect(src,x,z){
 const b=src.bounds,p=[x,z];let w=smooth(Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)/12);
 if(!w)return 0;
 for(const kind of protectedSurfaces)for(const ring of src.surfaces[kind]){
  const fade=kind==='green'?9:kind==='tee'?12:7;
  if(contains(p,ring))return 0;
  w*=smooth(edgeDistance(p,ring)/fade);
 }
 return w;
}
export function terrainDelta(src,x,z){
 const i=modules.findIndex(m=>m.spec.holeId===src.holeId);
 if(i<0)throw Error('Unknown links terrain');
 const relief=features[i].reduce((h,f)=>h+lobe(f,x,z),0);
 return relief===0?0:relief*protect(src,x,z);
}
export const sources=modules.map((m,i)=>{
 const s=m.sources[0];return {...s,geometryRevision:['tiplinks-opening-g3','tiplinks-ascent-g3','tiplinks-summit-g2','tiplinks-descent-g2'][i],
  packageVersion:i<2?'1.2.0':'1.1.0',presentation:{...s.presentation,descriptor:'TIPLinks Hole '+(i+1)+' · Fairway Architecture & Ground Game V0.1'}};
});
export function geometryFor(src){
 const m=modules.find(m=>m.spec.holeId===src.holeId);if(!m)throw Error('Unknown links terrain');
 const base=m.geometryFor(m.sources[0]),{bounds:b,heightfield:h}=base,cm=h.cm.map((v,i)=>v+Math.round(100*terrainDelta(src,b.minX+i%h.nx,b.minZ+Math.floor(i/h.nx))));
 return validateGeometry({...base,geometryRevision:src.geometryRevision,heightfield:{...h,cm}});
}
export const clusterView=(active,catalog)=>baseView(active,catalog,{revisionSources:sources,paintCourse:paintGroundGame});
