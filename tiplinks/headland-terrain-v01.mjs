// Local world-space landform for the new H6 tee and valley. The footprint
// and surrounding landscape share this sampler; old routes retain their
// original packages and the original coastline remains fixed.
import {playableHeight,coastX} from './atlantic-v04-terrain.mjs';
import {modules as previous} from './bunker-architecture-v10.mjs';
const owner=previous[5],clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
export const tee={x:-6,z:-6},teeWorldY=69.0;
export const bounds={minX:-60,maxX:195,minZ:-40,maxZ:40};
const teeW=owner.toWorld(tee.x,tee.z),baseT=playableHeight(teeW.x,teeW.z);
const amplitude=teeWorldY-baseT;
const protectedFields=previous.filter((_,i)=>i!==5);
function neighborFade(x,z){
 let w=1;
 for(const m of protectedFields){
  const p=m.fromWorld({x,z,y:0}),b=m.sources[0].bounds,dx=Math.max(b.minX-p.x,0,p.x-b.maxX),dz=Math.max(b.minZ-p.z,0,p.z-b.maxZ),d=Math.hypot(dx,dz);
  w*=smooth((d-3)/22);
 }
 return w;
}
export function landformDelta(x,z){
 const p=owner.fromWorld({x,y:0,z}),u=p.x-tee.x,v=p.z-tee.z;
 if(u<-110||u>130||Math.abs(v)>110)return 0;
 // Long asymmetric crest, flatter near the tee, rolling down to the
 // valley. Keep the seaward toe short of the real shoreline.
 const r=Math.hypot(u/(u<0?104:90),v/(v<0?104:87));
 const crest=amplitude*(1-smooth((r-.10)/.90));
 const valley=-4.6*(1-smooth(Math.abs(p.x-96)/34))*(1-smooth(Math.abs(p.z)/44));
 const dry=smooth((x-coastX(z)-9)/36);
 return (crest+valley)*dry*neighborFade(x,z);
}
export function estateHeight(x,z){return playableHeight(x,z)+landformDelta(x,z)}
