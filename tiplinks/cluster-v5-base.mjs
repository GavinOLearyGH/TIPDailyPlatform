// The opening cluster uses the existing standalone packages and visual-only
// world placement registry. The sealed owner course remains the physics scope.
import * as one from './opening-g2.mjs';
import * as two from './ascent-g2.mjs';
import * as three from './summit-g1.mjs';
import * as four from './descent-g1.mjs';
import {groundAt,validateTopology} from '../construction/geometry.mjs';
import {courseAdapter} from '../construction/provider.mjs';
import {nativeGrass,paintLinksGround,linksColor} from './landscape.mjs';
const modules=[one,two,three,four];
export const sources=modules.flatMap(m=>m.sources);
export const placements=modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform}));
validateTopology(placements,[[one.spec.holeId,two.spec.holeId],[two.spec.holeId,three.spec.holeId],[three.spec.holeId,four.spec.holeId]]);
export function geometryFor(src){const m=modules.find(m=>m.spec.holeId===src.holeId);if(!m)throw Error('Unknown TIPLinks hole');return m.geometryFor(src)}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n,0,1);return n*n*(3-2*n)};
const boundsCorners=b=>[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]];
const rawWorld=(x,z)=>{const q=one.fromWorld({x,z,y:0});return one.rawHeight(q.x,q.z)+one.spec.transform.translation.y};
const cache=new WeakMap();
function grasses(g,m){if(!cache.has(g))cache.set(g,nativeGrass({bounds:g.bounds,surfaces:g.surfaces,toWorld:m.toWorld}));return cache.get(g)}
export function clusterView(active,catalog,{revisionSources=sources,paintCourse=paintLinksGround}={}){
 const owner=modules.find(m=>m.spec.holeId===active.slot.holeId);if(!owner)throw Error('Not a TIPLinks hole');
 const local=(m,x,z,y=0)=>owner.fromWorld(m.toWorld(x,z,y));
 const entries=modules.map(m=>{
  const g=catalog.overview(m.spec.slug);if(!g||g.holeId!==m.spec.holeId||g.geometryRevision!==revisionSources.find(s=>s.holeId===m.spec.holeId)?.geometryRevision)throw Error('Missing validated TIPLinks neighbor');
  const origin=local(m,0,0),angle=m.spec.transform.yawRadians-owner.spec.transform.yawRadians,
    transform={a:Math.cos(angle),b:Math.sin(angle),x:origin.x,z:origin.z};
  if(m===owner)Object.assign(transform,{a:1,b:0,x:0,z:0});
  const pin=m.sources[0].pins[0],tee=m.sources[0].tees[0];
  const course=m===owner?active.course:courseAdapter(g,{teeId:'standard',pinId:'centre',teePosition:tee,pinPosition:pin});
  return {m,g,course,transform,tufts:grasses(g,m),foreground:m===owner};
 });
 // At either local field use its exact validated 1m triangles. Outside both
 // footprints use the same estate plus boundary quantization correction.
 // Weights approach unity only at their own disjoint boundaries;
 // blending the corrections avoids a hard seam even in the narrow tee gap.
 const ground=(x,z)=>{
  const w=owner.toWorld(x,z),base=rawWorld(w.x,w.z),parts=[];
  for(const e of entries){
   const p=e.m===owner?{x,z}:e.m.fromWorld(w),b=e.g.bounds,cx=clamp(p.x,b.minX,b.maxX),cz=clamp(p.z,b.minZ,b.maxZ),d=Math.hypot(p.x-cx,p.z-cz);
   if(d<=1e-9)return groundAt(e.g,cx,cz)+e.m.spec.transform.translation.y-owner.spec.transform.translation.y;
   if(d>=12){parts.push({weight:0,correction:0});continue}
   const c=e.m.toWorld(cx,cz);
   parts.push({weight:1-smooth(d/12),correction:groundAt(e.g,cx,cz)+e.m.spec.transform.translation.y-rawWorld(c.x,c.z)});
  }
  const weights=parts.map((p,i)=>p.weight*parts.reduce((w,q,j)=>i===j?w:w*(1-q.weight),1));
  const den=parts.reduce((w,p)=>w*(1-p.weight),1)+weights.reduce((a,b)=>a+b,0);
  return base-owner.spec.transform.translation.y+parts.reduce((sum,p,i)=>sum+weights[i]*p.correction,0)/Math.max(den,1e-12);
 };
 const vb=owner===one?{minX:-320,maxX:820,minZ:-570,maxZ:365}:owner===two?{minX:-320,maxX:725,minZ:-640,maxZ:310}:owner===three?{minX:-330,maxX:800,minZ:-550,maxZ:350}:{minX:-520,maxX:760,minZ:-520,maxZ:350};
 // Dense owner field; one limited high-detail neighborhood at an adjacent
 // tee/green. Remaining distant terrain is rendered by the engine's normal
 // six-metre outer mesh. No enlarged engine far plane or changed camera.
 const near=owner===one?local(two,0,0):owner===two?local(one,one.sources[0].pins[0].x,one.sources[0].pins[0].z):owner===three?local(two,two.sources[0].pins[0].x,two.sources[0].pins[0].z):local(three,three.sources[0].pins[0].x,three.sources[0].pins[0].z);
 const detailBounds={minX:Math.floor(near.x-40),maxX:Math.ceil(near.x+40),minZ:Math.floor(near.z-40),maxZ:Math.ceil(near.z+40)};
 const outside=(c,e)=>{const p=new Path2D();p.rect(vb.minX,vb.minZ,vb.maxX-vb.minX,vb.maxZ-vb.minZ);boundsCorners(e.g.bounds).forEach(([x,z],i)=>{const q=local(e.m,x,z);i?p.lineTo(q.x,q.z):p.moveTo(q.x,q.z)});p.closePath();c.clip(p,'evenodd')};
 function paint(c){
  // The high pass must not let the foreground's rough erase its neighbour.
  // Paint the single world-aligned rough texture OUTSIDE all footprints,
  // then each clipped footprint with its original local high-resolution detail.
  c.save();for(const e of entries)outside(c,e);
  const cv=document.createElement('canvas');cv.width=Math.ceil((vb.maxX-vb.minX)/3);cv.height=Math.ceil((vb.maxZ-vb.minZ)/3);
  const ctx=cv.getContext('2d'),img=ctx.createImageData(cv.width,cv.height);
  for(let j=0;j<cv.height;j++)for(let i=0;i<cv.width;i++){
   const x=vb.minX+(i+.5)*(vb.maxX-vb.minX)/cv.width,z=vb.minZ+(j+.5)*(vb.maxZ-vb.minZ)/cv.height,w=owner.toWorld(x,z),rgb=linksColor('rough',w.x,w.z),p=(j*cv.width+i)*4;
   img.data[p]=rgb[0];img.data[p+1]=rgb[1];img.data[p+2]=rgb[2];img.data[p+3]=255;
  }
  ctx.putImageData(img,0,0);c.drawImage(cv,vb.minX,vb.minZ,vb.maxX-vb.minX,vb.maxZ-vb.minZ);c.restore();
  for(const e of entries){const {a,b,x,z}=e.transform,g=e.g.bounds;
   c.save();c.transform(a,b,-b,a,x,z);c.beginPath();c.rect(g.minX,g.minZ,g.maxX-g.minX,g.maxZ-g.minZ);c.clip();
   paintCourse(c,{viewBounds:g,playBounds:g,shapes:e.course.shapes,toWorld:e.m.toWorld,tufts:e.tufts});c.restore();
  }
 }
 const layers=entries.slice().sort((a,b)=>Number(a.foreground)-Number(b.foreground)).map(e=>({course:e.foreground?{...e.course,paintGroundDetails:paint}:e.course,foreground:e.foreground,transform:e.transform}));
 const fescue=entries.flatMap(e=>{
  const budget=e.foreground?7500:1500,ts=e.tufts.length>budget?Array.from({length:budget},(_,i)=>e.tufts[Math.floor(i*e.tufts.length/budget)]):e.tufts;
  return ts.map(t=>({...t,...(()=>{const p=local(e.m,t.x,t.z);return {x:p.x,z:p.z}})()}));
 });
 const flags=entries.filter(e=>!e.foreground).map(e=>{const p=e.m.sources[0].pins[0],q=local(e.m,p.x,p.z);return {x:q.x,z:q.z}});
 return {bounds:vb,detailBounds,ground,world:(x,z)=>owner.toWorld(x,z),layers,scenery:{trees:[],fescue},flags,waterLayers:[],
  // The renderer alone may ground neighboring grass/flags in the real world.
  // Never assign the visual course to a session, round, conditions or map.
  renderCourse:{...active.course,ground,renderGround:ground}};
}
