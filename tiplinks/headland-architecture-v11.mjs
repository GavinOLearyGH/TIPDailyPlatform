// V24: H3 bunker siting correction and H6 elevated tee / Atlantic valley.
// Preserve all seven other V23 packages byte for byte.
import * as previous from './bunker-architecture-v10.mjs';
import * as base23 from './atlantic-architecture-cluster-v01.mjs';
import {bounds as h6Bounds,tee,teeWorldY,landformDelta} from './headland-terrain-v01.mjs';
import {playableHeight} from './atlantic-v04-terrain.mjs';
import {contains,edgeDistance,groundAt,validateGeometry} from '../construction/geometry.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},round=v=>Math.round(v*100)/100;
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
// Translate exactly the added left bunker, never a pre-existing hazard.
const m3=previous.modules[2],old3=m3.sources[0],m6=previous.modules[5],old6=m6.sources[0];
const moved3=old3.surfaces.sand.at(-1).map(([x,z])=>[round(x+2),round(z+13)]);
const teeRing=old6.surfaces.tee[0].map(([x,z])=>[round(x+tee.x),round(z+tee.z)]);
const pin=old6.pins.find(p=>p.id==='centre'),newYards=Math.round(Math.hypot(pin.x-tee.x,pin.z-tee.z)/.9144);
// The first part of the steep escarpment is dunes, not mown fairway.
// Close the fairway with a curved leading edge from the original outline.
function valleyFairway(ring){
 const xcut=80,out=[];
 for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],inside=a[0]>=xcut,next=b[0]>=xcut;if(inside)out.push(a);if(inside!==next){const f=(xcut-a[0])/(b[0]-a[0]);out.push([xcut,round(a[1]+f*(b[1]-a[1]))])}}
 const j=out.findIndex((p,i)=>p[0]===xcut&&out[(i+1)%out.length][0]===xcut);
 if(j<0)throw Error('Valley fairway clipping failed');
 const next=out[(j+1)%out.length],a=out[j],arc=[];
 for(let k=1;k<9;k++){const t=k/9;arc.push([round(xcut-4*Math.sin(Math.PI*t)),round(a[1]+(next[1]-a[1])*t)])}
 return j===out.length-1?[...out,...arc]:[...out.slice(0,j+1),...arc,...out.slice(j+1)];
}
const h3={...old3,geometryRevision:'tiplinks-h3-bunker-v11',packageVersion:'2.4.0',surfaces:{...old3.surfaces,sand:[old3.surfaces.sand[0],moved3]},presentation:{...old3.presentation,descriptor:'TIPLinks Hole 3 · The Summit · Bunker siting V1.1'}};
const h6={...old6,geometryRevision:'tiplinks-h6-headland-v1-1',packageVersion:'2.4.1',bounds:h6Bounds,tees:[{...old6.tees[0],...tee,yardage:newYards}],surfaces:{...old6.surfaces,tee:[teeRing],fairway:[valleyFairway(old6.surfaces.fairway[0])]},presentation:{...old6.presentation,descriptor:'TIPLinks Hole 6 · Elevated Tee & Atlantic Valley V1.0'}};
export const modules=previous.modules.map((m,i)=>i===2?{...m,sources:[h3]}:i===5?{...m,sources:[h6]}:m),sources=modules.map(m=>m.sources[0]),changedSources=[h3,h6],revisionNames=['summit-bunker-g2','headland-tee-g1'];
export function refineThree(base){return previous.refineGeometry(h3,base,m3)}

