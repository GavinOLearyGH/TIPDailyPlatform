import {SITE,sampleHeight,viewpoints,loadTerrain} from './model.mjs';
import {createPlan} from './plan.mjs';
import {createViewer} from './viewer.mjs';
const $=id=>document.getElementById(id),world=$('world'),map=$('map'),stage=$('stage'),status=$('status');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
try{await loadTerrain()}catch(e){status.textContent='Terrain data could not load. Please reload the preview.';document.documentElement.dataset.terrainState='error';throw e}
const plan=createPlan();
let mode='aerial',camera={...viewpoints[0]},groundCamera={...viewpoints.find(p=>p.id==='six-tee')},aerialCamera={...viewpoints[0]},viewer,raf;
for(const p of viewpoints){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;$('viewpoint').append(option)}
const custom=document.createElement('option');custom.value='custom';custom.textContent='Selected location';custom.hidden=true;$('viewpoint').append(custom);
$('elevation-range').textContent='0–'+plan.stats.max.toFixed(1)+' m land';
$('sample-count').textContent='776,776 source nodes';
function draw(){
 raf=null;
 const selected=mode==='plan'?groundCamera:camera;
 if(mode==='plan')plan.render(map,selected);else viewer?.render(camera);
 const bearing=mode==='plan'?0:(selected.yaw*180/Math.PI%360+360)%360;
 $('bearing').style.transform='rotate('+(-bearing)+'deg)';
 $('scene-label').textContent=mode==='plan'?'Atlantic topographic plan':camera.name;
 $('position').textContent=mode==='aerial'?'True scale · draft landscape only':mode==='plan'?'Tap land to explore':'E '+Math.round(camera.x)+' m · S '+Math.round(camera.z)+' m · '+sampleHeight(camera.x,camera.z).toFixed(1)+' m elevation';
 document.documentElement.dataset.terrainState='ready';
}
function queue(){if(raf===undefined||raf===null)raf=requestAnimationFrame(draw)}
function switchMode(next){
 if(next!=='plan'&&!viewer){status.textContent='3D rendering is unavailable on this device. The topographic plan remains usable.';next='plan'}
 if(mode==='ground')groundCamera={...camera};if(mode==='aerial')aerialCamera={...camera};
 mode=next;camera={...(mode==='ground'?groundCamera:aerialCamera)};
 for(const m of ['aerial','ground','plan'])$(m).setAttribute('aria-pressed',String(m===mode));
 stage.dataset.view=mode;map.hidden=mode!=='plan';world.hidden=mode==='plan';$('move').hidden=mode!=='ground';$('zoom').hidden=mode!=='aerial';$('map-legend').hidden=mode!=='plan';
 $('viewpoint').value=mode==='plan'?groundCamera.id:camera.id;
 $('hint').textContent=mode==='aerial'?'Drag to orbit · use + / − to zoom. Switch to ground view to explore at eye level.':mode==='ground'?'Drag to look around · use the arrows to move 10 m. Return to the aerial or plan at any time.':'5 m contours · proposed 6–9 alignments shown for orientation. Tap land to explore.';
 queue();
}
function setPreset(p){
 if(p.mode==='ground'){groundCamera={...p};if(mode==='ground')camera={...p}}
 else{aerialCamera={...p};if(mode==='aerial')camera={...p}}
 switchMode(p.mode);
}
for(const m of ['aerial','ground','plan'])$(m).addEventListener('click',()=>switchMode(m));
$('viewpoint').addEventListener('change',()=>{const p=viewpoints.find(v=>v.id===$('viewpoint').value);if(p)setPreset(p)});
$('reset').addEventListener('click',()=>{groundCamera={...viewpoints.find(p=>p.id==='six-tee')};aerialCamera={...viewpoints[0]};camera={...aerialCamera};mode='plan';status.textContent='';switchMode('aerial')});
function zoom(f){if(mode==='aerial'){camera.distance=clamp(camera.distance*f,450,4400);queue()}}
$('zoom-in').addEventListener('click',()=>zoom(.83));$('zoom-out').addEventListener('click',()=>zoom(1.2));
world.addEventListener('wheel',e=>{if(mode==='aerial'){e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-250,250)*.0018))}},{passive:false});
let drag=null;
world.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};world.setPointerCapture(e.pointerId)});
world.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;camera.yaw-=dx*.006;camera.pitch=clamp(camera.pitch+(mode==='aerial'?dy:-dy)*.004,mode==='aerial'?.20:-.60,mode==='aerial'?1.38:.6);queue()});
for(const type of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null});
function move(dir){
 if(mode!=='ground')return;
 const yaw=camera.yaw+({left:-Math.PI/2,right:Math.PI/2,back:Math.PI,forward:0}[dir]),x=clamp(camera.x+10*Math.sin(yaw),0,SITE.width),z=clamp(camera.z-10*Math.cos(yaw),0,SITE.depth);
 if(sampleHeight(x,z)<=.5){status.textContent='The selected direction reaches the shoreline.';return}
 camera.x=x;camera.z=z;camera.id='custom';camera.name='Ground exploration';custom.hidden=false;$('viewpoint').value='custom';status.textContent='';queue();
}
for(const b of document.querySelectorAll('[data-move]'))b.addEventListener('click',()=>move(b.dataset.move));
world.addEventListener('keydown',e=>{
 const key={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'forward',ArrowDown:'back'}[e.key];
 if(key){e.preventDefault();if(mode==='ground')move(key);else{camera.yaw+=key==='left'?-.12:key==='right'?.12:0;camera.pitch=clamp(camera.pitch+(key==='forward'?.06:key==='back'?-.06:0),.20,1.38);queue()}}
 if(e.key==='+'||e.key==='=')zoom(.83);if(e.key==='-')zoom(1.2);
});
map.addEventListener('click',e=>{
 const p=plan.getPoint(map,e);
 if(!p||sampleHeight(p.x,p.z)<=.5){status.textContent='Choose a land location above the shoreline.';return}
 custom.hidden=false;groundCamera={...groundCamera,...p,id:'custom',name:'Selected location',mode:'ground'};status.textContent='';if(viewer)switchMode('ground');else queue();
});
new ResizeObserver(queue).observe(stage);
world.addEventListener('webglcontextlost',e=>{e.preventDefault();viewer=null;switchMode('aerial')});
status.textContent='';
try{viewer=createViewer(world);switchMode('aerial')}catch(e){console.warn(e.message);switchMode('aerial')}
