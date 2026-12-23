// Phase D connected-world renderer, extracted from the proven
// four-hole cluster. Historical V4–V6 module graphs stay byte-identical.
// This only composes visual terrain and never enters the physics scope.
import {groundAt,validateTopology} from '../construction/geometry.mjs';
import {courseAdapter} from '../construction/provider.mjs';
import {estateHeight as sampleHeight} from './estate-expansion-v05.mjs';
import {duneColor,createPlantField,plantScenery} from './estate-vegetation-v10.mjs';
export function createClusterView({modules,revisionSources,paintCourse,views,landscapeHeight=sampleHeight}){
 if(!Array.isArray(modules)||modules.length<2||revisionSources.length!==modules.length)throw Error('Invalid connected cluster');
 const estate=modules[0],placements=modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform}));
 validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId]));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n,0,1);return n*n*(3-2*n)};
const boundsCorners=b=>[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]];
const rawWorld=(x,z)=>landscapeHeight(x,z);
const cache=new WeakMap();
function field(catalog){if(!cache.has(catalog))cache.set(catalog,createPlantField(modules,catalog));return cache.get(catalog)}
return function clusterView(active,catalog){
 const owner=modules.find(m=>m.spec.holeId===active.slot.holeId);if(!owner)throw Error('Not a TIPLinks hole');
 const local=(m,x,z,y=0)=>owner.fromWorld(m.toWorld(x,z,y));
 const entries=modules.map(m=>{
  const g=catalog.overview(m.spec.slug);if(!g||g.holeId!==m.spec.holeId||g.geometryRevision!==revisionSources.find(s=>s.holeId===m.spec.holeId)?.geometryRevision)throw Error('Missing validated TIPLinks neighbor');
  const origin=local(m,0,0),angle=m.spec.transform.yawRadians-owner.spec.transform.yawRadians,
    transform={a:Math.cos(angle),b:Math.sin(angle),x:origin.x,z:origin.z};
  if(m===owner)Object.assign(transform,{a:1,b:0,x:0,z:0});
  const pin=m.sources[0].pins[0],tee=m.sources[0].tees[0];
  const course=m===owner?active.course:courseAdapter(g,{teeId:'standard',pinId:'centre',teePosition:tee,pinPosition:pin});
  const corners=boundsCorners(g.bounds).map(([x,z])=>m.toWorld(x,z)),ext={minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))};
  return {m,g,course,transform,ext,tufts:[],foreground:m===owner};
 });
 // At each local field use its exact validated 1m triangles. Outside the
 // footprints use the same estate plus boundary quantization correction.
 // Weights approach unity only at their own disjoint boundaries;
 // blending the corrections avoids a hard seam even in the narrow tee gap.
 const ground=(x,z)=>{
  const w=owner.toWorld(x,z),parts=[];
  for(const e of entries){
   const ebox=e.ext;if(w.x<ebox.minX-26||w.x>ebox.maxX+26||w.z<ebox.minZ-26||w.z>ebox.maxZ+26)continue;
   const p=e.m===owner?{x,z}:e.m.fromWorld(w),b=e.g.bounds,cx=clamp(p.x,b.minX,b.maxX),cz=clamp(p.z,b.minZ,b.maxZ),d=Math.hypot(p.x-cx,p.z-cz);
   if(d<=1e-9)return groundAt(e.g,cx,cz)+e.m.spec.transform.translation.y-owner.spec.transform.translation.y;
   if(d>=26)continue;
   const c=e.m.toWorld(cx,cz);
   parts.push({weight:1-smooth(d/26),correction:groundAt(e.g,cx,cz)+e.m.spec.transform.translation.y-rawWorld(c.x,c.z)});
  }
  const base=rawWorld(w.x,w.z);if(!parts.length)return base-owner.spec.transform.translation.y;
  const weights=parts.map((p,i)=>p.weight*parts.reduce((w,q,j)=>i===j?w:w*(1-q.weight),1));
  const den=parts.reduce((w,p)=>w*(1-p.weight),1)+weights.reduce((a,b)=>a+b,0);
  return base-owner.spec.transform.translation.y+parts.reduce((sum,p,i)=>sum+weights[i]*p.correction,0)/Math.max(den,1e-12);
 };
 const vb=views[owner.spec.slug];if(!vb)throw Error('Missing view bounds');
 // Dense owner field; one limited high-detail neighborhood at an adjacent
 // tee/green. Remaining distant terrain is rendered by the engine's normal
 // six-metre outer mesh. No enlarged engine far plane or changed camera.
 const index=modules.indexOf(owner),neighbor=index===0?modules[1]:modules[index-1],p=index===0?neighbor.sources[0].tees[0]:neighbor.sources[0].pins[0],near=local(neighbor,p.x,p.z);
 const detailBounds={minX:Math.floor(near.x-40),maxX:Math.ceil(near.x+40),minZ:Math.floor(near.z-40),maxZ:Math.ceil(near.z+40)};
 // A single world-space field spans all eighteen holes and the gaps.
 const vegetation=plantScenery({owner,bounds:vb,field:field(catalog),ground});
 const localRings=(e,ring)=>ring.map(([x,z])=>local(e.m,x,z));
 const visible=entries.filter(e=>{
  const pts=localRings(e,boundsCorners(e.g.bounds));
  return Math.min(...pts.map(p=>p.x))<=vb.maxX&&Math.max(...pts.map(p=>p.x))>=vb.minX&&Math.min(...pts.map(p=>p.z))<=vb.maxZ&&Math.max(...pts.map(p=>p.z))>=vb.minZ;
 });
 function paint(c){
  // Preserve Phase C course paint (especially its physical sand and green
  // contours), but replace rough with one continuous ecological atlas.
  for(const e of visible){const {a,b,x,z}=e.transform,g=e.g.bounds;
   c.save();c.transform(a,b,-b,a,x,z);c.beginPath();c.rect(g.minX,g.minZ,g.maxX-g.minX,g.maxZ-g.minZ);c.clip();
   paintCourse(c,{viewBounds:g,playBounds:g,shapes:e.course.shapes,toWorld:e.m.toWorld,tufts:[]});c.restore();
  }
  const cv=document.createElement('canvas');cv.width=Math.ceil((vb.maxX-vb.minX)/1.55);cv.height=Math.ceil((vb.maxZ-vb.minZ)/1.55);
  const ctx=cv.getContext('2d'),img=ctx.createImageData(cv.width,cv.height);
  for(let j=0;j<cv.height;j++)for(let i=0;i<cv.width;i++){
   const x=vb.minX+(i+.5)*(vb.maxX-vb.minX)/cv.width,z=vb.minZ+(j+.5)*(vb.maxZ-vb.minZ)/cv.height,w=owner.toWorld(x,z),rgb=duneColor(w.x,w.z),p=(j*cv.width+i)*4;
   img.data[p]=rgb[0];img.data[p+1]=rgb[1];img.data[p+2]=rgb[2];img.data[p+3]=255;
  }
  ctx.putImageData(img,0,0);ctx.save();ctx.scale(cv.width/(vb.maxX-vb.minX),cv.height/(vb.maxZ-vb.minZ));ctx.translate(-vb.minX,-vb.minZ);
  // The same palette continues into a restrained first-cut transition.
  for(const e of visible)for(const k of ['fairway','surround','tee'])for(const ring of e.g.surfaces[k]??[]){
   const p=new Path2D();localRings(e,ring).forEach((q,i)=>i?p.lineTo(q.x,q.z):p.moveTo(q.x,q.z));p.closePath();
   ctx.lineJoin='round';ctx.lineWidth=3.6;ctx.strokeStyle='rgba(130,146,74,.27)';ctx.stroke(p);
  }
  // Closely grounded contact shadows soften the six-blade mesh. The actual
  // hazard and putting surfaces remain completely excluded by the clip.
  ctx.fillStyle='rgba(35,43,21,.17)';ctx.beginPath();
  for(const t of vegetation.fescue){ctx.moveTo(t.x+t.radius*.9,t.z);ctx.ellipse(t.x+.12,t.z+.06,t.radius*.95,t.radius*.62,.36,0,2*Math.PI)}
  ctx.fill();
  // Subtract the union of protected surfaces from the rough overlay. This
  // leaves existing short turf and sand untouched, even for overlapping rings.
  ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
  for(const e of visible)for(const k of ['fairway','surround','tee','green','sand','water'])for(const ring of e.g.surfaces[k]??[]){
   const p=new Path2D();localRings(e,ring).forEach((q,i)=>i?p.lineTo(q.x,q.z):p.moveTo(q.x,q.z));p.closePath();ctx.fill(p);
  }
  ctx.restore();c.drawImage(cv,vb.minX,vb.minZ,vb.maxX-vb.minX,vb.maxZ-vb.minZ);
 }
 const layers=entries.slice().sort((a,b)=>Number(a.foreground)-Number(b.foreground)).map(e=>({course:e.foreground?{...e.course,paintGroundDetails:paint}:e.course,foreground:e.foreground,transform:e.transform}));
 const flags=entries.filter(e=>!e.foreground).map(e=>{const p=e.m.sources[0].pins[0],q=local(e.m,p.x,p.z);return {x:q.x,z:q.z}});
 return {bounds:vb,detailBounds,ground,world:(x,z)=>owner.toWorld(x,z),layers,scenery:{trees:vegetation.trees,fescue:vegetation.fescue},vegetation,flags,waterLayers:[],
  // The renderer alone may ground neighboring grass/flags in the real world.
  // Never assign the visual course to a session, round, conditions or map.
  renderCourse:{...active.course,ground,renderGround:ground}};
}
}
