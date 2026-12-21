// Original, deterministic links-landscape vocabulary for TIPDaily Platform.
// All dimensions are metres. These textures and vegetation are presentation only.
// Terrain sculpting belongs to the supplied hole geometry, not this module.
import {noise} from '../terrain/model.mjs';
import {contains,edgeDistance} from '../construction/geometry.mjs';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const rng=(x,z,seed=0)=>{let n=Math.imul(x+seed*713,374761393)+Math.imul(z-seed*233,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
const playing=['fairway','surround','tee','green','sand','water'];
// Spatially coarse rings: avoid walking all polygons for every grass seed.
export function surfaceEdges(surfaces){
 const rings=playing.flatMap(k=>(surfaces[k]??[]).map(r=>({r,k,minX:Math.min(...r.map(p=>p[0])),maxX:Math.max(...r.map(p=>p[0])),minZ:Math.min(...r.map(p=>p[1])),maxZ:Math.max(...r.map(p=>p[1]))})));
 return (x,z,limit=18)=>{
  let d=limit;
  for(const {r,minX,maxX,minZ,maxZ} of rings){
   if(Math.max(minX-x,x-maxX,minZ-z,z-maxZ)>d)continue;
   if(x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ&&contains([x,z],r))return 0;
   d=Math.min(d,edgeDistance([x,z],r));
  }
  return d;
 }
}
// Shared palette: gentle short grass, olive rough, ochre marram, cool fescue.
// The broad field is world aligned so future corridors do not paint new islands.
export function linksColor(kind,wx,wz){
 const broad=noise(wx+113,wz-92,34),patch=noise(wx-510,wz+780,12),fine=noise(wx+190,wz+83,3.1);
 const vein=noise(wx+725,wz-302,65),grain=noise(wx-717,wz+212,1.15);
 const mixField=smooth((broad+.42*patch+.32*vein+.35)/1.15);
 let c;
 if(kind==='rough'){
  const green=blend([77,96,46],[112,121,62],smooth((patch+.65)/1.3));
  c=blend(green,[155,143,75],mixField*.78);
  c=blend(c,[74,82,41],smooth((-vein-.2)/.55)*.30);
 }else if(kind==='sand'){
  c=blend([185,154,99],[226,203,153],smooth((patch+.45*broad+.7)/1.45));
 }else {
  const tones={fairway:[[111,137,63],[149,163,78]],tee:[[118,143,69],[149,167,83]],surround:[[114,136,64],[150,163,82]],green:[[139,162,79],[164,181,103]]};
  const [a,b]=tones[kind]??tones.fairway;
  c=blend(a,b,smooth((broad+.5*patch+.55)/1.2));
 }
 const amplitude=kind==='rough'?10:kind==='sand'?5:3.2,variation=amplitude*(fine+.38*grain);
 return c.map((v,i)=>Math.round(clamp(v+variation*(i===2?.68:1),0,255)));
}
// Dense but bounded, irregular drifts; preserve clean strike surfaces, including
// a clearance for the pinned six-blade mesh's bent tips. No collision objects.
export function nativeGrass({bounds,surfaces,toWorld,budget=7500}){
 const clear=surfaceEdges(surfaces),out=[],step=1.12;
 for(let ix=0;ix<Math.ceil((bounds.maxX-bounds.minX-4)/step);ix++)for(let iz=0;iz<Math.ceil((bounds.maxZ-bounds.minZ-4)/step);iz++){
  const x=bounds.minX+2+(ix+rng(ix,iz,1)*.88)*step,z=bounds.minZ+2+(iz+rng(ix,iz,2)*.88)*step;
  if(x>bounds.maxX-1.6||z>bounds.maxZ-1.6)continue;
  const d=clear(x,z,18);if(d<1.45)continue;
  // Preserve a legible tee/collar and the short open route before fairway starts.
  if(x>-11&&x<30&&Math.abs(z)<11)continue;
  const w=toWorld(x,z),drift=noise(w.x+817,w.z-506,15),large=noise(w.x-315,w.z+338,41);
  const fringe=smooth((d-1.45)/5),density=clamp(.16+.43*smooth((drift+.32)/.95)+.28*smooth((large+.3)/.9));
  if(rng(ix,iz,3)>density*(.44+.56*fringe))continue;
  const dry=smooth((noise(w.x+725,w.z-302,30)+.4*drift+.35)/1.1);
  const variation=rng(ix,iz,4),height=(.20+.43*variation+.12*dry)*(.53+.47*fringe);
  const radius=(.20+.34*rng(ix,iz,5))*(.65+.35*fringe);
  const color=blend([.39,.48,.24],[.76,.68,.39],dry);
  out.push({x,z,height,radius,color:color.map((v,i)=>clamp(v+(.07*(rng(ix,iz,6)-.5))*(i===2?.65:1)))});
 }
 // Deterministic stratified thinning if a wider future hole exceeds the cap.
 if(out.length<=budget)return out;
 return Array.from({length:budget},(_,i)=>out[Math.floor(i*out.length/budget)]);
}
// Existing atlas paint hook: world-coordinate procedural colour with smooth
// transitions at the same polygons used for play; no material or lie changes.
function texture(kind,b,step,toWorld){
 const cv=document.createElement('canvas');cv.width=Math.ceil((b.maxX-b.minX)/step);cv.height=Math.ceil((b.maxZ-b.minZ)/step);
 const c=cv.getContext('2d'),img=c.createImageData(cv.width,cv.height);
 for(let j=0;j<cv.height;j++)for(let i=0;i<cv.width;i++){
  const x=b.minX+(i+.5)*(b.maxX-b.minX)/cv.width,z=b.minZ+(j+.5)*(b.maxZ-b.minZ)/cv.height,w=toWorld(x,z),rgb=linksColor(kind,w.x,w.z),p=(j*cv.width+i)*4;
  img.data[p]=rgb[0];img.data[p+1]=rgb[1];img.data[p+2]=rgb[2];img.data[p+3]=255;
 }
 c.putImageData(img,0,0);return cv;
}
function clipOutside(c,shape,b){
 if(!shape)return;
 const p=new Path2D();p.rect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);p.addPath(new Path2D(shape));c.clip(p,'evenodd');
}
export function paintLinksGround(c,{viewBounds,playBounds,shapes,toWorld,tufts}){
 const vb=viewBounds,b=playBounds;
 const draw=(kind,box,step,alpha=1)=>{
  c.globalAlpha=alpha;c.drawImage(texture(kind,box,step,toWorld),box.minX,box.minZ,box.maxX-box.minX,box.maxZ-box.minZ);c.globalAlpha=1;
 };
 c.save();
 // Sequential exclusion avoids parity holes where fairway/apron overlap.
 for(const k of playing)clipOutside(c,shapes[k],vb);
 draw('rough',vb,3);draw('rough',b,.65);
 // A restrained first-cut tonal transition outside the fairway. It is still
 // rough, not an extra lie; don't blur a hazard or the actual green edge.
 if(shapes.fairway){const cut=new Path2D(shapes.fairway);c.lineJoin='round';c.strokeStyle='rgba(131,151,70,.27)';c.lineWidth=3.4;c.stroke(cut);c.strokeStyle='rgba(143,159,76,.14)';c.lineWidth=1.4;c.stroke(cut)}
 // Soft contact shadows make dense native grass drifts read as texture rather
 // than floating bright spikes. They are restrained and never cover short turf.
 c.fillStyle='rgba(38,48,23,.18)';c.beginPath();
 for(const t of tufts){c.moveTo(t.x+t.radius*.85,t.z);c.ellipse(t.x+.13,t.z+.08,t.radius*.94,t.radius*.57,.32,0,2*Math.PI)}
 c.fill();c.restore();
 // Short grass remains legible without the hard, wide reference mowing bands.
 for(const [kind,alpha] of [['fairway',.83],['surround',.88],['tee',.88],['green',.76],['sand',.37]]){
  if(!shapes[kind])continue;
  c.save();c.clip(new Path2D(shapes[kind]));
  const priorities={fairway:['surround','tee','green','sand'],surround:['tee','green','sand'],tee:['sand'],green:[],sand:[]};
  for(const k of priorities[kind])clipOutside(c,shapes[k],vb);
  draw(kind,b,.68,alpha);c.restore();
 }
}
