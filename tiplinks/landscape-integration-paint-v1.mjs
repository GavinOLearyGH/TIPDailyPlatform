// An unbroken turf palette across the approach and shelf, with no painted
// concentric collar or raised-ring illusion. The physical surface still owns
// all lie boundaries; this is a presentation adapter for the H2 prototype.
import {paintGroundGame,groundGameColor} from './ground-game-paint-v1.mjs';
import {greenComplexColor} from './green-complex-paint-v2.mjs';
export function paintIntegratedGreen(c,options){
 paintGroundGame(c,options);
 const {shapes,toWorld,greenRing}=options;if(!shapes.green||!greenRing)return;
 const b={minX:Math.floor(Math.min(...greenRing.map(p=>p[0]))-1),maxX:Math.ceil(Math.max(...greenRing.map(p=>p[0]))+1),minZ:Math.floor(Math.min(...greenRing.map(p=>p[1]))-1),maxZ:Math.ceil(Math.max(...greenRing.map(p=>p[1]))+1)};
 const cv=document.createElement('canvas');cv.width=Math.ceil((b.maxX-b.minX)/.6);cv.height=Math.ceil((b.maxZ-b.minZ)/.6);const ctx=cv.getContext('2d'),img=ctx.createImageData(cv.width,cv.height);
 for(let j=0;j<cv.height;j++)for(let i=0;i<cv.width;i++){
  const w=toWorld(b.minX+(i+.5)*(b.maxX-b.minX)/cv.width,b.minZ+(j+.5)*(b.maxZ-b.minZ)/cv.height);
  const green=greenComplexColor(w.x,w.z),short=groundGameColor(w.x,w.z);
  img.data.set([...green.map((n,k)=>Math.round(n*.78+short[k]*.22)),255],4*(j*cv.width+i));
 }
 ctx.putImageData(img,0,0);c.save();c.clip(new Path2D(shapes.green));c.globalAlpha=.97;c.drawImage(cv,b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);c.restore();
}
