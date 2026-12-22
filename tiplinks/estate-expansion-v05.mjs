// V0.5: shared landscape study, never an admitted or physics heightfield.
// All coordinates in metres in the existing east/south estate datum.
import {estateHeight as previousHeight} from './atlantic-ridge-terrain-v10.mjs';
import {coastX as previousCoast, SITE as baseSite, noise, groundColor as nativeColor} from './atlantic-v04-terrain.mjs';
import {modules} from './headland-architecture-v01.mjs';
export const SITE=Object.freeze({...baseSite,version:'estate-0.5.0',depth:1770});
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
const sq=n=>n*n;
const mix=(a,b,t)=>a+(b-a)*t;
// Broad asymmetrical mass: the primary crest winds inland, then turns east.
// x, centre south coordinate, crest height, northern / southern shoulder reach.
// Outer shoulders are intentionally wider than the visible crest.
export const ridgeStations=Object.freeze([
 [337,168,69,80,135],[420,242,67,125,155],[530,310,64,160,175],
 [650,420,61,180,210],[790,515,58,190,205],[920,565,55,180,195],
 [1050,575,51,165,170],[1175,557,47,150,135],[1300,505,38,122,123],
 [1420,440,25,75,85]
]);
function interpolate(x,k){
 const a=ridgeStations;
 if(x<=a[0][0])return a[0][k];if(x>=a.at(-1)[0])return a.at(-1)[k];
 let j=0;while(x>a[j+1][0])j++;
 const slope=i=>(a[i+1][k]-a[i][k])/(a[i+1][0]-a[i][0]);
 const tan=i=>{if(i===0)return slope(0);if(i===a.length-1)return slope(i-1);const p=slope(i-1),q=slope(i);return p*q>0?2*p*q/(p+q):0};
 const h=a[j+1][0]-a[j][0],t=(x-a[j][0])/h,t2=t*t,t3=t2*t;
 return (2*t3-3*t2+1)*a[j][k]+(t3-2*t2+t)*h*tan(j)+(-2*t3+3*t2)*a[j+1][k]+(t3-t2)*h*tan(j+1);
}
export const ridgePoint=x=>({x,z:interpolate(x,1)});
const fields=modules.map(m=>({m,b:m.sources[0].bounds}));
export function fieldDistance(x,z){
 let nearest=Infinity;
 for(const {m,b} of fields){
  const p=m.fromWorld({x,y:0,z}),d=Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));
  nearest=Math.min(nearest,d);
 }
 return nearest;
}
// Only the southern coast changes, progressively curving into the new head.
// Compact C1 support: identical shore north of 1370 and south of 1880.
export function shoreShift(z){
 return 116*smooth((z-1370)/215)*(1-smooth((z-1620)/260));
}
export function coastX(z){return previousCoast(z)-shoreShift(z)}
function inlandRidge(x,z,base){
 if(x<337||x>1420||z<85||z>810)return 0;
 const dz=z-interpolate(x,1),reach=interpolate(x,dz<0?3:4),r=Math.abs(dz)/reach;
 if(r>=1)return 0;
 const envelope=1-smooth((r-.13)/.87);
 // Multiple long ridges on the shoulders; the crest has gentle saddles,
 // not periodic hills at each station or a single artificial table top.
 const fold=(3.2*Math.sin((x-420)/91+dz/42)+2.2*Math.sin((x-170)/57-dz/39))*smooth((x-390)/150);
 const secondary=5.5*Math.exp(-sq((dz-70)/48))*Math.exp(-sq((x-800)/290));
 const target=interpolate(x,2)+fold+secondary;
 const end=smooth((x-337)/95)*(1-smooth((x-1320)/100));
 const dry=smooth((x-coastX(z)-9)/44);
 // Preserve the exact nine sealed fields; broadly feather into rough.
 const d=fieldDistance(x,z),protect=d<=1e-7?0:smooth(d/96);
 return Math.max(0,target-base)*envelope*end*dry*protect;
}
function southernHeight(x,z,base){
 if(z<=1370||z>=1880)return base;
 const shift=shoreShift(z),d=x-coastX(z);
 // Translate the original coastal foot, then lift a long, asymmetric headland
 // reaching inland from the western shoulder, with a saddle at its inland end.
 const translated=previousHeight(x+shift,z);
 const local=smooth((z-1370)/160)*(1-smooth((z-1690)/190));
 const shoulder=30*Math.exp(-sq((x-505)/206)-sq((z-1590)/164));
 const inland=13*Math.exp(-sq((x-755)/230)-sq((z-1515)/155));
 const saddle=4.5*Math.exp(-sq((x-650)/73)-sq((z-1540)/75));
 const dunes=3.4*Math.sin((x-420)/61+(z-1480)/45)*Math.exp(-sq((x-660)/320)-sq((z-1570)/185));
 const dry=smooth(d/80);
 // Interior original terrain unchanged beyond the tail of the new headland.
 const coastalBlend=(1-smooth((d-240)/190));
 return mix(base,translated,coastalBlend)+(shoulder+inland-saddle+dunes)*dry*local*(1-smooth((x-1100)/200));
}
// The southern coastal shelf is a landscape-scale tilted bench (not a
// fairway or route-specific grade). A rolling landward shoulder connects
// the existing bay dunes to the new headland without an unusable sidehill.
function southShelf(x,z,base){
 if(z<1020||z>1580)return base;
 const d=x-coastX(z);
 if(d<54||d>445)return base;
 const gate=smooth((z-1020)/125)*(1-smooth((z-1490)/90))*smooth((d-54)/60)*(1-smooth((d-300)/145));
 const crest=22+10*smooth((z-1310)/240)+2.8*Math.sin((z-1110)/78)+3.6*Math.sin((d-87)/79)+1.1*noise(x,z,99);
 return mix(base,crest,gate*smooth(fieldDistance(x,z)/50));
}
export function estateHeight(x,z){
 const base=previousHeight(x,z);
 const h=z>1370&&z<1880&&x<1300?southernHeight(x,z,base):base+inlandRidge(x,z,base);
 return southShelf(x,z,h);
}
export const sampleHeight=estateHeight;
export function groundColor(x,z,h=estateHeight(x,z)){
 return nativeColor(x+shoreShift(z)*(1-smooth((x-coastX(z)-170)/270)),z,h);
}
export {noise};
