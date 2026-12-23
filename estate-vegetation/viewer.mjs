import {SITE,elevation,sampleHeight,groundColor,coastX,visualMaterial,noise,plantsInBox} from './model.mjs';
import {shrubLobes,rng} from '../tiplinks/estate-vegetation-v10.mjs';
const rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function normalize(v){const a=Math.hypot(...v);return v.map(x=>x/a)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function viewMatrix(eye,target){
 const z=normalize(eye.map((v,i)=>v-target[i])),x=normalize(cross([0,1,0],z)),y=cross(z,x);
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
function perspective(fov,aspect,near,far){
 const f=1/Math.tan(fov/2),d=near-far;
 return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/d,-1,0,0,2*far*near/d,0]);
}
const vert=`
attribute vec3 aPosition,aNormal,aColor;
attribute float aWater;
uniform mat4 uView,uProjection;
varying vec3 vWorld,vColor,vNormal;
varying float vWater,vDistance;
void main(){
 vec4 view=uView*vec4(aPosition,1.);
 vWorld=aPosition;vColor=aColor;vNormal=aNormal;vWater=aWater;vDistance=-view.z;
 gl_Position=uProjection*view;
}`;
const frag=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vWorld,vColor,vNormal;
varying float vWater,vDistance;
uniform float uGround;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.,1.)),f.x),f.y);}
void main(){
 vec3 normal=normalize(vNormal);
 float light=.52+.60*max(0.,dot(normal,normalize(vec3(-.60,.55,-.38))));
 float detail=((n(vWorld.xz*.22)-.5)*.055+(n(vWorld.xz*1.4)-.5)*.035)*(1.-smoothstep(100.,1200.,vDistance));
 vec3 col=vColor*light+detail;
 if(vWater>.97){
  float ripples=sin(vWorld.x*.13+vWorld.z*.04+3.*n(vWorld.xz*.048))*.013;
  col=vColor+detail*.45+ripples;
 }
 vec3 haze=vec3(.66,.76,.78);
 float fog=smoothstep(mix(2200.,850.,uGround),mix(9200.,8000.,uGround),vDistance);
 // Natural atmosphere merges the outer land mesh into the sky rather than
 // revealing its rectangular visual boundary. The study itself stays opaque.
 float edge=max(smoothstep(6200.,8000.,vWorld.x),max(smoothstep(5600.,8050.,vWorld.z),1.-smoothstep(-6500.,-4400.,vWorld.z)));
 float alpha=vWater>.97?1.:1.-edge;
 gl_FragColor=vec4(mix(col,haze,max(fog,edge))*alpha,alpha);
}`;
export function createViewer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL is unavailable; use the topographic plan.');
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 const loc={};for(const name of ['aPosition','aNormal','aColor','aWater']){loc[name]=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc[name])}
 for(const name of ['uView','uProjection','uGround'])loc[name]=gl.getUniformLocation(program,name);
 const patches=[];
 function patch(x0,z0,w,d,s=SITE.step,edgeBlend=false){
  const cols=w/s+1,rows=d/s+1,data=new Float32Array(cols*rows*10),idx=new Uint16Array((cols-1)*(rows-1)*6);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=x0+i*s,z=z0+j*s;
   const h=elevation(x,z);let surface=Math.max(0,h);
   // Match the coarse apron along the outer fine-mesh edge, more than 500 m
   // outside the actual terrain study. This is a visual LOD transition only.
   if(edgeBlend&&(x===-500||x===2500)){const a=Math.floor(z/50)*50,t=(z-a)/50;surface=Math.max(0,elevation(x,a))*(1-t)+Math.max(0,elevation(x,a+50))*t}
   if(edgeBlend&&(z===-500||z===2300)){const a=Math.floor(x/50)*50,t=(x-a)/50;surface=Math.max(0,elevation(a,z))*(1-t)+Math.max(0,elevation(a+50,z))*t}
   const water=h<=0,dist=x-coastX(z);
   let color=groundColor(x,z,h),normal=[0,1,0];
   if(water){
    const shallow=clamp(1+dist/80,0,1),foam=clamp(1-Math.abs(dist+4)/8,0,1)*.54;
    color=[.115+.10*shallow,.29+.16*shallow,.35+.10*shallow].map((c,i)=>c*(1-foam)+[.76,.83,.78][i]*foam);
   }else normal=normalize([elevation(x-2,z)-elevation(x+2,z),4,elevation(x,z-2)-elevation(x,z+2)]);
   data.set([x,surface,z,...normal,...color,water?1:0],(j*cols+i)*10);
  }
  let k=0;
  for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){const a=j*cols+i,b=a+1,c=a+cols,e=c+1;idx.set([a,c,e,a,e,b],k);k+=6;}
  uploadPatch(data,idx,x0,z0,w,d);
 }
 function uploadPatch(data,idx,x0,z0,w,d){
  const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
  patches.push({vb,ib,count:idx.length,cx:x0+w/2,cz:z0+d/2,r:Math.hypot(w,d)/2});
 }
 // World-aligned lower-density vegetation; exactly the same candidate cells
 // and ecological palette as the playable scene. Low mesh budget per patch.
 function scrubPatch(x0,z0,w,d){
  let data=[],ix=[];
  const flush=()=>{if(ix.length)uploadPatch(new Float32Array(data),new Uint16Array(ix),x0,z0,w,d);data=[];ix=[]};
  const push=(x,y,z,norm,c)=>data.push(x,y,z,...norm,...c,0);
  for(const p of plantsInBox({minX:x0,maxX:x0+w,minZ:z0,maxZ:z0+d})){
   if(data.length/10>58000)flush();
   if(p.kind!=='gorse'){
    for(let k=0;k<6;k++){
     const a=rng(p.i,p.j,17)*6.28+k*2.399,dx=Math.cos(a),dz=Math.sin(a),r=p.radius*(.21+.13*k),x=p.x+dx*r,z=p.z+dz*r,y=sampleHeight(x,z)-.015,width=.105*p.radius,bend=p.radius*(.5+.1*k),tip=p.height*(.68+.064*k),off=data.length/10,c=p.color.map(v=>v*(.9+.042*k));
     push(x-dz*width,y,z+dx*width,[0,1,0],c);push(x+dz*width,y,z-dx*width,[0,1,0],c);push(x+dx*bend,y+tip,z+dz*bend,[0,1,0],c);ix.push(off,off+1,off+2);
    }
    continue;
   }
   for(const lobe of shrubLobes(p)){
    const px=lobe.x,pz=lobe.z,y=sampleHeight(px,pz),h=lobe.height,r=h*.52,n=7,off=data.length/10;
    for(let ring=0;ring<2;ring++)for(let k=0;k<n;k++){
     const a=2*Math.PI*k/n,rr=r*(ring===0?1:.75),xx=px+Math.cos(a)*rr,zz=pz+Math.sin(a)*rr;
     push(xx,sampleHeight(xx,zz)+h*(ring===0?.12:.60),zz,normalize([Math.cos(a),ring===0?.32:.85,Math.sin(a)]),lobe.color.map(c=>c*(ring===0?.85:1.05)));
    }
    const top=off+2*n;push(px,y+h,pz,[0,1,0],lobe.color);
    for(let k=0;k<n;k++){const a=off+k,b=off+(k+1)%n;ix.push(a,b,b+n,a,b+n,a+n,top,a+n,b+n)}
   }
  }
  flush();
 }
 // 5 m mesh across the whole estate and a 500 m natural apron. Shared edges
 // use identical global sampling. The rendered apron is not part of the estate.
 for(let z=-500;z<2300;z+=500)for(let x=-500;x<2500;x+=500)patch(x,z,500,Math.min(500,2300-z),SITE.step,true);
 // Coarse continuous natural surroundings fade into the horizon. Neither
 // apron enters the canonical study or any future course package.
 for(let z=-6500;z<8050;){
  const depth=Math.min(1000,z<-500?-500-z:z<2300?2300-z:8050-z);
  for(let x=-500;x<8000;){
   const width=Math.min(1000,x<2500?2500-x:8000-x);
   if(x>=2500||z<-500||z>=2300)patch(x,z,width,depth,50);
   x+=width;
  }
  z+=depth;
 }
 for(let z=0;z<SITE.depth;z+=500)for(let x=0;x<SITE.width;x+=500)scrubPatch(x,z,Math.min(500,SITE.width-x),Math.min(500,SITE.depth-z));
 // Ocean beyond the study: one large flat water surface, below the local mesh.
 const v=new Float32Array([-18000,-.08,-18000,0,1,0,.115,.29,.35,1, -500,-.08,-18000,0,1,0,.115,.29,.35,1,-18000,-.08,18000,0,1,0,.115,.29,.35,1,-500,-.08,18000,0,1,0,.115,.29,.35,1]);
 const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,2,3,0,3,1]),gl.STATIC_DRAW);
 const ocean={vb,ib,count:6};
 function drawPatch(p){gl.bindBuffer(gl.ARRAY_BUFFER,p.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.ib);for(const [name,size,offset] of [['aPosition',3,0],['aNormal',3,12],['aColor',3,24],['aWater',1,36]])gl.vertexAttribPointer(loc[name],size,gl.FLOAT,false,40,offset);gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_SHORT,0)}
 let view,projection,viewport;
 function render(c){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);
  const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  const aspect=width/height,forward=[Math.sin(c.yaw),0,-Math.cos(c.yaw)];
  let eye,target;
  if(c.mode==='aerial'){
   const distance=c.distance*Math.max(1,1.08/aspect);
   target=[c.x,0,c.z];eye=[c.x-forward[0]*distance*Math.cos(c.pitch),distance*Math.sin(c.pitch),c.z-forward[2]*distance*Math.cos(c.pitch)];
  }else{
   eye=[c.x,Math.max(0,sampleHeight(c.x,c.z))+1.8,c.z];target=[eye[0]+forward[0]*Math.cos(c.pitch)*100,eye[1]+Math.sin(c.pitch)*100,eye[2]+forward[2]*Math.cos(c.pitch)*100];
  }
  view=viewMatrix(eye,target);projection=perspective(53*rad,aspect,c.mode==='aerial'?5:.14,22000);viewport=rect;
  gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(loc.uView,false,view);gl.uniformMatrix4fv(loc.uProjection,false,projection);gl.uniform1f(loc.uGround,c.mode==='ground'?1:0);
  drawPatch(ocean);for(const p of patches){
   // Conservative ground-view half-plane cull; never cull a patch intersecting camera.
   if(c.mode==='ground'&&(p.cx-eye[0])*forward[0]+(p.cz-eye[2])*forward[2]<-p.r)continue;
   drawPatch(p);
  }
 }
 function project(x,z){
  if(!view||!projection)return null;
  const p=[x,Math.max(0,sampleHeight(x,z))+.8,z,1],mul=(m,v)=>[0,1,2,3].map(i=>m[i]*v[0]+m[i+4]*v[1]+m[i+8]*v[2]+m[i+12]*v[3]),q=mul(projection,mul(view,p));
  if(q[3]<=0)return null;
  return [(q[0]/q[3]+1)*viewport.width/2,(1-q[1]/q[3])*viewport.height/2];
 }
 return {render,project,patchCount:patches.length};
}
