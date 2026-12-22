import {SITE,elevation,groundColor,routes,connections} from './model.mjs';
const step=5,nx=SITE.width/step+1,nz=SITE.depth/step+1;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function createPlan(){
 const heights=new Float32Array(nx*nz);let min=Infinity,max=-Infinity,land=0;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const h=elevation(i*step,j*step);heights[j*nx+i]=h;min=Math.min(min,h);max=Math.max(max,h);if(h>0)land++;
 }
 const base=document.createElement('canvas');base.width=nx;base.height=nz;
 const ctx=base.getContext('2d'),pixels=ctx.createImageData(nx,nz);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const k=j*nx+i,h=heights[k],x=i*step,z=j*step;
  const dx=(heights[j*nx+Math.min(i+1,nx-1)]-heights[j*nx+Math.max(i-1,0)])/(2*step);
  const dz=(heights[Math.min(j+1,nz-1)*nx+i]-heights[Math.max(j-1,0)*nx+i])/(2*step);
  const shade=clamp(.68+.65*(.48*dx+.52*dz+.7)/Math.hypot(1,dx,dz),.55,1.24);
  const color=h<=0?[.18,.39,.47]:groundColor(x,z,h).map(c=>c*shade);
  pixels.data.set([...color.map(v=>Math.round(clamp(v)*255)),255],k*4);
 }
 ctx.putImageData(pixels,0,0);
 const contours=[];
 for(let level=0;level<=Math.floor(max/5)*5;level+=5){
  const paths=[];
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
   const v=[heights[j*nx+i],heights[j*nx+i+1],heights[(j+1)*nx+i+1],heights[(j+1)*nx+i]],p=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],hits=[];
   for(let a=0;a<4;a++){const b=(a+1)%4;if((v[a]>level)===(v[b]>level))continue;const t=(level-v[a])/(v[b]-v[a]);hits.push([p[a][0]+t*(p[b][0]-p[a][0]),p[a][1]+t*(p[b][1]-p[a][1])])}
   if(hits.length===2)paths.push(hits);if(hits.length===4){const center=v.reduce((s,h)=>s+h,0)/4;if((v[0]>level)===(center>level))paths.push([hits[0],hits[1]],[hits[2],hits[3]]);else paths.push([hits[0],hits[3]],[hits[1],hits[2]])}
  }
  contours.push({level,paths});
 }
 let bounds;
 function render(canvas,state,exportSize,showStudy=false){
  const rect=canvas.getBoundingClientRect(),dpr=exportSize?1:Math.min(devicePixelRatio||1,2),w=exportSize?.width??rect.width,h=exportSize?.height??rect.height;
  if(!w||!h)return;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  const c=canvas.getContext('2d');c.scale(dpr,dpr);
  const unit=exportSize?2.5:1,pad=16*unit,top=(exportSize?65:48)*unit,bottom=48*unit,scale=Math.min((w-2*pad)/SITE.width,(h-top-bottom)/SITE.depth),x0=(w-SITE.width*scale)/2,z0=top+(h-top-bottom-SITE.depth*scale)/2;
  if(!exportSize)bounds={x0,z0,scale};const X=x=>x0+x*scale,Z=z=>z0+z*scale;
  c.fillStyle='#e9e8dd';c.fillRect(0,0,w,h);
  c.drawImage(base,X(0),Z(0),SITE.width*scale,SITE.depth*scale);
  c.save();c.beginPath();c.rect(X(0),Z(0),SITE.width*scale,SITE.depth*scale);c.clip();
  // Planning envelopes are translucent gold, not turf or course geometry.
  for(const r of routes.filter(r=>r.status==='proposed')){
   c.beginPath();r.points.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));
   c.lineCap='round';c.lineJoin='round';c.lineWidth=r.width*scale;c.strokeStyle='#f8d68d35';c.stroke();
   c.lineWidth=Math.max(1, r.width*scale-1.7*unit);c.strokeStyle='#b992592c';c.stroke();c.lineCap='butt';c.lineJoin='miter';
  }
  const colors={fairway:'#96ad61',surround:'#aabe78',tee:'#b6c780',green:'#c0d58a',sand:'#e3ce9c'};
  for(const r of routes.filter(r=>r.status==='built'))for(const [key,col] of Object.entries(colors))for(const ring of r.surfaces[key]??[]){
   c.beginPath();ring.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));c.closePath();c.fillStyle=col+'c9';c.fill();c.strokeStyle=col;c.lineWidth=.35*unit;c.stroke();
  }
  for(const {level,paths} of contours){c.beginPath();for(const [a,b] of paths){c.moveTo(X(a[0]*step),Z(a[1]*step));c.lineTo(X(b[0]*step),Z(b[1]*step))}c.strokeStyle=level===0?'#c3e4d9':level%10===0?'#f3f2d6a0':'#e8eed34a';c.lineWidth=(level===0?1.1:level%10===0?.65:.4)*unit;c.stroke()}
  for(let x=0;x<=SITE.width;x+=250){c.beginPath();c.moveTo(X(x),Z(0));c.lineTo(X(x),Z(SITE.depth));c.strokeStyle='#ffffff26';c.lineWidth=.6*unit;c.stroke()}
  for(let z=0;z<=SITE.depth;z+=250){c.beginPath();c.moveTo(X(0),Z(z));c.lineTo(X(SITE.width),Z(z));c.strokeStyle='#ffffff26';c.stroke()}
  // Prior study boundary helps orient the extension; it is not a hazard.
  c.save();c.setLineDash([7*unit,5*unit]);c.strokeStyle='#eff2d69a';c.lineWidth=.6*unit;c.beginPath();c.moveTo(X(0),Z(1550));c.lineTo(X(SITE.width),Z(1550));c.stroke();c.restore();
  if(showStudy){
   c.save();c.strokeStyle='#dbe8e6';c.lineWidth=1.15*unit;c.setLineDash([2*unit,4*unit]);
   for(const link of connections){const [a,b]=link.points;c.beginPath();c.moveTo(X(a[0]),Z(a[1]));c.lineTo(X(b[0]),Z(b[1]));c.stroke()}
   c.restore();
  }
  for(const r of routes){
   const proposed=r.status==='proposed',color=proposed?'#ffd185':'#eef6cb';
   c.beginPath();r.points.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));
   c.setLineDash(proposed?[5*unit,3*unit]:[]);c.lineWidth=(proposed?3:1.6)*unit;c.strokeStyle='#223a30';c.stroke();c.lineWidth=(proposed?1.6:.75)*unit;c.strokeStyle=color;c.stroke();c.setLineDash([]);
   if(showStudy&&proposed){
    for(const p of r.study.landing){c.beginPath();c.arc(X(p.point[0]),Z(p.point[1]),3.5*unit,0,Math.PI*2);c.strokeStyle='#f9e1a3';c.lineWidth=1.6*unit;c.stroke()}
    for(const p of [r.study.backReserve,r.study.forwardReserve])if(p){const x=X(p.point[0]),z=Z(p.point[1]);c.beginPath();c.moveTo(x,z-3*unit);c.lineTo(x+3*unit,z);c.lineTo(x,z+3*unit);c.lineTo(x-3*unit,z);c.closePath();c.fillStyle='#d9e3d9';c.fill();c.lineWidth=.7*unit;c.strokeStyle='#243b35';c.stroke()}
   }
   // Square tee, round green, arrow at midpoint of longest segment.
   for(const [p,tee] of [[r.tee,true],[r.green,false]]){c.beginPath();if(tee)c.rect(X(p[0])-2.2*unit,Z(p[1])-2.2*unit,4.4*unit,4.4*unit);else c.arc(X(p[0]),Z(p[1]),2.8*unit,0,Math.PI*2);c.fillStyle=proposed?'#263e32':color;c.fill();c.strokeStyle=proposed?color:'#244837';c.lineWidth=unit;c.stroke()}
   const segments=r.points.slice(1).map((p,i)=>[r.points[i],p]).sort(([a,b],[c,d])=>Math.hypot(d[0]-c[0],d[1]-c[1])-Math.hypot(b[0]-a[0],b[1]-a[1]));
   const [a,b]=segments[0],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   c.save();c.translate(X(mx),Z(mz));c.rotate(angle);c.beginPath();c.moveTo(4*unit,0);c.lineTo(-3*unit,-3*unit);c.lineTo(-3*unit,3*unit);c.closePath();c.fillStyle=color;c.fill();c.restore();
   const fx=X(mx)-Math.sin(angle)*9*unit,fy=Z(mz)+Math.cos(angle)*9*unit;
   c.font='bold '+(exportSize?22:10)+'px system-ui';c.textAlign='center';c.textBaseline='middle';const label=exportSize?r.n+' · '+r.yards+' yd':String(r.n);
   const tw=c.measureText(label).width+8*unit,th=15*unit; c.fillStyle='#183c32';c.fillRect(fx-tw/2,fy-th/2,tw,th);c.strokeStyle=color;c.lineWidth=.65*unit;c.strokeRect(fx-tw/2,fy-th/2,tw,th);c.fillStyle=color;c.fillText(label,fx,fy);
  }
  // Labels describe landforms, not additional constructed course features.
  function feature(t,x,z){c.save();c.font='bold '+(exportSize?20:9)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=2.8*unit;c.strokeStyle='#244333';c.strokeText(t,X(x),Z(z));c.fillStyle='#f8f2cf';c.fillText(t,X(x),Z(z));c.restore()}
  feature('GREAT INLAND RIDGE',935,600);feature('SOUTHERN HEADLAND',480,1705);
  if(state){c.beginPath();c.arc(X(state.x),Z(state.z),4*unit,0,Math.PI*2);c.fillStyle='#fff';c.fill();c.strokeStyle='#9a5b24';c.lineWidth=2*unit;c.stroke()}
  c.restore();c.strokeStyle='#244333';c.lineWidth=unit;c.strokeRect(X(0),Z(0),SITE.width*scale,SITE.depth*scale);
  c.textAlign='left';c.textBaseline='middle';c.font=(exportSize?'bold 35px':'bold 11px')+' system-ui';c.fillStyle='#17392e';
  if(exportSize)c.fillText('TIPLINKS · ROUTING MASTER PLAN V0.6',X(0),39*unit);
  c.font=(exportSize?'20px':'9px')+' system-ui';
  const y=Z(SITE.depth)+14*unit;
  c.fillRect(X(0),y,250*scale,2*unit);c.fillText('250 m',X(0),y+10*unit);
  c.textAlign='right';c.fillText('N ↑  ·  5 m contours',X(SITE.width),y+10*unit);
  if(exportSize){c.textAlign='left';c.fillText('1–9 playable · 10–18 provisional corridors · '+routes.reduce((s,r)=>s+r.yards,0).toLocaleString('en-US')+' yd provisional total · '+(showStudy?'dotted links · circles: landing sites · diamonds: tee reserves':'dashed white: former estate edge'),X(0),Z(SITE.depth)+37*unit)}
 }
 function getPoint(canvas,event){if(!bounds)return null;const r=canvas.getBoundingClientRect(),x=(event.clientX-r.left-bounds.x0)/bounds.scale,z=(event.clientY-r.top-bounds.z0)/bounds.scale;return x>=0&&x<=SITE.width&&z>=0&&z<=SITE.depth?{x,z}:null}
 return {render,getPoint,stats:{min,max,land,samples:heights.length}};
}
