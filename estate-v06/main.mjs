import {SITE,sampleHeight,viewpoints,routes,loadTerrain,measurements,connections} from './model.mjs';
import {createPlan} from './plan.mjs';
import {createViewer} from './viewer.mjs';
const $=id=>document.getElementById(id),world=$('world'),map=$('map'),stage=$('stage'),status=$('status');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
try{await loadTerrain()}catch(e){status.textContent='Terrain data could not load. Please reload the preview.';document.documentElement.dataset.terrainState='error';throw e}
const plan=createPlan();
const back=routes.filter(r=>r.status==='proposed'),front=routes.filter(r=>r.status==='built');
const distance=r=>r.reduce((s,h)=>s+h.yards,0),par=r=>r.reduce((s,h)=>s+h.par,0);
$('routing-summary').textContent='Front nine '+distance(front).toLocaleString('en-US')+' yd · Proposed back nine '+distance(back).toLocaleString('en-US')+' yd · '+distance(routes).toLocaleString('en-US')+' yd total · Provisional par '+par(routes)+' · 549 yd shorter than V0.5.';
for(const r of measurements){const tr=document.createElement('tr');const route=back.find(h=>h.n===r.n),link=connections.find(c=>c.from===r.n);for(const v of [r.n,r.par,r.yards,route.previousYards,r.teeElevation.toFixed(1)+' → '+r.greenElevation.toFixed(1),r.steepPercent.toFixed(1)+'%',Math.round(link.metres)]){const td=document.createElement('td');td.textContent=v;tr.append(td)}$('routing-study').append(tr)}

