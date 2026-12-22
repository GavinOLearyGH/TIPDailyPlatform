import {SITE,elevation,sampleHeight,viewpoints,noise} from './model.mjs';
import {study} from './study.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const nx=SITE.width/SITE.step+1,nz=SITE.depth/SITE.step+1;
export function createPlan(){
 const heights=new Float32Array(nx*nz);let min=Infinity,max=-Infinity,land=0,gentle=0;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=i*SITE.step,z=j*SITE.step,h=elevation(x,z);heights[j*nx+i]=h;min=Math.min(min,h);max=Math.max(max,h);
  if(h>0){land++;if(Math.max(Math.abs(elevation(x+5,z)-h),Math.abs(elevation(x,z+5)-h))/5<.10)gentle++}
 }
 const base=document.createElement('canvas');base.width=nx;base.height=nz;
 const ctx=base.getContext('2d'),pixels=ctx.createImageData(nx,nz);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const h=heights[j*nx+i],a=elevation(i*5-5,j*5),b=elevation(i*5,j*5+5),shade=clamp((a-h+b-h)*.025,-.14,.14);
  const t=clamp(h/Math.max(1,max)),c=h<=0?[90+Math.max(0,h+18)*2,145+Math.max(0,h+18)*2,161+Math.max(0,h+18)*1.5]:[210-105*t,205-62*t,154-65*t];
  pixels.data.set([...c.map(x=>clamp(Math.round(x+shade*255),0,255)),255],(j*nx+i)*4);
 }
 ctx.putImageData(pixels,0,0);
 const contours=[];
 for(let level=0;level<=Math.floor(max/5)*5;level+=5){
  const paths=[];
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
   const v=[heights[j*nx+i],heights[j*nx+i+1],heights[(j+1)*nx+i+1],heights[(j+1)*nx+i]];
   const p=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],hits=[];
   for(let a=0;a<4;a++){const b=(a+1)%4;if((v[a]>level)===(v[b]>level))continue;const t=(level-v[a])/(v[b]-v[a]);hits.push([p[a][0]+t*(p[b][0]-p[a][0]),p[a][1]+t*(p[b][1]-p[a][1])])}
   if(hits.length===2)paths.push(hits);
   if(hits.length===4){const center=v.reduce((s,h)=>s+h,0)/4;if((v[0]>level)===(center>level))paths.push([hits[0],hits[1]],[hits[2],hits[3]]);else paths.push([hits[0],hits[3]],[hits[1],hits[2]])}
  }
  contours.push({level,paths});
 }
 let bounds;
 function render(canvas,state){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
  const c=canvas.getContext('2d');c.scale(dpr,dpr);const w=rect.width,h=rect.height;
  const extent={x:100,z:80,w:1200,h:1110};const pad=w<500?12:26,scale=Math.min((w-2*pad)/extent.w,(h-2*pad-50)/extent.h);
  const x0=(w-extent.w*scale)/2-extent.x*scale,z0=(h-extent.h*scale)/2-extent.z*scale;
  bounds={x0,z0,scale,extent};const X=x=>x0+x*scale,Z=z=>z0+z*scale;
  c.fillStyle='#dce6e1';c.fillRect(0,0,w,h);c.drawImage(base,extent.x/5,extent.z/5,extent.w/5,extent.h/5,x0+extent.x*scale,z0+extent.z*scale,extent.w*scale,extent.h*scale);
  c.save();c.beginPath();c.rect(X(extent.x),Z(extent.z),extent.w*scale,extent.h*scale);c.clip();
  for(const {level,paths} of contours){c.beginPath();for(const [a,b] of paths){c.moveTo(X(a[0]*5),Z(a[1]*5));c.lineTo(X(b[0]*5),Z(b[1]*5))}c.strokeStyle=level===0?'#f6f0d7':level%10===0?'#3d5a3a99':'#50654a70';c.lineWidth=level===0?1.4:level%10===0?.9:.5;c.stroke()}
  const labels=[['ATLANTIC',230,790],['HEADLAND',205,390],['BAY',240,535],['INLET',545,1035]];
  c.font=(w<500?'bold 9px':'bold 13px')+' system-ui';c.textAlign='center';c.textBaseline='middle';
  for(const [name,x,z] of labels){const dx=X(x),dy=Z(z);c.lineWidth=3;c.strokeStyle='#e3e8cd';c.strokeText(name,dx,dy);c.fillStyle='#253c32';c.fillText(name,dx,dy)}
  c.save();c.setLineDash([3,3]);c.strokeStyle='#f9f2d3';c.lineWidth=1.4;c.beginPath();let started=false;
  for(let j=0;j<study.shore.length;j++){if(Math.abs(study.shore[j]-study.priorShore[j])<7){started=false;continue}const dx=X(study.priorShore[j]),dy=Z(j*2);if(!started){c.moveTo(dx,dy);started=true}else c.lineTo(dx,dy)}c.stroke();c.restore();
  for(const [n,r] of Object.entries(study.routes)){
   c.beginPath();r.points.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));c.lineWidth=3;c.strokeStyle='#eaf2c5';c.stroke();c.lineWidth=1;c.strokeStyle='#245744';c.stroke();
   for(const [p,tee] of [[r.tee,true],[r.green,false]]){c.beginPath();if(tee)c.rect(X(p[0])-2.7,Z(p[1])-2.7,5.4,5.4);else c.arc(X(p[0]),Z(p[1]),3.8,0,Math.PI*2);c.fillStyle='#f5f1c8';c.fill();c.strokeStyle='#174b39';c.lineWidth=1.2;c.stroke()}
   const q=r.points[Math.floor(r.points.length/2)];c.font='bold '+(w<500?10:13)+'px system-ui';c.textAlign='left';c.lineWidth=3;c.strokeStyle='#183d31';c.strokeText(n+' · '+r.yards+' yd',X(q[0])+6,Z(q[1]));c.fillStyle='#fff7df';c.fillText(n+' · '+r.yards+' yd',X(q[0])+6,Z(q[1]));
  }
  if(state){c.beginPath();c.arc(X(state.x),Z(state.z),6,0,Math.PI*2);c.fillStyle='#cf8d43';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();}
  c.restore();c.strokeStyle='#244333';c.lineWidth=1.2;c.strokeRect(X(extent.x),Z(extent.z),extent.w*scale,extent.h*scale);
  const bar=250*scale,by=Z(extent.z+extent.h)+17;c.fillStyle='#17392e';c.fillRect(X(extent.x),by,bar,3);c.fillRect(X(extent.x),by-3,1,8);c.fillRect(X(extent.x)+bar,by-3,1,8);c.font='11px system-ui';c.textAlign='left';c.fillText('250 m',X(extent.x),by+14);
  c.textAlign='right';c.fillText('Atlantic corridor',X(extent.x+extent.w),by+14);
 }
 function getPoint(canvas,event){if(!bounds)return null;const r=canvas.getBoundingClientRect(),x=(event.clientX-r.left-bounds.x0)/bounds.scale,z=(event.clientY-r.top-bounds.z0)/bounds.scale;return x>=bounds.extent.x&&x<=bounds.extent.x+bounds.extent.w&&z>=bounds.extent.z&&z<=bounds.extent.z+bounds.extent.h?{x,z}:null}
 return {render,getPoint,stats:{min,max,land,gentle,samples:heights.length}};
}
