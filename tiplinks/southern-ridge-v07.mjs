// V0.7 estate-scale planning terrain. Not a playable heightfield.
// Existing V0.5 coast and terrain remain authoritative outside compact support.
import {estateHeight as priorHeight,coastX,SITE,noise} from './estate-expansion-v05.mjs';
import {modules} from './return-atlantic-v01.mjs';
export {coastX,SITE,noise};
// Keep sealed fields and their existing 26 m connected boundary blend exact.
const fields=modules.map(m=>({m,b:m.sources[0].bounds}));
export function protectedDistance(x,z){
 let nearest=Infinity;
 for(const {m,b} of fields){
  const p=m.fromWorld({x,y:0,z});
  nearest=Math.min(nearest,Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ)));
 }
 return nearest;
}
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
const sq=t=>t*t;
const mix=(a,b,t)=>a+(b-a)*t;
export const ridgeStations=Object.freeze([
 // east, south, absolute crest height, north / south shoulder reach (metres)
 [640,1470,32,38,54],[760,1365,38,100,105],[900,1278,42,132,150],
 [1030,1220,40,148,154],[1150,1155,43,148,155],[1275,1080,36,134,120],
 [1370,1010,39,100,98],[1460,920,28,58,65],[1510,880,21,32,38]
]);
function interp(x,k){
 const a=ridgeStations;
 if(x<=a[0][0])return a[0][k];if(x>=a.at(-1)[0])return a.at(-1)[k];
 let j=0;while(x>a[j+1][0])j++;
 const slope=i=>(a[i+1][k]-a[i][k])/(a[i+1][0]-a[i][0]);
 const tan=i=>{if(i===0)return slope(0);if(i===a.length-1)return slope(i-1);const p=slope(i-1),q=slope(i);return p*q>0?2*p*q/(p+q):0};
 const h=a[j+1][0]-a[j][0],t=(x-a[j][0])/h,t2=t*t,t3=t2*t;
 return (2*t3-3*t2+1)*a[j][k]+(t3-2*t2+t)*h*tan(j)+(-2*t3+3*t2)*a[j+1][k]+(t3-t2)*h*tan(j+1);
}
export const crest=x=>[x,interp(x,1)];
function valley(x,z,base){
 // The eastern flank of the existing headland has a steep isolated knoll.
 // Broaden its lee into the southern dune valley: a long sloping, imperfect
 // shelf independent of any centreline; the headland crest itself is intact.
 if(x<640||x>1140||z<1380||z>1720)return base;
 const weight=smooth((x-640)/130)*(1-smooth((x-1020)/120))*smooth((z-1380)/95)*(1-smooth((z-1590)/130));
 const target=30-.043*(x-700)-.016*(z-1490)+1.2*Math.sin((x-660)/58)+.85*Math.sin((z-1420)/43)+.3*noise(x,z,17);
 return mix(base,target,weight*.94);
}
function ridge(x,z,base){
 if(x<640||x>1510||z<825||z>1535)return base;
 const dz=z-interp(x,1),reach=interp(x,dz<0?3:4),r=Math.abs(dz)/reach;
 if(r>=1)return base;
 const envelope=1-smooth(r);
 const end=smooth((x-640)/145)*(1-smooth((x-1390)/120));
 const fold=1.45*Math.sin((x-700)/74+dz/36)+.9*Math.sin((x-680)/45-dz/27);
 const target=interp(x,2)+fold;
 return base+Math.max(0,target-base)*envelope*end;
}
// One broad spur extends from the main crest towards the saddle and the
// southern dune valley. It supplies varied terrain, not a tee or green pad.
function spur(x,z,base){
 const dx=x-1245,dz=z-1210,u=dx*.64+dz*.768,v=-dx*.768+dz*.64;
 const r=Math.hypot(u/205,v/105);
 if(r>=1)return base;
 const target=28+2.1*Math.cos(u/38)-2.8*Math.exp(-sq((u-75)/30));
 return base+Math.max(0,target-base)*(1-smooth(r));
}
export function ridgeDelta(x,z){
 // Compact dry-land design, including exact preservation of coastal terrain.
 if(x<640||x>1510||z<825||z>1720||x-coastX(z)<70)return 0;
 const base=priorHeight(x,z),v=valley(x,z,base);
 return (spur(x,z,ridge(x,z,v))-base)*smooth((x-coastX(z)-70)/65)*smooth((protectedDistance(x,z)-26)/70);
}
export function estateHeight(x,z){return priorHeight(x,z)+ridgeDelta(x,z)}
