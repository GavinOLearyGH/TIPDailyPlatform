// TIPLinks-only visual overlay: the pinned 0.1.0 engine draws the same white
// pennants, posts and cups. Project the TIPCore outline crest onto their fabric.
// No engine shader, flag geometry, course metadata, or collision changes.
export const SHIELD_PATH='M3 2.5 Q7.5 5.2 12 2.5 Q16.5 5.2 21 2.5 V13 C21 17.8 18.3 20.2 12 24 C5.7 20.2 3 17.8 3 13 Z';
export function flagMarkPoints(camera,pin,ground,neighbor=false){
 const dx=camera.target[0]-camera.eye[0],dz=camera.target[2]-camera.eye[2],n=Math.hypot(dx,dz);if(n<1e-8)return null;
 if(Math.hypot(pin.x-camera.eye[0],pin.z-camera.eye[2])>695)return null;
 const base=ground(pin.x,pin.z),right=[-dz/n,dx/n],width=neighbor?.78:.75;
 const point=(u,v)=>({x:pin.x+right[0]*u*width,z:pin.z+right[1]*u*width,y:base+v});
 // 24×26 mark, confined to the widest portion of the triangular fabric.
 return {origin:point(.08,1.805),right:point(.40,1.805),bottom:point(.08,1.545),centre:point(.24,1.675)};
}
export function mountFlagIdentity(canvas,scene){
 const overlay=document.createElement('canvas');overlay.className='tiplinks-flag-identity';overlay.setAttribute('aria-hidden','true');
 Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});canvas.after(overlay);
 const ctx=overlay.getContext('2d'),shield=new Path2D(SHIELD_PATH);
 function hide(){overlay.hidden=true;canvas.dataset.tipFlagMarks='0'}
 function draw(renderer,camera,pin,ball){
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);if(!w||!h){hide();return}
  overlay.hidden=false;const W=Math.round(w*dpr),H=Math.round(h*dpr);if(overlay.width!==W)overlay.width=W;if(overlay.height!==H)overlay.height=H;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);let count=0;
  for(const [i,p] of [pin,...scene.flags].entries()){
   const q=flagMarkPoints(camera,p,scene.ground,i>0);if(!q)continue;
   const a=renderer.project(q.origin),b=renderer.project(q.right),c=renderer.project(q.bottom),mid=renderer.projectVisible(q.centre);if(!a||!b||!c||!mid||mid.x<0||mid.x>w||mid.y<0||mid.y>h)continue;
   const sx=Math.hypot(b.x-a.x,b.y-a.y),sy=Math.hypot(c.x-a.x,c.y-a.y);if(Math.min(sx,sy)*dpr<2.5)continue;
   // A flying ball can briefly cross the pennant; do not draw over it.
   if(ball?.mode==='air'){const b=renderer.project(ball);if(b&&Math.hypot(b.x-mid.x,b.y-mid.y)<Math.max(sx,sy)+8)continue}
   ctx.setTransform((b.x-a.x)/24*dpr,(b.y-a.y)/24*dpr,(c.x-a.x)/26*dpr,(c.y-a.y)/26*dpr,a.x*dpr,a.y*dpr);
   ctx.strokeStyle='#2f7545';ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.stroke(shield);count++;
  }
  canvas.dataset.tipFlagMarks=String(count);
 }
 return {draw,hide,dispose:()=>overlay.remove()};
}