// Extend the actual 1 m physical field to the rough apron, matching the old
// approved field and the shared raw estate at the old boundary.
function baseHeight(g,x,z){
 const b=g.bounds,cx=clamp(x,b.minX,b.maxX),cz=clamp(z,b.minZ,b.maxZ),d=Math.hypot(x-cx,z-cz),w=m6.toWorld(x,z);
 if(d<1e-9)return groundAt(g,x,z);
 const c=m6.toWorld(cx,cz),raw=playableHeight(w.x,w.z)-m6.spec.transform.translation.y,edge=groundAt(g,cx,cz)-(playableHeight(c.x,c.z)-m6.spec.transform.translation.y);
 return raw+edge*(1-smooth(d/26));
}
export function refineSix(g){
 const b=h6Bounds,nx=b.maxX-b.minX+1,nz=b.maxZ-b.minZ+1,cm=[],fixed=new Uint8Array(nx*nz),kind=new Uint8Array(nx*nz);
 const old=g.bounds,surfaces={...g.surfaces,tee:[teeRing],fairway:[valleyFairway(g.surfaces.fairway[0])]};
 const datum=m6.spec.transform.translation.y,protectedRings=[...g.surfaces.green,...g.surfaces.surround,...g.surfaces.sand];
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const k=j*nx+i,x=b.minX+i,z=b.minZ+j,q=[x,z],w=m6.toWorld(x,z),raw=baseHeight(g,x,z),r=Math.hypot((x-tee.x)/10,(z-tee.z)/9);
  let h=raw+landformDelta(w.x,w.z);
  // Tee pad follows the crest but is genuinely level across the tee surface.
  h+=(teeWorldY-datum-.025*(x-tee.x)-.006*(z-tee.z)-h)*(1-smooth((r-.65)/.55));
  // Feather the forward tee shoulder down into the headland. At normal
  // player eye-level the putting surface must be visible over the crest,
  // without raising the camera or flattening the surrounding dune.
  const u=x-tee.x,axis=tee.z+(pin.z-tee.z)*u/(pin.x-tee.x),d=Math.max(0,u-5.6);
  if(u>5.6&&u<48){
   const target=teeWorldY-datum-.14-.46*(d-.65*(1-Math.exp(-d/.65)));
   const excess=Math.max(0,h-target),feather=smooth(excess/.45);
   h-=excess*feather*(1-smooth((Math.abs(z-axis)-8)/11))*(1-smooth((u-34)/14));
  }
  // Protect the entire existing green complex, bunker faces and final approach.
  const preserve=x>=132||protectedRings.some(r=>gap(q,r)<2.2);
  if(preserve)h=raw;else if(x>121)h=raw+(h-raw)*(1-smooth((x-121)/11));
  cm.push(Math.round(h*100));
  fixed[k]=(preserve&&x>=old.minX&&x<=old.maxX&&z>=old.minZ&&z<=old.maxZ)||r<=.64?1:0;
  kind[k]=contains(q,teeRing)?3:surfaces.sand.some(r=>contains(q,r))?1:contains(q,surfaces.fairway[0])?2:0;
 }
 // Lipschitz constraint, with immutable approved green/bunkers and tee pad.
 // Outside the new field the shared analytic terrain already carries the crest.
 const cap=(a,b)=>{const A=kind[a],B=kind[b],desired=A===1||B===1?65:A===3&&B===3?4:A>=2&&B>=2?12:A>=2||B>=2?15:65;return fixed[a]&&fixed[b]?Math.min(65,Math.max(desired,Math.abs(cm[a]-cm[b]))):desired};
 function env(sign,anchors=false){
  const v=cm.map((h,k)=>anchors&&!fixed[k]?100000:sign*h);
  for(let pass=0;pass<nx+nz;pass++){let moved=false;
   for(const rev of [false,true])for(let jj=0;jj<nz;jj++)for(let ii=0;ii<nx;ii++){
    const i=rev?nx-1-ii:ii,j=rev?nz-1-jj:jj,k=j*nx+i;
    for(const l of [i?k-1:-1,i<nx-1?k+1:-1,j?k-nx:-1,j<nz-1?k+nx:-1])if(l>=0){const y=v[l]+cap(k,l);if(y<v[k]){v[k]=y;moved=true}}
   }if(!moved)break;
  }return v;
 }
 const lo=env(1),hi=env(-1),amin=env(-1,true),amax=env(1,true),solved=cm.map((h,k)=>fixed[k]?h:Math.round(clamp((lo[k]-hi[k])/2,-amin[k],amax[k])));
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;for(const l of [i?k-1:-1,j?k-nx:-1])if(l>=0&&Math.abs(solved[k]-solved[l])>65)throw Error("Grade at "+(b.minX+i)+","+(b.minZ+j)+" edge "+solved[k]+"/"+solved[l]+" fixed "+fixed[k]+"/"+fixed[l])}
 return validateGeometry({...g,bounds:b,geometryRevision:h6.geometryRevision,surfaces,heightfield:{spacing:1,nx,nz,cm:solved}});
}
const cache=new Map();
export function geometryFor(src){
 if(!cache.has(src.holeId)){
  if(src.holeId===h3.holeId)cache.set(src.holeId,refineThree(base23.geometryFor(m3.old)));
  else if(src.holeId===h6.holeId)cache.set(src.holeId,refineSix(previous.geometryFor(old6)));
  else throw Error('Unknown changed headland package');
 }return cache.get(src.holeId);
}
