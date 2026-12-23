import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {clusterData} from '../dist/tiplinks/cluster-v38.generated.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {clusterView,modules,sources} from '../tiplinks/estate-vegetation-cluster-v10.mjs';
import {clusterView as prior} from '../tiplinks/back-nine-bunker-cluster-v10.mjs';
import {createPlantField,habitatAt,duneColor,limits,estatePlants} from '../tiplinks/estate-vegetation-v10.mjs';
import {coastX} from '../tiplinks/southern-ridge-v07.mjs';
import {makeAtlas} from '../engine/releases/0.1.0/core/renderer.mjs';
const catalog=await createLabCatalog(clusterData),field=createPlantField(modules,catalog);
const cfg=n=>({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',wind:'calm',windModel:'fixed'});
const views=new Map(),worldPlants=new Map();
test('all eighteen render on exactly the Phase C admitted terrain, with the same cameras, layers and flags',async()=>{
 assert.equal(catalog.list.reduce((s,h)=>s+h.tees[0].yardage,0),6710);
 assert.equal(catalog.list.reduce((s,h)=>s+h.par,0),72);
 assert.equal(modules.reduce((s,m)=>s+catalog.overview(m.spec.slug).surfaces.sand.length,0),76);
 for(let n=1;n<=18;n++){
  const a=await catalog.open(cfg(n)),d=clusterView(a,catalog),c=prior(a,catalog),g=a.geometry;
  views.set(n,{a,d});
  assert.equal(sources[n-1].geometryRevision,g.geometryRevision);
  assert.equal(d.layers.length,18);assert.deepEqual(d.flags,c.flags);
  assert.deepEqual(d.bounds,c.bounds);assert.deepEqual(d.detailBounds,c.detailBounds);assert.deepEqual(d.waterLayers,c.waterLayers);
  assert.equal(d.renderCourse.surface,a.course.surface);
  for(let x=d.bounds.minX;x<=d.bounds.maxX;x+=41)for(let z=d.bounds.minZ;z<=d.bounds.maxZ;z+=43)assert.ok(Math.abs(d.ground(x,z)-c.ground(x,z))<1e-8,'visual ground H'+n+' '+x+'/'+z);
  for(let x=g.bounds.minX;x<=g.bounds.maxX;x+=12)for(const z of [g.bounds.minZ,g.bounds.maxZ])for(const delta of [-.01,0,.01])assert.ok(Math.abs(d.ground(x,z+delta)-c.ground(x,z+delta))<1e-8,'seam H'+n);
  assert.equal(d.renderCourse.scenery,a.course.scenery);
 }
});
test('world-space native vegetation remains clear of every playing surface and respects mobile budgets',()=>{
 let shared=0;
 for(const [n,{d}] of views){
  const v=d.vegetation,s=v.stats;
  assert.ok(v.plants.length>90);
  assert.equal(new Set(v.plants.map(p=>p.id)).size,v.plants.length);
  assert.ok(v.fescue.length<=limits.nearGrass+limits.farGrass+4*(limits.nearGorse+limits.farGorse));
  assert.ok(v.trees.length<=5*(limits.nearGorse+limits.farGorse));
  assert.ok(s.marram+s.fescue>90);
  for(const p of v.plants){
   assert.ok(field.clearance(p.x,p.z)>=1.65-1e-9);
   assert.ok(p.y>=2.1&&habitatAt(p.x,p.z).shore>=13);
   assert.ok(p.color.every(c=>Number.isFinite(c)&&c>=0&&c<=1));
   if(p.kind==='gorse')assert.ok(field.clearance(p.x,p.z)>=6-1e-9&&habitatAt(p.x,p.z).shore>190);
   const old=worldPlants.get(p.id);
   if(old){shared++;assert.deepEqual([p.x,p.z,p.kind,p.height,p.radius,p.color],[old.x,old.z,old.kind,old.height,old.radius,old.color]);assert.ok(Math.abs(p.y-old.y)<1e-7);}
   else worldPlants.set(p.id,p);
  }
  for(const p of v.trees)assert.ok(field.clearance(p.worldX,p.worldZ)>=3);
  const coastal=s.marram/(s.marram+s.fescue);
  console.log('H'+n,JSON.stringify(s),'marram fraction',coastal.toFixed(2));
  if([6,7,8,12].includes(n))assert.ok(coastal>.50,'coastal marram H'+n);
  if([1,2,3,4,14,15,16,17,18].includes(n))assert.ok(coastal<.35,'inland fescue H'+n);
 }
 assert.ok(shared>1000);
 assert.ok([...worldPlants.values()].some(p=>p.kind==='gorse'));
});
test('estate model uses exact geometry and shares the same vegetation cells and color palette',async()=>{
 for(const f of ['lab/main-tiplinks-estate-vegetation.mjs','estate-vegetation/model.mjs']){
  const s=await readFile(new URL('../dist/'+f,import.meta.url),'utf8');
  assert.match(s,/cluster-v38\.generated\.mjs/);assert.match(s,/estate-vegetation-cluster-v10\.mjs/);
 }
 let exposed=0,fixed=0;
 for(let z=180;z<1500;z+=25){
  exposed+=habitatAt(coastX(z)+65,z).exposed;
  fixed+=habitatAt(coastX(z)+800,z).exposed;
  assert.ok(duneColor(coastX(z)+65,z).every(c=>c>=0&&c<=255));
 }
 assert.ok(exposed>fixed*1.8);
 const estate=await import('../dist/estate-vegetation/model.mjs');await estate.loadTerrain();
 assert.equal(estate.routes.length,18);assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6710);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
 let matches=0;
 for(let z=0;z<1500;z+=250)for(let x=250;x<1800;x+=250)for(const p of estate.plantsInBox({minX:x,maxX:x+250,minZ:z,maxZ:z+250})){
  const existing=worldPlants.get(p.id);if(!existing)continue;
  matches++;assert.equal(p.kind,existing.kind);assert.deepEqual(p.color,existing.color);assert.ok(Math.abs(p.y-existing.y)<1e-7);
 }
 assert.ok(matches>100);
});
test('the connected atlas paints a separate native-dune layer and subtracts protected surfaces',()=>{
 // Exercise actual renderer paint calls without needing a browser canvas.
 let masked=0,images=0,rasters=0;
 class Path {moveTo(){} lineTo(){} closePath(){} rect(){} addPath(){}}
 const method=()=>{};
 const context=()=>new Proxy({globalCompositeOperation:'source-over',save:method,restore:method,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(img){assert.ok(img.data.length>1000);rasters++},fill(){if(this.globalCompositeOperation==='destination-out')masked++},drawImage(){images++},createLinearGradient:()=>({addColorStop:method}),createRadialGradient:()=>({addColorStop:method})},{get:(o,k)=>k in o?o[k]:method});
 globalThis.Path2D=Path;globalThis.document={createElement:()=>({getContext:context})};
 try{for(const n of [3,6]){const {a,d}=views.get(n);assert.ok(makeAtlas(a.course,d));}}
 finally{delete globalThis.document;delete globalThis.Path2D}
 assert.ok(masked>30&&images>=2&&rasters>=2);
});
