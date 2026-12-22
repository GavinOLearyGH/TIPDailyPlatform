// Atlantic Corridor V0.4: a read-only visual terrain field, never imported by a course.
import * as native from '../terrain/model.mjs';
import {study} from './study.mjs';
export {noise} from '../terrain/model.mjs';
export const SITE=Object.freeze({...native.SITE,version:'atlantic-0.4.0',step:5,sourceStep:2});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
let heights;
export function installHeightPixels(pixels,width,height){
 if(width!==study.cols||height!==study.rows||pixels.length!==width*height*4)throw Error('Invalid Atlantic terrain raster');
 const next=new Float32Array(width*height);
 for(let i=0;i<next.length;i++){if(pixels[i*4+2]!==0||pixels[i*4+3]!==255)throw Error('Invalid terrain encoding');next[i]=(pixels[i*4]*256+pixels[i*4+1]-32768)/100}
 heights=next;return next;
}
export async function loadTerrain(){
 const img=new Image();img.src=new URL('./height-v04.png',import.meta.url);await img.decode();
 const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);installHeightPixels(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);
}
const lerp1=(arr,z)=>{const j=clamp(z/2,0,arr.length-1),a=Math.floor(j),f=j-a;return mix(arr[a],arr[Math.min(a+1,arr.length-1)],f)};
export function coastX(z){return z<0||z>SITE.depth?native.coastX(z):lerp1(study.shore,z)}
export function draftHeight(x,z){
 if(!heights)throw Error('Atlantic terrain not loaded');
 if(x<0||x>SITE.width||z<0||z>SITE.depth)return native.elevation(x,z);
 const a=clamp(x/2,0,study.cols-1),b=clamp(z/2,0,study.rows-1),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,k=Math.min(i+1,study.cols-1),l=Math.min(j+1,study.rows-1);
 return mix(mix(heights[j*study.cols+i],heights[j*study.cols+k],u),mix(heights[l*study.cols+i],heights[l*study.cols+k],u),v);
}
export function elevation(x,z){
 if(x<0||x>SITE.width||z<0||z>SITE.depth)return native.elevation(x,z);
 const d=Math.min(x,SITE.width-x,z,SITE.depth-z),h=draftHeight(x,z);
 // Short seam-to-surround blend occurs only at exterior estate edges.
 return d>=20?h:mix(native.elevation(x,z),h,smooth(0,20,d));
}
export function sampleHeight(x,z){
 const s=SITE.step,ix=Math.floor(x/s)*s,iz=Math.floor(z/s)*s,u=(x-ix)/s,v=(z-iz)/s,a=elevation(ix,iz),b=elevation(ix+s,iz),c=elevation(ix,iz+s),d=elevation(ix+s,iz+s);
 return u>=v?a+(b-a)*u+(d-b)*v:a+(d-c)*u+(c-a)*v;
}
const shoreDistance=(x,z)=>x-coastX(z);
export function groundColor(x,z,h=elevation(x,z)){
 if(x<0||x>SITE.width||z<0||z>SITE.depth)return native.groundColor(x,z,h);
 if(h<=0)return [.16,.35,.40];
 const d=shoreDistance(x,z),shift=coastX(z)-native.coastX(z);
 // Native vegetation texture read from an approximate coast-relative position;
 // new shores are colored by their actual draft relief, not the previous coast.
 const g=native.groundColor(x-shift*(1-smooth(0,190,Math.abs(d))),z,h);
 const slope=Math.hypot(elevation(x+2,z)-elevation(x-2,z),elevation(x,z+2)-elevation(x,z-2))/4;
 const rock=smooth(.12,.50,slope),t=1-smooth(5,30,d);
 const tone=[.70,.65,.48].map((v,i)=>mix(v,[.44,.45,.37][i],rock));
 return g.map((v,i)=>clamp(mix(v,tone[i],t*.85)));
}
export function visualMaterial(x,z,h=elevation(x,z)){
 const d=shoreDistance(x,z);if(h<=0)return 'sea';if(d<24)return 'rock';
 return native.visualMaterial(x,z,h);
}
const yaw=(a,b)=>Math.atan2(b[0]-a[0],-(b[1]-a[1]));
const at=(id,name,p,look,pitch=.02)=>({id,name,mode:'ground',x:p[0],z:p[1],yaw:yaw(p,look),pitch});
const R=study.routes;
export const viewpoints=Object.freeze([
 {id:'atlantic',name:'Atlantic corridor aerial',mode:'aerial',x:505,z:650,yaw:1.18,pitch:.86,distance:1260},
 {id:'estate',name:'Estate aerial',mode:'aerial',x:1000,z:780,yaw:1.15,pitch:.72,distance:2180},
 at('six-tee','6 · Proposed tee',R[6].tee,R[6].green),
 at('headland','6 · Headland green site',R[6].green,[155,315],-.10),
 at('seven-tee','7 · Proposed tee',R[7].tee,R[7].control[1]),
 at('seven-landing','7 · Coastal landing shelf',[390,460],R[7].green,-.02),
 at('seven-green','7 · Coastal green site',R[7].green,[405,710],-.10),
 at('eight-tee','8 · Proposed tee',R[8].tee,R[8].green,-.02),
 at('eight-landing','8 · Landing & approach',[640,805],R[8].green),
 at('eight-green','8 · Bay green site',R[8].green,[630,1010],-.08),
 at('nine-tee','9 · Proposed tee',R[9].tee,R[9].green),
 at('inlet','9 · Tidal inlet outlook',R[9].tee,[690,1016],-.10),
 at('nine-green','9 · Inland green site',R[9].green,R[9].tee),
 at('ridge','Inland ridge',[1570,265],[380,650],-.045)
]);
