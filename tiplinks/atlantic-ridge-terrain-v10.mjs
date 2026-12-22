// Atlantic Ridge Integration V1.0 — shared estate landform only.
// World coordinates are metres. No sealed play geometry, coast, or camera changes.
import {estateHeight as priorHeight} from './headland-terrain-v01.mjs';
import {coastX} from './atlantic-v04-terrain.mjs';
import {modules} from './headland-architecture-v01.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const owner=modules[5];
const origin=owner.toWorld(-6,-6);
const length=Math.hypot(.874,.486),ux=.874/length,uz=.486/length;
export const ridgeStations=[
 // station, crest elevation above sea level, lateral shift, half-width
 [0,69,0,72],[20,68,0,77],[34,64,0,83],[80,60,0,99],
 [160,50,8,114],[240,38,12,119],[320,27,-5,108],[400,17,-13,87],[480,10,0,55]
];
// Shape-preserving cubic Hermite interpolation with monotone slopes for
// elevation, no overshoots or artificial flattened terraces at stations.
function profile(s,k){
 const a=ridgeStations,n=a.length;
 if(s<=a[0][0])return a[0][k];if(s>=a[n-1][0])return a[n-1][k];
 let j=0;while(s>a[j+1][0])j++;
 const slope=i=>(a[i+1][k]-a[i][k])/(a[i+1][0]-a[i][0]);
 function tangent(i){if(i===0)return slope(0);if(i===n-1)return slope(n-2);const p=slope(i-1),q=slope(i);return p*q>0?2*p*q/(p+q):0}
 const h=a[j+1][0]-a[j][0],t=(s-a[j][0])/h,t2=t*t,t3=t2*t;
 return (2*t3-3*t2+1)*a[j][k]+(t3-2*t2+t)*h*tangent(j)+(-2*t3+3*t2)*a[j+1][k]+(t3-t2)*h*tangent(j+1);
}
export function ridgePoint(station,cross=0){
 const v=profile(station,2)+cross;
 return {x:origin.x+station*ux-v*uz,z:origin.z+station*uz+v*ux};
}
function fieldDistance(m,x,z){
 const p=m.fromWorld({x,y:0,z}),b=m.sources[0].bounds;
 return Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));
}
export function ridgeDelta(x,z){
 const dx=x-origin.x,dz=z-origin.z,s=dx*ux+dz*uz;
 if(s<=0||s>=480)return 0;
 const v=-dx*uz+dz*ux-profile(s,2),width=profile(s,3)*(v>0?1.10:.90),r=Math.abs(v)/width;
 if(r>=1)return 0;
 // Broader inland shoulder to the south, shorter northern face towards
 // the existing fifth. Low-amplitude folds roll with the ridge, never
 // displace playable ground. No repetitive stepped ridge or separate hills.
 const core=1-smooth((r-.08)/.92);
 const folds=.70*Math.sin(s/31+v/23)*Math.sin(v/26)*Math.sin(Math.PI*s/480)*core*(1-core);
 const wanted=Math.max(0,profile(s,1)-priorHeight(x,z));
 // Existing sealed fields must be exact, including the sixth tee and its
 // forward sightline. Ease each shoulder into the rough at the field edge.
 let protect=1;
 for(const m of modules){
  const d=fieldDistance(m,x,z);
  if(d<=1e-7)return 0; // floating-point tolerance at exact rotated field edges
  protect*=smooth(d/(m===owner?12:57));
  if(protect===0)return 0;
 }
 const coast=smooth((x-coastX(z)-9)/36);
 const end=smooth((480-s)/65);
 return Math.max(0,wanted*core+folds)*protect*coast*end;
}
export function estateHeight(x,z){return priorHeight(x,z)+ridgeDelta(x,z)}
