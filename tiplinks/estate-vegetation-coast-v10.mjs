// Reusable world-space coastline presentation. Uses the existing renderer's
// blue atlas mask and water-layer shader, never changes a course package/lie.
import {coastX,sampleHeight,groundColor,noise} from './estate-expansion-v05.mjs';
import {duneColor} from './estate-vegetation-v10.mjs';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
const corners=b=>[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]];
// The mesh is the canonical 5m triangular field. Locate its actual zero
// crossing, rather than independently drawing a different analytic shoreline.
export function shoreAt(z){
 let l=coastX(z)-40,r=coastX(z)+40;
 for(let i=0;i<21;i++){const m=(l+r)/2;if(sampleHeight(m,z)<0)l=m;else r=m}
 return (l+r)/2;
}
export function coastalMask(owner,bounds,view){
 const w=corners(bounds).map(([x,z])=>owner.toWorld(x,z)),ext={minX:Math.min(...w.map(p=>p.x))-12,minZ:Math.floor(Math.min(...w.map(p=>p.z))/5)*5-10,maxZ:Math.ceil(Math.max(...w.map(p=>p.z))/5)*5+10};
 const shore=[];for(let z=ext.minZ;z<=ext.maxZ;z+=5){
  let x=shoreAt(z);
  if(view){let l=x-45,r=x+45;const height=wx=>{const q=owner.fromWorld({x:wx,y:0,z});return view.ground(q.x,q.z)+owner.spec.transform.translation.y};
   if(height(l)<0&&height(r)>0){for(let i=0;i<20;i++){const m=(l+r)/2;if(height(m)<0)l=m;else r=m}x=(l+r)/2}
  }shore.push([x,z])
 }
 if(ext.minX>Math.max(...shore.map(p=>p[0])))return null;
 const worldRing=[[ext.minX,ext.minZ],...shore,[ext.minX,ext.maxZ]];
 const local=worldRing.map(([x,z])=>owner.fromWorld({x,y:0,z}));
 return {shore,worldRing,path:local.map((p,i)=>(i?'L':'M')+p.x.toFixed(3)+' '+p.z.toFixed(3)).join(' ')+' Z',waterHeight:-owner.spec.transform.translation.y};
}
// Rugged coastal band, aligned to the estate rather than the active hole.
// Keep the actual validated local fields excluded from all scenic paint.
export function coastColor(x,z){
 const d=x-coastX(z);if(d<0||d>79)return null;
 const native=groundColor(x,z).map(v=>Math.round(v*255)),base=duneColor(x,z),rock=smooth((60-d)/42)*(.50+.40*smooth((noise(x+28,z-40,19)+.6)/1.2));
 const stone=[115,113,94].map((v,i)=>v+noise(x,z,8)*11+noise(x+40,z,2.8)*5);
 const t=1-smooth((d-30)/49);
 return native.map((v,i)=>Math.round(base[i]*(1-t)+((1-rock)*v+stone[i]*rock)*t));
}
export function withCoastalLandscape(view,owner,modules){
 const b=view.bounds,mask=coastalMask(owner,b,view);if(!mask)return view;
 const foreground=view.layers.find(l=>l.foreground);
 const prior=foreground.course.paintGroundDetails;
 // Paint only the non-playing exterior. Existing local hole textures retain
 // their exact data and colors, and the sea polygon is added in the water pass.
 function paint(c){
  prior(c);c.save();
  for(const m of modules){
   const clip=new Path2D();clip.rect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);
   corners(m.sources[0].bounds).forEach(([x,z],i)=>{const p=owner.fromWorld(m.toWorld(x,z));i?clip.lineTo(p.x,p.z):clip.moveTo(p.x,p.z)});clip.closePath();c.clip(clip,'evenodd');
  }
  const cv=document.createElement('canvas');cv.width=Math.ceil((b.maxX-b.minX)/3);cv.height=Math.ceil((b.maxZ-b.minZ)/3);
  const ctx=cv.getContext('2d'),img=ctx.createImageData(cv.width,cv.height);
  for(let j=0;j<cv.height;j++)for(let i=0;i<cv.width;i++){
   const x=b.minX+(i+.5)*(b.maxX-b.minX)/cv.width,z=b.minZ+(j+.5)*(b.maxZ-b.minZ)/cv.height,w=owner.toWorld(x,z),rgb=coastColor(w.x,w.z);if(!rgb)continue;
   const p=(j*cv.width+i)*4;img.data.set([...rgb,255],p);
  }
  ctx.putImageData(img,0,0);c.drawImage(cv,b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);c.restore();
 }
 const layers=view.layers.map(l=>l!==foreground?l:{...l,course:{...l.course,shapes:{...l.course.shapes,water:mask.path},palette:{...l.course.palette,water:'#356a7e'},paintGroundDetails:paint}});
 // Rectangular water plane is clipped by the renderer's existing atlas mask.
 // The ground stays exact, so coast is scenery beyond standalone play bounds.
 // Existing water renderer expects an explicit visibleShore/wall array;
 // the natural coast requires no artificial wall geometry.
 return {...view,layers,visibleShore:[],waterLayers:[{course:{waterHeight:mask.waterHeight,waterBounds:b,bounds:b},transform:{a:1,b:0,x:0,z:0}}],coastalMask:mask};
}
