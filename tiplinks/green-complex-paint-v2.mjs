// Shared rendering vocabulary for the new green complexes. No added lies,
// contours, hazards, false shadow shapes or engine changes: use the very same
// paths the provider derives from the validated playable geometry.
import {paintGroundGame} from './ground-game-paint-v1.mjs';
import {linksColor} from './landscape.mjs';
import {noise} from '../terrain/model.mjs';
export function greenComplexColor(wx,wz){
 const base=linksColor('green',wx,wz),fine=noise(wx+510,wz+902,2.8),grain=noise(wx-320,wz-820,.85),dry=noise(wx+312,wz-171,11);
 return base.map((v,i)=>Math.round(Math.max(0,Math.min(255,v+[8,6,2][i]+3.1*fine+2*grain+[4,2,-2][i]*dry))));
}
export function paintGreenComplex(c,options){
 paintGroundGame(c,options);
 const {playBounds:b,shapes,toWorld,greenRing}=options;if(!shapes.green||!greenRing)return;
 const patch={minX:Math.floor(Math.min(...greenRing.map(p=>p[0]))-1),maxX:Math.ceil(Math.max(...greenRing.map(p=>p[0]))+1),minZ:Math.floor(Math.min(...greenRing.map(p=>p[1]))-1),maxZ:Math.ceil(Math.max(...greenRing.map(p=>p[1]))+1)};
 const cv=document.createElement('canvas');cv.width=Math.ceil((patch.maxX-patch.minX)/.60);cv.height=Math.ceil((patch.maxZ-patch.minZ)/.60);
 const ctx=cv.getContext('2d'),img=ctx.createImageData(cv.width,cv.height);
 for(let j=0;j<cv.height;j++)for(let i=0;i<cv.width;i++){
  const x=patch.minX+(i+.5)*(patch.maxX-patch.minX)/cv.width,z=patch.minZ+(j+.5)*(patch.maxZ-patch.minZ)/cv.height,w=toWorld(x,z),rgb=greenComplexColor(w.x,w.z),p=(j*cv.width+i)*4;img.data.set([...rgb,255],p);
 }
 ctx.putImageData(img,0,0);
 // Natural narrow collar tone, clipped to existing short grass. The collar
 // is not a new material or friction region; the irregular fringe and relief
 // themselves determine play.
 const green=new Path2D(shapes.green);c.save();c.clip(new Path2D(shapes.surround));for(const k of ['green','sand','water'])if(shapes[k]){const clip=new Path2D();clip.rect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);clip.addPath(new Path2D(shapes[k]));c.clip(clip,'evenodd')}
 c.lineJoin='round';c.strokeStyle='rgba(67,87,38,.22)';c.lineWidth=2.5;c.stroke(green);c.strokeStyle='rgba(110,130,61,.18)';c.lineWidth=5;c.stroke(green);c.restore();
 c.save();c.clip(green);c.globalAlpha=.96;c.drawImage(cv,patch.minX,patch.minZ,patch.maxX-patch.minX,patch.maxZ-patch.minZ);c.restore();
}
