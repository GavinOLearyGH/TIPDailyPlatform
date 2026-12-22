import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {nextReviewSetup} from '../lab/review-progression.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {clusterData} from '../dist/tiplinks/cluster-v21.generated.mjs';
import {modules,clusterView} from '../tiplinks/atlantic-architecture-cluster-v01.mjs';
import {groundAt,surfaceAt} from '../construction/geometry.mjs';
import * as estate from '../dist/estate/model.mjs';
const catalog=await createLabCatalog(clusterData);
const setup={slug:catalog.list[0].slug,teeId:'standard',pinId:'centre',stimp:12,wind:'wsw',windModel:'fixed',precipitation:'dry'};
test('next hole is available only after completion, preserves settings and stops at 9',async()=>{
 let config=setup;
 for(let n=1;n<=9;n++){
  assert.equal(config.slug,'tiplinks-hole-'+n);
  assert.equal(nextReviewSetup(catalog.list,config,false),null);
  const active=await catalog.open({...config,sessionId:'review-'+n});
  assert.equal(active.slot.localNumber,n);assert.equal(active.session.snapshot().round.strokes,0);
  const next=nextReviewSetup(catalog.list,config,true);
  if(n===9){assert.equal(next,null);break}
  assert.deepEqual(next,{...setup,slug:'tiplinks-hole-'+(n+1)});config=next;
 }
 assert.equal(nextReviewSetup(catalog.list,{...setup,slug:'unknown'},true),null);
});
await estate.loadTerrain();
test('whole estate depicts all nine exact built tee/green/surface positions and original nine proposal controls',async()=>{
 const original=JSON.parse(await readFile(new URL('../docs/routing-v03-data.json',import.meta.url),'utf8')).V03;
 assert.equal(estate.routes.length,18);assert.equal(estate.routes.filter(r=>r.status==='built').length,9);
 const owner=modules[0],active=await catalog.open(setup),scene=clusterView(active,catalog);
 for(const r of estate.routes){
  assert.ok(estate.viewpoints.some(v=>v.id==='h'+r.n+'-tee'));assert.ok(estate.viewpoints.some(v=>v.id==='h'+r.n+'-green'));
  if(r.status==='proposed'){assert.deepEqual(r.points,original[r.n-1].coords);assert.equal(r.yards,original[r.n-1].yards);assert.equal(r.surfaces,undefined);continue}
  const m=modules[r.n-1],g=catalog.overview(m.spec.slug),hole=clusterData.packages[r.n-1].manifest.holes[0];
  for(const [point,pos] of [[r.tee,hole.tees[0].position],[r.green,hole.pins.find(p=>p.pinId==='centre').position]]){
   const q=m.toWorld(pos.x,pos.z),h=estate.elevation(...point);
   assert.ok(Math.hypot(point[0]-q.x,point[1]-q.z)<1e-7);
   assert.ok(Math.abs(h-groundAt(g,pos.x,pos.z)-m.spec.transform.translation.y)<1e-7);
   assert.equal(estate.surface(...point),surfaceAt(g,pos.x,pos.z));
  }
  for(const [key,rings] of Object.entries(g.surfaces))assert.deepEqual(r.surfaces[key],rings.map(ring=>ring.map(([x,z])=>{const q=m.toWorld(x,z);return [q.x,q.z]})));
 }
 for(let x=0;x<=2000;x+=73)for(let z=0;z<=1550;z+=69){const q=owner.fromWorld({x,z,y:0});assert.ok(Math.abs(estate.elevation(x,z)-scene.ground(q.x,q.z)-owner.spec.transform.translation.y)<1e-7)}
 assert.equal(estate.routes.reduce((n,r)=>n+r.yards,0),6340);
});
