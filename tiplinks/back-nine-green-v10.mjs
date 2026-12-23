// Phase B: local green-complex architecture on the sealed Phase A field.
// All units are metres in a frame aligned to the final approach. Each feature
// is an elongated, oblique landform extending across the mowing transition;
// no circular elevation ring or independent green plane is introduced.
import {modules,sources} from './homeward-ridge-v01.mjs';
import {contains,edgeDistance,slopeAt,validateGeometry,validatePlacements} from '../construction/geometry.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
const bump=t=>Math.abs(t)>=1?0:(1-t*t)**3;
const round=v=>Math.round(v*100)/100;
const gap=(p,r)=>contains(p,r)?0:edgeDistance(p,r);
// Landform [along, across, length, width, relief, rotation°] and mowing
// [angle° (0 rear, 90 positive transverse side), arc width°, displacement].
// Each profile relates the green to the pre-existing high/low sides and sand.
export const profiles=[
 {name:'Atlantic collecting shelf',forms:[[7,-17,26,20,1.15,-23],[-7,11,25,15,-.65,22],[24,-5,20,18,-.56,10]],outer:[[8,-27,30,19,1.12,-20],[5,27,23,14,-0.55,20]],lobes:[[142,53,2.8],[-65,48,-2.0],[5,48,3.0]]},
 {name:'Ridge-foot shoulder',forms:[[9,-18,29,20,1.35,17],[-7,12,27,18,-.90,-21],[23,3,22,20,.65,-35]],outer:[[13,-27,29,18,1.34,17],[-6,27,28,17,-0.65,-21]],lobes:[[-108,45,3.0],[68,52,3.5],[5,35,-2.2]]},
 {name:'Headland crown and receiving hollow',forms:[[1,-16,24,19,.92,-24],[-8,8,23,17,-.60,24],[15,-8,21,22,.75,33]],outer:[[9,-27,29,19,0.92,-20],[-10,25,23,17,-0.56,24]],lobes:[[-105,52,2.4],[130,43,3.0],[40,45,-2.3]]},
 {name:'Diagonal dune toe',forms:[[2,-17,30,20,1.4,32],[13,11,23,20,-.95,-24],[-16,-8,23,19,.48,-20]],outer:[[3,-28,31,20,1.25,32],[19,24,27,20,-0.85,-24]],lobes:[[-128,43,2.6],[55,49,3.7],[-21,39,-2.0]]},
 {name:'Running entrance and rear shelf',forms:[[16,-13,30,24,1.18,-35],[-10,10,31,18,-.85,20],[23,10,23,20,.65,25]],outer:[[20,-28,30,20,1.22,-35],[-11,27,28,20,-0.7,20]],lobes:[[176,43,3.8],[-54,47,3.4],[67,49,-2.4]]},
 {name:'Cross-dune kick and escape',forms:[[9,12,25,22,.85,-31],[-3,-17,28,22,-1.05,18],[21,-8,23,20,.52,-18]],outer:[[23,27,26,19,0.95,-31],[-2,-28,28,18,-0.95,18]],lobes:[[-85,57,3.2],[139,44,2.5],[35,44,-2.3]]},
 {name:'Saddle exit and bank',forms:[[14,-14,26,20,1.02,23],[-6,10,23,16,-.82,-24],[21,0,20,21,.56,10]],outer:[[14,-26,26,18,1.1,23],[-8,27,25,18,-0.65,-24]],lobes:[[-64,48,3.4],[165,48,2.2],[82,45,-2.0]]},
 {name:'Rising diagonal and low-side run-off',forms:[[8,-16,31,21,1.36,26],[-6,12,29,18,-.96,-30],[23,-2,24,18,.52,7]],outer:[[11,-28,32,20,1.4,26],[-4,27,28,18,-0.96,-30]],lobes:[[-67,55,3.7],[116,52,3.0],[18,43,-2.5]]},
 {name:'Homeward amphitheatre with two entrances',forms:[[15,15,35,24,1.31,-29],[6,-13,31,23,-.92,23],[-15,-11,28,17,-.67,-24]],outer:[[19,28,31,22,1.3,-29],[-4,-29,31,20,-0.94,23]],lobes:[[46,48,3.8],[-113,48,3.3],[158,47,-2.5]]}
];
function frame(m,h){
 const c=h.pins.find(p=>p.pinId==='centre').position,t=m.station(h.tees[0].yardage-16),l=Math.hypot(c.x-t.x,c.z-t.z),dx=(c.x-t.x)/l,dz=(c.z-t.z)/l;
 return {c,local:(x,z)=>[(x-c.x)*dx+(z-c.z)*dz,-(x-c.x)*dz+(z-c.z)*dx],world:(u,v)=>[c.x+u*dx-v*dz,c.z+u*dz+v*dx]};
}
const distAng=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function outline(r,f,profile,old){
 const hazards=[...old.surfaces.sand,...old.surfaces.water,...old.surfaces.outOfBounds,...old.surfaces.tee];
 return r.map(p=>{
  const [u,v]=f.local(...p),a=Math.atan2(v,u);
  let d=profile.lobes.reduce((s,[deg,span,shift])=>s+shift*bump(distAng(a,deg*Math.PI/180)/(span*Math.PI/180)),0);
  const w=f.world(u+d*Math.cos(a),v+d*Math.sin(a));
  // Keep green outside the bunker lips, do not expand into a steep native face.
  if(d>0){let k=1;for(let t=.1;t<=1.001;t+=.1){const q=p.map((x,i)=>x+(w[i]-x)*t);if(hazards.some(r=>gap(q,r)<2.5)||slopeAt(old,...q)>.085){k=Math.max(0,t-.1);break}}d*=k}
  return f.world(u+d*Math.cos(a),v+d*Math.sin(a)).map(round);
 });
}
function relief(u,v,forms){
 return forms.reduce((s,[a,b,l,w,h,deg])=>{
  const ang=deg*Math.PI/180,dx=u-a,dz=v-b;
  const p=(dx*Math.cos(ang)+dz*Math.sin(ang))/l,q=(-dx*Math.sin(ang)+dz*Math.cos(ang))/w;
  return s+h*bump(Math.hypot(p,q));
 },0);
}
function refine(m,old,h,profile){
 const f=frame(m,h),green=outline(old.surfaces.green[0],f,profile,old),surfaces={...old.surfaces,green:[green]};
 const {nx,nz,cm}=old.heightfield,b=old.bounds,heights=cm.slice(),ids=[],hazards=[...old.surfaces.sand,...old.surfaces.tee,...old.surfaces.water,...old.surfaces.outOfBounds];
 // Local apron band only, not the approved hatching/fairway architecture.
 // A broad, asymmetric envelope is tied to approach coordinates, never the
 // green outline. No height change outside the complex and its native shoulders.
 for(let z=Math.max(b.minZ+2,Math.floor(f.c.z-62));z<=Math.min(b.maxZ-2,Math.ceil(f.c.z+62));z++)for(let x=Math.max(b.minX+2,Math.floor(f.c.x-62));x<=Math.min(b.maxX-2,Math.ceil(f.c.x+62));x++){
  const [u,v]=f.local(x,z),p=[x,z],i=(z-b.minZ)*nx+x-b.minX;
  if(u< -30||u>48||Math.abs(v)>40)continue;
  // Retain exact pin elevations and the gradient-neighbourhood required by
  // Course Data Contract. Preserve the actual sand face plus a 3m shoulder.
  let w=smooth((u+30)/12)*smooth((48-u)/12)*smooth((40-Math.abs(v))/10)*
    smooth((Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)-2)/10);
  w*=smooth((Math.min(...h.pins.map(pin=>Math.hypot(x-pin.position.x,z-pin.position.z)))-3.1)/10);
  for(const r of hazards)w*=smooth((gap(p,r)-3)/6);
  // Phase A fairway proper is inviolate, even in the overlapping field.
  if(contains(p,old.surfaces.fairway[0]))w*=contains(p,old.surfaces.surround[0])?smooth(edgeDistance(p,old.surfaces.surround[0])/6):0;
  const d=w*100*(relief(u,v,profile.forms)*(.30+.70*smooth((Math.hypot(u*.75,v)-20)/13))+relief(u,v,profile.outer)*smooth((Math.abs(v)-17)/13));
  if(!d)continue
  heights[i]+=d;ids.push(i);
 }
 // Diffuse the *authored relief*, not the native terrain. Locked vertices
 // remain untouched. This removes small mask/rounding wrinkles without
 // erasing the existing green contours or creating a separate putting plane.
 let field=Float64Array.from(heights,(v,i)=>v-cm[i]);
 for(let pass=0;pass<18;pass++){
  const next=field.slice();
  for(const i of ids)next[i]=.50*field[i]+.125*(field[i-1]+field[i+1]+field[i-nx]+field[i+nx]);
  field=next;
 }
 // Reduce a local added field only if it breaches the terrain-grade budget.
 // Subtracting the same smooth amplitude at all points avoids creating a
 // discrete grade clamp ridge along the mowing edge.
 let factor=1;
 for(const i of ids)for(const j of [i-1,i+1,i-nx,i+nx]){
  const old=cm[i]-cm[j],add=field[i]-field[j];
  if(!add)continue;
  if(Math.abs(old+add)>64.5)factor=Math.min(factor,clamp((Math.sign(add)*64.5-old)/add));
 }
 for(const i of ids)heights[i]=cm[i]+Math.round(field[i]*factor);
 const g=validateGeometry({...old,geometryRevision:'tiplinks-h'+m.sources[0].localNumber+'-back-nine-phase-b-v10',surfaces,heightfield:{...old.heightfield,cm:heights}});
 validatePlacements(g,h);return g;
}
export function authorBackNineGreen(baseline){
 const revised=[],byId=new Map();
 for(let i=9;i<18;i++){
  const manifest=baseline.packages[i].manifest,old=JSON.parse(baseline.artifacts.find(a=>a[0]===manifest.artifacts[0].sha256)[1]),h=manifest.holes[0],m=modules[i];
  const g=refine(m,old,h,profiles[i-9]),source={...sources[i],...g,localNumber:i+1,packageVersion:'2.1.0',layoutRevision:'standard-v2',tees:h.tees.map(t=>({id:t.teeId,name:t.name,x:t.position.x,z:t.position.z,yardage:t.yardage})),pins:h.pins.map(p=>({id:p.pinId,name:p.name,x:p.position.x,z:p.position.z})),presentation:{...sources[i].presentation,descriptor:'TIPLinks Hole '+(i+1)+' · '+profiles[i-9].name+' · Back Nine Green Complex Architecture V1.0'}};
  revised.push(source);byId.set(h.holeId,g);
 }
 return {sources:revised,geometryFor:s=>byId.get(s.holeId)};
}
