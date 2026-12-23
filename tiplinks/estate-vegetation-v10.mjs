// Phase D: one deterministic, world-space visual ecology. No new lie,
// obstacle, hazard, geometry, weather or Course Data Contract fields.
import {coastX,SITE} from './southern-ridge-v07.mjs';
import {noise} from '../terrain/model.mjs';
import {surfaceEdges} from './landscape.mjs';
import {groundAt} from '../construction/geometry.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export const CELL=2.2;
export const limits=Object.freeze({nearGrass:7800,farGrass:2200,nearGorse:52,farGorse:18});
export const rng=(i,j,s=0)=>{let n=Math.imul(i+713*s,374761393)+Math.imul(j-233*s,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
const corner=(b)=>[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]];
const boxOf=p=>({minX:Math.min(...p.map(q=>q.x)),maxX:Math.max(...p.map(q=>q.x)),minZ:Math.min(...p.map(q=>q.z)),maxZ:Math.max(...p.map(q=>q.z))});
const inside=(p,b,pad=0)=>p.x>=b.minX-pad&&p.x<=b.maxX+pad&&p.z>=b.minZ-pad&&p.z<=b.maxZ+pad;
const segmentGap=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)};
// Wind-sculpted bands roll across parcel lines, oriented obliquely to coast.
// Gorse is deliberately patchy, mostly away from the exposed foredunes.
export function habitatAt(x,z){
 const shore=x-coastX(z),f=shore<0?0:1-smooth((shore-65)/270);
 const broad=noise(x+772,z-281,85),wind=noise(x*.72-z*.39+123,x*.39+z*.72-402,29);
 const tuft=noise(x+140,z-92,12),dune=smooth((broad*.63+wind*.52+.22)/.95);
 const exposed=clamp(f*.79+dune*.57+.10*wind);
 const scrubNoise=noise(x-460,z+430,47)*.70+noise(x+190,z-780,18)*.30;
 const gorse=smooth((shore-165)/170)*smooth((scrubNoise-.13)/.47)*(1-exposed*.78);
 const bare=smooth((exposed-.55)/.35)*smooth((noise(x-218,z+682,19)+wind*.25-.03)/.62)*.66;
 return {shore,exposed,gorse,bare,drift:smooth((wind*.52+tuft*.35+.54)/1.07),dune};
}
// Natural ground rather than artificial stripes: weathered ochre stems,
// cool established sward, dark scrub clusters and occasional pale dune sand.
// Rock/sea painting is still handled by the original coastal renderer.
export function duneColor(x,z){
 const h=habitatAt(x,z),fine=noise(x-440,z+599,3.6),grain=noise(x+108,z-66,.93);
 const fixed=blend([82,103,52],[123,133,69],h.drift),marram=blend([125,126,66],[180,157,92],h.drift);
 let color=blend(fixed,marram,h.exposed*.92);
 color=blend(color,[181,158,108],h.bare*.60);
 color=blend(color,[58,76,35],h.gorse*.78);
 return color.map((v,k)=>Math.round(clamp(v+(fine*11+grain*5)*(k===2?.68:1),0,255)));
}
export const plantColor=(kind)=>kind==='gorse'?[.30,.37,.15]:kind==='marram'?[.72,.65,.37]:kind==='fescue'?[.47,.53,.28]:[.42,.47,.23];
// Keep every rendered blade and shrub clear of the sealed playing polygons.
// Tee departure is open even across the short rough gap before the fairway.
export function createPlantField(modules,catalog){
 const entries=modules.map(m=>{
  const g=catalog.overview(m.spec.slug),b=g.bounds,ext=boxOf(corner(b).map(([x,z])=>m.toWorld(x,z))),tee=m.sources[0].tees[0],target=g.aimPoints[0]??[m.sources[0].pins[0].x,m.sources[0].pins[0].z];
  const len=Math.hypot(target[0]-tee.x,target[1]-tee.z)||1,reach=Math.min(42,len);
  return {m,g,b,ext,clear:surfaceEdges(g.surfaces),tee:{x:tee.x,z:tee.z},lead:{x:tee.x+(target[0]-tee.x)/len*reach,z:tee.z+(target[1]-tee.z)/len*reach}};
 });
 function clearance(x,z,limit=28){
  let d=limit;
  for(const e of entries){
   if(!inside({x,z},e.ext,d+2))continue;
   const p=e.m.fromWorld({x,y:0,z});
   if(!inside(p,e.b,d+2))continue;
   d=Math.min(d,e.clear(p.x,p.z,d));
   d=Math.min(d,Math.max(0,segmentGap(p.x,p.z,e.tee,e.lead)-5.5));
   if(d===0)return 0;
  }
  return d;
 }
 function localHeight(x,z,outside){
  for(const e of entries)if(inside({x,z},e.ext)){const p=e.m.fromWorld({x,y:0,z});if(inside(p,e.b))return groundAt(e.g,p.x,p.z)+e.m.spec.transform.translation.y}
  return outside(x,z);
 }
 return {entries,clearance,localHeight};
}
export function cellPoint(i,j){return {x:(i+.13+.74*rng(i,j,1))*CELL,z:(j+.13+.74*rng(i,j,2))*CELL}}
export function plantAtCell(i,j,field,heightAt,gorseOnly=false){
 const {x,z}=cellPoint(i,j);
 if(x<-30||x>SITE.width+100||z<-35||z>SITE.depth+60)return null;
 const h=habitatAt(x,z);
 // Leave the rock/swash strip, exposed sand and very sparse gaps unoccupied.
 if(h.shore<13)return null;
 const gorseCell=i%3===0&&j%3===0&&h.gorse>.18&&rng(i,j,8)<clamp(h.gorse*.86);
 if(gorseOnly&&!gorseCell)return null;
 const density=(.37+.53*h.drift)*(1-h.bare*.60);
 if(!gorseCell&&rng(i,j,3)>density)return null;
 const d=field.clearance(x,z);
 if(d<1.65)return null;
 const isGorse=gorseCell&&d>=6.0&&h.shore>190;
 const kind=isGorse?'gorse':rng(i,j,4)<h.exposed*.93?'marram':'fescue';
 const y=heightAt(x,z);if(!Number.isFinite(y)||y<2.1)return null;
 const edge=smooth((d-1.65)/7);
 if(!isGorse&&rng(i,j,10)>.56+.44*edge)return null;
 const size=rng(i,j,5),dry=clamp(h.exposed*.52+h.dune*.30+.18*rng(i,j,6));
 const height=isGorse?.95+.55*size:kind==='marram'?(.48+.48*size)*(.64+.36*edge):(.25+.35*size)*(.67+.33*edge);
 const radius=isGorse?1.25+.65*rng(i,j,7):kind==='marram'?.30+.24*rng(i,j,7):.22+.18*rng(i,j,7);
 const green=kind==='marram'?[.56,.59,.31]:[.38,.48,.25],straw=kind==='marram'?[.80,.71,.43]:[.65,.65,.37];
 const color=isGorse?blend([.24,.32,.12],[.40,.45,.20],size*.65):blend(green,straw,dry);
 return {id:i+':'+j,i,j,x,z,y,kind,height,radius,color,clearance:d,priority:rng(i,j,11)/(1.0+Math.max(0,22-d)/18)};
}
// Low overlapping lobe crowns use the existing renderer's colored scenery
// crown primitive. No actual trees or collision volumes are added to a hole.
// Sparse warm-gold accents, not fluorescent yellow spheres.
export function shrubLobes(p){
 const out=[],n=5,rotation=rng(p.i,p.j,13)*Math.PI*2;
 for(let k=0;k<n;k++){
  const a=rotation+k*2.399,r=k===0?0:p.radius*(.39+.36*rng(p.i,p.j,14+k)),v=rng(p.i,p.j,21+k);
  const h=p.height*(k===0?.91:.54+.32*v),color=blend(p.color,[.53,.52,.19],v*.37);
  if(v>.83)out.push({x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r,height:h*.82,color:blend(color,[.84,.69,.19],.52),kind:'gorse',plantId:p.id});
  else out.push({x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r,height:h,color,kind:'gorse',plantId:p.id});
 }
 return out;
}
export function plantScenery({owner,bounds,field,ground}){
 const near=field.entries.find(e=>e.m===owner).b,pad=45;
 const worldBounds=boxOf(corner(bounds).map(([x,z])=>owner.toWorld(x,z)));
 const nearBounds=boxOf(corner({minX:near.minX-pad,maxX:near.maxX+pad,minZ:near.minZ-pad,maxZ:near.maxZ+pad}).map(([x,z])=>owner.toWorld(x,z)));
 const tall=[],short=[],shrubs=[],distant=[],distantShrubs=[];
 const local=p=>owner.fromWorld({x:p.x,y:0,z:p.z});
 const heightAt=(x,z)=>{const q=local({x,z});return ground(q.x,q.z)+owner.spec.transform.translation.y};
 const seen=new Set();
 function scan(b,stride,nearPass,gorseOnly=false){
  for(let j=Math.ceil(b.minZ/CELL/stride)*stride;j<=Math.floor(b.maxZ/CELL);j+=stride)for(let i=Math.ceil(b.minX/CELL/stride)*stride;i<=Math.floor(b.maxX/CELL);i+=stride){
   const p=cellPoint(i,j),q=local(p);if(!inside(q,bounds)||nearPass!==inside(q,near,pad))continue;
   const id=i+':'+j;if(seen.has(id))continue;
   const item=plantAtCell(i,j,field,heightAt,gorseOnly);if(!item||gorseOnly&&item.kind!=='gorse')continue;seen.add(id);
   if(item.kind==='gorse')(nearPass?shrubs:distantShrubs).push(item);
   else if(nearPass)(item.kind==='marram'?tall:short).push(item);else distant.push(item);
  }
 }
 scan(nearBounds,1,true);scan(worldBounds,6,false);scan(worldBounds,3,false,true);
 const cap=(xs,n)=>xs.sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id)).slice(0,n);
 const gs=cap([...tall,...short],limits.nearGrass),fg=cap(distant,limits.farGrass);
 const bush=cap(shrubs,limits.nearGorse).concat(cap(distantShrubs,limits.farGorse)).sort((a,b)=>a.id.localeCompare(b.id));
 // Low dark blade skirt around the lobes makes them read as scrub rather
 // than individual trunks. Same six-blade primitive as the existing grasses.
 const skirt=bush.flatMap(p=>Array.from({length:4},(_,k)=>{const a=k*Math.PI/2;return {...p,id:p.id+'-skirt'+k,x:p.x+Math.cos(a)*p.radius*.44,z:p.z+Math.sin(a)*p.radius*.44,kind:'gorse-skirt',height:p.height*.44,radius:p.radius*.40,color:blend(p.color,[.36,.39,.16],.25)}}));
 const fescue=[...gs,...fg,...skirt].sort((a,b)=>a.id.localeCompare(b.id)).map(p=>{const q=local(p);return {...p,worldX:p.x,worldZ:p.z,x:q.x,z:q.z}});
 const trees=bush.flatMap(shrubLobes).map(p=>{const q=local(p);return {...p,worldX:p.x,worldZ:p.z,x:q.x,z:q.z}});
 return {fescue,trees,plants:[...gs,...fg,...bush],stats:{marram:gs.filter(p=>p.kind==='marram').length,fescue:gs.filter(p=>p.kind==='fescue').length,nearGorse:bush.length-cap(distantShrubs,limits.farGorse).length,farGrass:fg.length,farGorse:cap(distantShrubs,limits.farGorse).length}};
}
// Stable, same seed family and same habitat/clearance at lower density for
// the estate explorer. Each patch stays comfortably within 16-bit indices.
export function estatePlants(box,field,heightAt){
 const out=new Map();
 for(const stride of [6,3])for(let j=Math.ceil(box.minZ/CELL/stride)*stride;j*CELL<box.maxZ;j+=stride)for(let i=Math.ceil(box.minX/CELL/stride)*stride;i*CELL<box.maxX;i+=stride){
  const p=cellPoint(i,j);if(!inside(p,box)||out.has(i+':'+j))continue;
  const item=plantAtCell(i,j,field,heightAt,stride===3);if(!item||stride===3&&item.kind!=='gorse')continue;out.set(item.id,item);
 }
 return [...out.values()];
}