let mode='aerial',camera={...viewpoints[0]},groundCamera={...viewpoints.find(p=>p.id==='h1-tee')},aerialCamera={...viewpoints[0]},viewer,raf;
for(const p of viewpoints){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;$('viewpoint').append(option)}
const custom=document.createElement('option');custom.value='custom';custom.textContent='Selected location';custom.hidden=true;$('viewpoint').append(custom);
$('elevation-range').textContent='0–'+plan.stats.max.toFixed(1)+' m land';
$('sample-count').textContent='5 m preview mesh';
function draw(){
 raf=null;
 const selected=mode==='plan'?groundCamera:camera;
 if(mode==='plan')plan.render(map,selected,undefined,$('show-study').checked);else viewer?.render(camera);
 drawRoutes();
 $('export-plan').hidden=mode!=='plan';
 const bearing=mode==='plan'?0:(selected.yaw*180/Math.PI%360+360)%360;
 $('bearing').style.transform='rotate('+(-bearing)+'deg)';
 $('scene-label').textContent=mode==='plan'?'Full estate topographic plan':camera.name;
 $('position').textContent=mode==='aerial'?'True scale · 9 built / 9 proposed':mode==='plan'?'Tap land to explore':'E '+Math.round(camera.x)+' m · S '+Math.round(camera.z)+' m · '+sampleHeight(camera.x,camera.z).toFixed(1)+' m elevation';
 document.documentElement.dataset.terrainState='ready';
}
function drawRoutes(){
 const overlay=$('routing-overlay');overlay.hidden=mode!=='aerial'||!$('show-routes').checked||!viewer;
 if(overlay.hidden)return;
 const rect=world.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);overlay.width=Math.round(rect.width*dpr);overlay.height=Math.round(rect.height*dpr);
 const c=overlay.getContext('2d');c.scale(dpr,dpr);c.font='bold 11px system-ui';c.textBaseline='middle';c.textAlign='center';
 for(const r of routes){
  const proposal=r.status==='proposed',color=proposal?'#ffd185':'#eef6cb';c.beginPath();let started=false;
  for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12));
   for(let j=0;j<=n;j++){const t=j/n,p=viewer.project(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);if(!p){started=false;continue}if(started)c.lineTo(...p);else{c.moveTo(...p);started=true}}}
  c.setLineDash(proposal?[5,4]:[]);c.lineWidth=3;c.strokeStyle='#17392e';c.stroke();c.lineWidth=1.6;c.strokeStyle=color;c.stroke();c.setLineDash([]);
  const p=viewer.project(...r.points[Math.floor(r.points.length/2)]);if(p){c.fillStyle='#17392e';c.fillRect(p[0]-10,p[1]-13,20,17);c.fillStyle=color;c.fillText(r.n,p[0],p[1]-5)}
 }
}
$('show-routes').addEventListener('change',()=>queue());
$('show-study').addEventListener('change',()=>queue());
function queue(){if(raf===undefined||raf===null)raf=requestAnimationFrame(draw)}
function switchMode(next){
 if(next!=='plan'&&!viewer){try{viewer=createViewer(world)}catch(e){status.textContent='3D rendering is unavailable on this device. The topographic plan remains usable.';next='plan'}}
 if(mode==='ground')groundCamera={...camera};if(mode==='aerial')aerialCamera={...camera};
 mode=next;camera={...(mode==='ground'?groundCamera:aerialCamera)};
 for(const m of ['aerial','ground','plan'])$(m).setAttribute('aria-pressed',String(m===mode));
 $('routes-toggle').hidden=mode!=='aerial';$('study-toggle').hidden=mode!=='plan';stage.dataset.view=mode;map.hidden=mode!=='plan';world.hidden=mode==='plan';$('move').hidden=mode!=='ground';$('zoom').hidden=mode!=='aerial';$('map-legend').hidden=mode!=='plan';
 $('viewpoint').value=mode==='plan'?groundCamera.id:camera.id;
 $('hint').textContent=mode==='aerial'?'Drag to orbit · use + / − to zoom. Switch to ground view to explore at eye level.':mode==='ground'?'Drag to look around · use the arrows to move 10 m. Return to the aerial or plan at any time.':'5 m contours · green built surfaces / gold provisional corridors. Tap land to explore.';
 queue();
}
function setPreset(p){
 if(p.mode==='ground'){groundCamera={...p};if(mode==='ground')camera={...p}}
 else{aerialCamera={...p};if(mode==='aerial')camera={...p}}
 switchMode(p.mode);
}
for(const m of ['aerial','ground','plan'])$(m).addEventListener('click',()=>switchMode(m));
$('viewpoint').addEventListener('change',()=>{const p=viewpoints.find(v=>v.id===$('viewpoint').value);if(p)setPreset(p)});
$('reset').addEventListener('click',()=>{groundCamera={...viewpoints.find(p=>p.id==='h1-tee')};aerialCamera={...viewpoints[0]};camera={...aerialCamera};mode='plan';status.textContent='';switchMode('aerial')});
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
 custom.hidden=false;groundCamera={...groundCamera,...p,id:'custom',name:'Selected location',mode:'ground'};status.textContent='';switchMode('ground');
});
new ResizeObserver(queue).observe(stage);
world.addEventListener('webglcontextlost',e=>{e.preventDefault();viewer=null;switchMode('plan');status.textContent='3D context lost. The topographic plan remains usable.'});
$('export-plan').addEventListener('click',()=>{
 const sheet=document.createElement('canvas');plan.render(sheet,null,{width:2400,height:2000},$('show-study').checked);
 sheet.toBlob(blob=>{if(!blob){status.textContent='Could not export plan.';return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='TIPLinks-Routing-Master-Plan-V0.6.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)},'image/png');
});
status.textContent='';
// Open directly on the north-up plan for mark-up. Initialize WebGL only
// when explored, rather than blocking the first map with mesh generation.
switchMode('plan')

// Individual site profiles are based on the same native height sampler as the plan.
const holeSelect=$('study-hole'),profile=$('profile');
for(const r of back){const op=document.createElement('option');op.value=r.n;op.textContent=r.n+' · '+r.name+' · Par '+r.par+' · '+r.yards+' yd';holeSelect.append(op)}
function selectedHole(){return back.find(r=>r.n===+holeSelect.value)||back[0]}
function renderStudy(){
 const route=selectedHole(),r=route.study;
 $('study-intent').textContent=route.intention;
 const pairs=[['Tee → green',r.teeElevation.toFixed(1)+' → '+r.greenElevation.toFixed(1)+' m'],['Native terrain span',r.min.toFixed(1)+'–'+r.max.toFixed(1)+' m'],['Area samples ≥20% grade',r.steepPercent.toFixed(1)+'%'],['Tee / green max sampled grade',r.teePatch.maxGrade.toFixed(1)+'% / '+r.greenPatch.maxGrade.toFixed(1)+'%']];
 for(const [i,l] of r.landing.entries())pairs.push([i?'Lay-up site':'Landing site',l.yards+' yd · '+l.maxGrade.toFixed(1)+'% max grade']);
 pairs.push(['Back / forward reserve',(r.backReserve?r.backReserve.yards+' yd':'Under study')+' / '+(r.forwardReserve?r.forwardReserve.yards+' yd':'Under study')],['Direct link to '+(route.n===18?'Hole 1 area':'Hole '+(route.n+1)),Math.round(connections.find(c=>c.from===r.n).metres)+' m'],['Green westward sea sightline',r.oceanVisible?'Visible on native terrain':'Screened by native terrain']);
 const dl=$('profile-metrics');dl.replaceChildren();for(const [label,value] of pairs){const div=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;div.append(dt,dd);dl.append(div)}
 drawProfile(route);
}
function drawProfile(route){
 const r=route.study,rect=profile.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
 const dpr=Math.min(devicePixelRatio||1,2);profile.width=Math.round(w*dpr);profile.height=Math.round(h*dpr);
 const c=profile.getContext('2d');c.scale(dpr,dpr);c.fillStyle='#f0f1e7';c.fillRect(0,0,w,h);
 const margin=34,right=14,top=16,bottom=27,range=45,last=r.profile.at(-1)[0],X=y=>margin+y/last*(w-margin-right),Y=m=>h-bottom-m/range*(h-bottom-top);
 c.font='11px system-ui';c.textBaseline='middle';c.textAlign='right';
 for(let m=0;m<=40;m+=10){c.strokeStyle='#cdd4c6';c.lineWidth=1;c.beginPath();c.moveTo(margin,Y(m));c.lineTo(w-right,Y(m));c.stroke();c.fillStyle='#496052';c.fillText(m+' m',margin-4,Y(m))}
 c.beginPath();c.moveTo(X(0),Y(0));for(const [y,m] of r.profile)c.lineTo(X(y),Y(m));c.lineTo(X(last),Y(0));c.closePath();c.fillStyle='#a6bd8b70';c.fill();
 c.beginPath();r.profile.forEach(([y,m],i)=>i?c.lineTo(X(y),Y(m)):c.moveTo(X(y),Y(m)));c.strokeStyle='#335f42';c.lineWidth=2;c.stroke();
 const markers=[{yards:0,height:r.teeElevation,label:'T' },...r.landing.map((l,i)=>({...l,label:i?'L2':'L1'})),{yards:last,height:r.greenElevation,label:'G'}];
 for(const p of markers){const x=X(p.yards),y=Y(p.height);c.strokeStyle='#9e824f';c.setLineDash([3,3]);c.beginPath();c.moveTo(x,y);c.lineTo(x,Y(0));c.stroke();c.setLineDash([]);c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fillStyle='#c39b4f';c.fill();c.fillStyle='#193d31';c.font='bold 11px system-ui';c.textAlign='center';c.fillText(p.label,Math.max(margin+4,Math.min(w-right-4,x)),y-10)}
 c.font='11px system-ui';c.fillStyle='#496052';c.textAlign='center';for(const y of [0,Math.round(last/2),Math.round(last)])c.fillText(y+' yd',Math.max(margin+6,Math.min(w-18,X(y))),h-10);
}
holeSelect.addEventListener('change',renderStudy);
new ResizeObserver(()=>drawProfile(selectedHole())).observe(profile);
$('inspect-tee').onclick=()=>{setPreset(viewpoints.find(p=>p.id==='h'+selectedHole().n+'-tee'));stage.scrollIntoView({block:'nearest'})};
$('inspect-green').onclick=()=>{setPreset(viewpoints.find(p=>p.id==='h'+selectedHole().n+'-green'));stage.scrollIntoView({block:'nearest'})};
renderStudy();
