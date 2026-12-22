// Course-specific scenic presentation only. No effect on shot camera, aim,
// physics or existing course package. All views share the canonical coastline.
import {flyoverCamera} from '../gameplay/cameras.mjs';
import {shoreAt} from './coastal-landscape-v2.mjs';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const kernel=x=>Math.abs(x)>=1?0:(1-x*x)**2;
// Restrained exterior saddle on the seaward shoulder of the Head. Its
// support is outside playing footprints and fades before the real shoreline.
export function coastalSaddle(view,modules){
 const ground=(x,z)=>{
  const w=view.world(x,z),k=kernel((w.x-271)/25)*kernel((w.z-198)/40); 
  if(!k)return view.ground(x,z);
  let blend=1;
  for(const m of modules){const p=m.fromWorld(w),b=m.sources[0].bounds,d=Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));blend=Math.min(blend,smooth(d/12));if(!blend)return view.ground(x,z)}
  const y=view.ground(x,z),datum=w.y,above=y+datum;
  // Never change the shoreline or cut below the natural above-water band.
  return y-Math.min(1.35*k*blend*smooth((above-3)/9),Math.max(0,above-3));
 };
 return {...view,ground,renderCourse:{...view.renderCourse,ground,renderGround:ground}};
}
export function coastalFlyoverCamera(hole,course,path,progress,aspect,modules){
 const base=flyoverCamera(course,path,progress,aspect);
 if(hole!==5&&hole!==6)return base;
 // Gradual, bounded panoramic glance along the genuine seaward side.
 // Start and end are exactly the established camera; return to the green.
 const w=smooth((progress-.20)/.26)*(1-smooth((progress-.76)/.22));
 if(w===0)return base;
 const m=modules[hole-1],world=m.toWorld(base.eye[0],base.eye[2]),coast=m.fromWorld({x:shoreAt(world.z)-80,z:world.z+20,y:0});
 const eye=[base.eye[0],base.eye[1]+(hole===5?19:8)*w,base.eye[2]];
 const yaw=Math.atan2(base.target[2]-base.eye[2],base.target[0]-base.eye[0]),seaYaw=Math.atan2(coast.z-eye[2],coast.x-eye[0]);
 const turn=Math.atan2(Math.sin(seaYaw-yaw),Math.cos(seaYaw-yaw));
 const nextYaw=yaw+turn*w*(hole===6?.83:.68),reach=Math.hypot(base.target[0]-base.eye[0],base.target[2]-base.eye[2]);
 return {eye,target:[eye[0]+reach*Math.cos(nextYaw),base.target[1]+(hole===5?5:1.5)*w,eye[2]+reach*Math.sin(nextYaw)]};
}
