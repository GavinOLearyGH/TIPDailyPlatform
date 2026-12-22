// TIPLinks presentation-only map adapter. Equal horizontal/vertical metres per
// pixel without modifying the sealed engine's map, gameplay, or geometry.
import {ShotHUD} from '../engine/releases/0.1.0/index.mjs';
const PAD=12, scratch=new WeakMap();
export function fitPlanFrame(width,height,bounds){
 const across=bounds.maxZ-bounds.minZ,along=bounds.maxX-bounds.minX;
 const scale=Math.min((width-PAD*2)/across,(height-PAD*2)/along);
 if(!(scale>0))return null;
 const w=Math.min(width,Math.max(PAD*2+1,Math.round(across*scale+PAD*2)));
 const h=Math.min(height,Math.max(PAD*2+1,Math.round(along*scale+PAD*2)));
 return {x:Math.floor((width-w)/2),y:Math.floor((height-h)/2),width:w,height:h,scaleX:(w-PAD*2)/across,scaleY:(h-PAD*2)/along};
}
export function drawProportionalShotMap(canvas,atlas,course,options){
 // Use the actual element aspect, including the compact rail, fullscreen,
 // and landscape orientation. At least 2x resolution keeps HUD markers legible.
 const dpr=Math.max(2,Math.min(3,globalThis.devicePixelRatio||1));
 const width=Math.max(1,Math.round(canvas.clientWidth*dpr)),height=Math.max(1,Math.round(canvas.clientHeight*dpr));
 if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
 const ctx=canvas.getContext('2d'),frame=fitPlanFrame(width,height,course.bounds);
 ctx.clearRect(0,0,width,height);ctx.fillStyle='#344b36';ctx.fillRect(0,0,width,height);
 if(!frame)return;
 let map=scratch.get(canvas);if(!map){map=document.createElement('canvas');scratch.set(canvas,map)}
 if(map.width!==frame.width)map.width=frame.width;if(map.height!==frame.height)map.height=frame.height;
 // Reuse the engine's original map ink, features, ball, aiming and trail.
 ctx.fillStyle=course.palette.rough;ctx.fillRect(frame.x,frame.y,frame.width,frame.height);
 ShotHUD.drawShotMap(map,atlas,course,options);ctx.drawImage(map,frame.x,frame.y);
 canvas.dataset.planScaleX=String(frame.scaleX);canvas.dataset.planScaleY=String(frame.scaleY);
 canvas.dataset.planFrame=[frame.x,frame.y,frame.width,frame.height].join(',');
}
