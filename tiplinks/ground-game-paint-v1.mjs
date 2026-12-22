// Presentation only. Keep the same playable polygons and use the pinned
// renderer's existing real terrain lighting. Opaque, world-aligned short-turf
// texture largely suppresses the generic broad mowing bands underneath.
import {paintLinksGround,linksColor} from './landscape.mjs';
import {noise} from '../terrain/model.mjs';
export function groundGameColor(wx,wz){
 const base=linksColor('fairway',wx,wz);
 const broad=noise(wx+314,wz-251,44),fine=noise(wx-185,wz+533,6.5);
 // Wind-exposed warm/cool patches, no repeating cross-hatching.
 const dry=Math.max(0,Math.min(1,.45+.65*broad));
 return base.map((v,i)=>Math.round(Math.max(0,Math.min(255,v+[12,5,-5][i]*dry+4*fine))));
}
export function paintGroundGame(c,options){
 paintLinksGround(c,options);
 const {playBounds:b,shapes,toWorld}=options;if(!shapes.fairway)return;
 const cv=document.createElement('canvas');cv.width=Math.ceil((b.maxX-b.minX)/.65);cv.height=Math.ceil((b.maxZ-b.minZ)/.65);
 const ctx=cv.getContext('2d'),img=ctx.createImageData(cv.width,cv.height);
 for(let j=0;j<cv.height;j++)for(let i=0;i<cv.width;i++){
  const x=b.minX+(i+.5)*(b.maxX-b.minX)/cv.width,z=b.minZ+(j+.5)*(b.maxZ-b.minZ)/cv.height,w=toWorld(x,z),rgb=groundGameColor(w.x,w.z),k=(j*cv.width+i)*4;
  img.data.set([...rgb,255],k);
 }
 ctx.putImageData(img,0,0);
 c.save();c.clip(new Path2D(shapes.fairway));
 for(const k of ['surround','tee','green','sand','water']){
  if(!shapes[k])continue;
  const path=new Path2D();path.rect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);path.addPath(new Path2D(shapes[k]));c.clip(path,'evenodd');
 }
 c.globalAlpha=.97;c.drawImage(cv,b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);c.restore();
}
