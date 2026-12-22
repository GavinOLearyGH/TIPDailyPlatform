import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {SHIELD_PATH,flagMarkPoints,mountFlagIdentity} from '../tiplinks/flag-identity.mjs';
test('TIPLinks uses the precise TIPCore outline crest on camera-facing original pennant, including neighboring flags',async()=>{
 const core=await readFile(new URL('../vendor/tipcore/components/product-menu/product-menu.mjs',import.meta.url),'utf8');assert.ok(core.includes(SHIELD_PATH));
 for(const angle of [0,1,2,3,4,5,6])for(const neighbor of [false,true]){
  const pin={x:8,z:12},eye=[8-Math.cos(angle)*10,3,12-Math.sin(angle)*10],camera={eye,target:[8,0,12]},q=flagMarkPoints(camera,pin,()=>4,neighbor);
  assert.ok(q);assert.ok(Math.abs(q.origin.y-5.805)<1e-10);assert.ok(Math.abs(q.bottom.y-5.545)<1e-10);
  const dx=q.right.x-q.origin.x,dz=q.right.z-q.origin.z;assert.ok(Math.abs(dx*Math.cos(angle)+dz*Math.sin(angle))<1e-10);assert.ok(Math.abs(Math.hypot(dx,dz)-.32*(neighbor?.78:.75))<1e-10);
 }
 assert.equal(flagMarkPoints({eye:[0,4,0],target:[1,4,0]},{x:700,z:0},()=>0),null);
});
test('overlay draws visible projected marks, stays noninteractive, and clears on plan/hidden flag/disposal',()=>{
 let strokes=0,clears=0,removed=false,visible=true;const canvas={clientWidth:390,clientHeight:640,dataset:{},after(o){this.overlay=o;}};
 const ctx={setTransform(){},clearRect(){clears++},stroke(){strokes++}};
 const overlay={style:{},getContext:()=>ctx,setAttribute(){},remove(){removed=true}};
 const saved={document:globalThis.document,Path2D:globalThis.Path2D,devicePixelRatio:globalThis.devicePixelRatio};
 try{globalThis.document={createElement:()=>overlay};globalThis.Path2D=class {constructor(path){assert.equal(path,SHIELD_PATH)}};globalThis.devicePixelRatio=2;
  const f=mountFlagIdentity(canvas,{ground:()=>0,flags:[{x:10,z:2}]});const camera={eye:[0,2,0],target:[10,0,0]},renderer={project:p=>({x:130+p.z*30,y:300-p.y*30}),projectVisible:p=>visible?renderer.project(p):null};
  f.draw(renderer,camera,{x:10,z:0});assert.equal(canvas.dataset.tipFlagMarks,'2');assert.equal(strokes,2);assert.equal(overlay.style.pointerEvents,'none');
  visible=false;f.draw(renderer,camera,{x:10,z:0});assert.equal(canvas.dataset.tipFlagMarks,'0');assert.equal(clears,2);
  f.hide();assert.equal(overlay.hidden,true);f.dispose();assert.ok(removed);
 }finally{Object.assign(globalThis,saved)}
});
