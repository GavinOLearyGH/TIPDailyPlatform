// Presentation only: use the physical bunker faces and warm sand; no invented
// hazard, false contour, altered camera or friction. Paint the five new packages using their admitted physical geometry.
import {paintIntegratedGreen} from './landscape-integration-paint-v1.mjs';
import {bunkerFrames} from './opening-six-landforms-v1.mjs';
import {contains,edgeDistance,slopeAt,groundAt} from '../construction/geometry.mjs';
import {linksColor} from './landscape.mjs';
const clamp=(v)=>Math.max(0,Math.min(1,v));
export function paintOpeningSix(c,opts,src,g){
 paintIntegratedGreen(c,opts);
 if(!opts.shapes.sand)return;
 const pots=bunkerFrames(src,g);
 for(const {ring,c:center,dir} of pots){
  const minX=Math.floor(Math.min(...ring.map(p=>p[0]))),minZ=Math.floor(Math.min(...ring.map(p=>p[1]))),maxX=Math.ceil(Math.max(...ring.map(p=>p[0]))),maxZ=Math.ceil(Math.max(...ring.map(p=>p[1])));
  const cv=document.createElement('canvas');cv.width=Math.ceil((maxX-minX)/.36);cv.height=Math.ceil((maxZ-minZ)/.36);const ctx=cv.getContext('2d'),img=ctx.createImageData(cv.width,cv.height);
  for(let j=0;j<cv.height;j++)for(let i=0;i<cv.width;i++){
   const x=minX+(i+.5)*(maxX-minX)/cv.width,z=minZ+(j+.5)*(maxZ-minZ)/cv.height,q=[x,z],w=opts.toWorld(x,z);
   if(!contains(q,ring))continue;
   const dx=x-center[0],dz=z-center[1],front=clamp(.4+.9*(dx*dir[0]+dz*dir[1])/Math.max(1,Math.hypot(dx,dz)));
   const grade=slopeAt(g,x,z,.7),edge=edgeDistance(q,ring),rise=groundAt(g,x,z)-groundAt(g,x-dir[0]*.7,z-dir[1]*.7);
   const face=front*clamp((grade-.13)/.35)*clamp(rise/.32)*clamp((3.4-edge)/2.5);
   const rgb=linksColor('sand',w.x,w.z).map((v,k)=>Math.round(v*(1-.37*face)+[6,5,2][k]*(1-face)));
   img.data.set([...rgb,255],4*(j*cv.width+i));
  }
  ctx.putImageData(img,0,0);c.save();c.clip(new Path2D(opts.shapes.sand));c.globalAlpha=.76;c.drawImage(cv,minX,minZ,maxX-minX,maxZ-minZ);c.restore();
 }
}
