// Original Green Complex Architecture V0.2. Local metres along/across the final
// approach. All six previously admitted packages remain immutable; this is a
// new authoring layer confined to the green complex and the H6 seaward shoulder.
import * as prior from './atlantic-cluster-v2.mjs';
import {contains,edgeDistance,groundAt,validateGeometry} from '../construction/geometry.mjs';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)},round=n=>Math.round(n*100)/100;
const dome=(u,v,a,b,rx,rz,h)=>h*Math.max(0,1-((u-a)/rx)**2-((v-b)/rz)**2)**2;
const step=(x,mid,width)=>smooth((x-mid)/width+.5)-.5;
// Distinct control polygons (clockwise in approach axes), not scaled ovals.
// Smooth spline points trace the actual playing boundary and trimmed apron.
const designs=[
 {name:'Gathering hollow', green:[[17,0],[15,7],[9,12],[1,10],[-7,12],[-14,9],[-17,1],[-13,-8],[-5,-14],[5,-12],[11,-9],[15,-5]], surround:[[24,0],[22,12],[13,20],[-3,16],[-16,16],[-32,7],[-31,-7],[-18,-17],[-5,-21],[12,-18]], sand:[[-7,18.4,4.8,3.6,.25,.85]], relief:[[9,21,12,9,1.5],[22,-8,13,10,1.25],[-3,-20,12,9,-.9],[-18,12,11,7,.55]], profile:(u,v)=>.023*u+.005*v+ .32*step(u+.25*v,5,12)-dome(u,v,-6,-5,13,10,.23)+dome(u,v,7,8,13,10,.12)},
 {name:'Diagonal shelves',green:[[20,-2],[17,6],[11,12],[3,9],[-5,13],[-14,10],[-18,2],[-15,-7],[-6,-12],[3,-13],[11,-15],[18,-10]],surround:[[26,-3],[24,10],[14,20],[-10,18],[-33,9],[-34,-5],[-20,-15],[-8,-20],[9,-22],[22,-15]],sand:[[-8,-18.2,4.8,3.3,-.25,1]],relief:[[16,-20,12,9,1.7],[22,8,11,12,1.5],[-6,19,13,9,-1.0],[-18,-17,11,8,.9]],profile:(u,v)=>.016*u-.009*v+.65*step(u-.52*v,1,15)+.19*step(u-.4*v,10,9)},
 {name:'Exposed crown',green:[[17,1],[13,9],[7,13],[0,11],[-6,13],[-12,9],[-16,1],[-13,-10],[-6,-15],[4,-14],[12,-10]],surround:[[22,0],[19,12],[9,18],[-9,17],[-29,7],[-31,-6],[-18,-19],[-3,-24],[12,-20],[21,-11]],sand:[],relief:[[15,21,11,9,-.9],[6,-23,12,9,1.6],[22,-7,10,11,-1.0],[-20,-18,11,9,.8]],profile:(u,v)=>dome(u,v,0,-2,20,15,1.05)-.013*u-.013*v-.45*step(v,10,10)-.35*step(u,10,12)},
 {name:'Natural amphitheatre',green:[[18,0],[16,8],[8,13],[0,15],[-8,13],[-15,7],[-18,-1],[-13,-9],[-5,-12],[4,-13],[12,-14]],surround:[[23,0],[21,15],[10,25],[-10,20],[-31,12],[-32,-2],[-17,-16],[-4,-22],[11,-21],[21,-12]],sand:[],relief:[[18,20,12,10,1.9],[6,24,13,10,1.5],[18,-18,12,10,1.4],[-20,17,12,8,-.8]],profile:(u,v)=>-.47*dome(u,v,-3,2,18,12,1)+.0015*v*v+.027*u+.44*step(u,7,12)+.18*step(-v,8,10)},
 {name:'Split saddle',green:[[21,0],[17,9],[10,13],[1,11],[-9,12],[-17,7],[-20,-2],[-17,-11],[-7,-15],[3,-12],[10,-14],[18,-9]],surround:[[25,0],[22,13],[13,19],[-3,17],[-17,18],[-35,8],[-34,-8],[-20,-20],[-7,-24],[11,-22],[22,-15]],sand:[],relief:[[17,20,12,9,1.45],[20,-18,12,10,1.6],[-10,-23,14,9,-1.1],[-24,17,12,9,.7]],profile:(u,v)=>.021*u+.00075*v*v+.42*step(u+.5*v,3,14)-dome(u,v,-8,-7,13,10,.28)+.12*step(u,12,9)},
 {name:'Headland shoulder',green:[[13.8,-1],[11.5,6],[7.3,11],[0,10],[-6,11.2],[-11,8],[-15,-.4],[-12,-8],[-6,-12.8],[3,-12.4],[10,-10],[13,-6]],surround:[[17.5,-1],[16,12],[6,14],[-11,16],[-31,7],[-32,-7],[-17,-18],[-2,-22],[12,-18],[18,-10]],sand:[],relief:[[4,-23,13,10,1.35],[18,-17,11,10,1.15],[-14,-18,12,8,.65],[-5,24,11,9,-.45]],profile:(u,v)=>.019*u+.012*v+.31*step(u-.45*v,4,10)-dome(u,v,-5,-5,11,9,.22)+.20*step(v,5,10)}
];
export const characters=Object.freeze(designs.map(d=>d.name));
export function frame(src){const p=src.pins.find(p=>p.id==='centre'),a=src.aimPoints.at(-2)??[0,0],angle=Math.atan2(p.z-a[1],p.x-a[0]),c=Math.cos(angle),s=Math.sin(angle);return {p,c,s,toLocal:(x,z)=>[c*(x-p.x)+s*(z-p.z),-s*(x-p.x)+c*(z-p.z)],toHole:(u,v)=>[round(p.x+c*u-s*v),round(p.z+s*u+c*v)]}}
function spline(pts,f){const l=pts.length,ring=[];for(let i=0;i<l;i++){const a=pts[(i+l-1)%l],b=pts[i],c=pts[(i+1)%l],d=pts[(i+2)%l];for(let j=0;j<5;j++){const t=j/5,xy=b.map((v,k)=>.5*((2*v)+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t));ring.push(f.toHole(...xy))}}return ring}
function bunker([u,v,rx,rz,angle],f){return Array.from({length:36},(_,i)=>{const a=i*Math.PI/18,r=1+.075*Math.sin(3*a+.4)+.045*Math.cos(5*a),x=rx*Math.cos(a)*r,z=rz*Math.sin(a)*r;return f.toHole(u+x*Math.cos(angle)-z*Math.sin(angle),v+x*Math.sin(angle)+z*Math.cos(angle))})}
const revisions=['opening-g5','ascent-g5','summit-g4','descent-g4','long-climb-g2','atlantic-window-g2'];
export const sources=prior.sources.map((src,i)=>{const d=designs[i],f=frame(src);return {...src,geometryRevision:'tiplinks-'+revisions[i],packageVersion:['1.4.0','1.4.0','1.3.0','1.3.0','1.1.0','1.1.0'][i],surfaces:{...src.surfaces,green:[spline(d.green,f)],surround:[spline(d.surround,f)],sand:[...src.surfaces.sand,...d.sand.map(h=>bunker(h,f))]},presentation:{...src.presentation,descriptor:`TIPLinks Hole ${i+1} · ${d.name} · Green Complex V0.2`}}});
export const revisionNames=revisions;
export const modules=prior.modules,placements=prior.placements;
const geomCache=new Map();
export function geometryFor(src){
 const i=sources.findIndex(s=>s.holeId===src.holeId&&s.geometryRevision===src.geometryRevision);if(i<0)throw Error('Unknown green complex');if(geomCache.has(i))return geomCache.get(i);
 const old=prior.sources[i],base=prior.geometryFor(old),d=designs[i],f=frame(src),{p,toLocal}=f,b=base.bounds,h=base.heightfield,green=src.surfaces.green[0],sand=src.surfaces.sand;
 const centerY=groundAt(base,p.x,p.z),profile=(u,v)=>centerY+d.profile(clamp(u,-21,21),clamp(v,-16,16))-d.profile(0,0);
 // Distance-linked fade around the new contour, plus explicit banks/runoffs.
 // Do not unintentionally regrade a preserved bunker, fairway outside the
 // approach complex, the tee, or a footprint boundary.
 function design(x,z){const original=groundAt(base,x,z),q=[x,z],[u,v]=toLocal(x,z);if(Math.abs(u)>44||Math.abs(v)>43)return original;
  const gd=edgeDistance(q,green),inside=contains(q,green),outer=inside?1:1-smooth(gd/9);
  let h=original+(profile(u,v)-original)*outer;
  let relief=0;for(const feature of d.relief)relief+=dome(u,v,...feature);
  const greenFade=inside?0:smooth(gd/5);h+=greenFade*relief;
  // Preserve all previous bunker floors and blend their lips. New pots are
  // carved in real ground with a soft bowl curve and an open recovery side.
  for(const r of old.surfaces.sand){const de=edgeDistance(q,r);if(contains(q,r))h=original;else if(de<3)h=original+(h-original)*smooth(de/3)}
  for(const [j,feat] of d.sand.entries()){const r=sand[old.surfaces.sand.length+j],de=edgeDistance(q,r);if(contains(q,r))h-=feat[5]*smooth(de/2.65);else if(de<3)h+=.32*greenFade*(1-smooth(de/3))}
  // H6: lower only the extra seaward shoulder in a broad tapered saddle.
  // Real outer coastline and estate heightfield are untouched.
  if(i===5)h-=greenFade*dome(u,v,10,32,24,13,2.6);
  const fade=smooth(Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z)/9);
  return original+(h-original)*fade;
 }
 // Flat enough local landing neighborhoods; retain the absolute green centre
 // and existing horizontal definitions of tee, centre, pins and route.
 const pinAxes=[[.016,.004],[.022,-.006],[-.008,-.012],[.023,.008],[.021,.005],[.018,.010]][i];
 const pins=src.pins.map((pin,j)=>{const [u,v]=toLocal(pin.x,pin.z),[a,b]=pinAxes;return {...pin,level:centerY+a*u+b*v,gu:a*.78,gv:b*.78}});
 let cm=h.cm.slice(),nodes=[],fixed=new Set(),changed=new Set();
 for(let z=Math.max(b.minZ,Math.floor(p.z-60));z<=Math.min(b.maxZ,Math.ceil(p.z+60));z++)for(let x=Math.max(b.minX,Math.floor(p.x-60));x<=Math.min(b.maxX,Math.ceil(p.x+60));x++){
  const [u,v]=toLocal(x,z);if(Math.abs(u)>44||Math.abs(v)>43)continue;let y=design(x,z);const n=(z-b.minZ)*h.nx+x-b.minX;
  const pin=pins.reduce((best,pin)=>Math.hypot(x-pin.x,z-pin.z)<Math.hypot(x-best.x,z-best.z)?pin:best,pins[0]),dx=x-pin.x,dz=z-pin.z,r=Math.hypot(dx,dz);
  if(r<5.5){const blend=1-smooth((r-3)/2.5);y+=(pin.level+pin.gu*(f.c*dx+f.s*dz)+pin.gv*(-f.s*dx+f.c*dz)-y)*blend;if(r<=3.05)fixed.add(n)}
  cm[n]=Math.round(y*100);if(cm[n]!==h.cm[n])changed.add(n);
  if(contains([x,z],green)||edgeDistance([x,z],green)<2.3)nodes.push(n);
 }
 // Keep the putting surface within the calibrated Stimp 14 range (roughly
 // 5.6% static grade budget). Project neighbouring grid triangles, leaving
 // safe pin neighborhoods fixed. Dramatic slopes belong mostly off-green.
 const active=new Set(nodes);for(let k=0;k<150;k++)for(const n of nodes)for(const [offset,limit] of [[1,3.4],[h.nx,3.4],[h.nx+1,4.8],[h.nx-1,4.8]]){
  if(!active.has(n+offset))continue;const diff=cm[n+offset]-cm[n],extra=(Math.abs(diff)-limit)/2;if(extra<=0)continue;const a=fixed.has(n),b=fixed.has(n+offset),adj=Math.sign(diff)*extra;if(!a)cm[n]+=adj*(b?2:1);if(!b)cm[n+offset]-=adj*(a?2:1);
 }
 // Relax any sharp transitions against the existing terrain without
 // touching the approved boundary or pin planes. Cap at 60cm/m, leaving
 // quantisation headroom below the existing contract's 65cm/m validation.
 const adjustable=new Set([...changed,...nodes]);for(let k=0;k<22;k++)for(const n of adjustable)for(const offset of [1,-1,h.nx,-h.nx]){const m=n+offset;if(m<0||m>=cm.length||Math.abs(offset)===1&&Math.floor(n/h.nx)!==Math.floor(m/h.nx))continue;const diff=cm[m]-cm[n],extra=(Math.abs(diff)-59)/2;if(extra<=0)continue;const a=fixed.has(n)||!adjustable.has(n),b=fixed.has(m)||!adjustable.has(m),adj=Math.sign(diff)*extra;if(!a)cm[n]+=adj*(b?2:1);if(!b)cm[m]-=adj*(a?2:1);}
 cm=cm.map(Math.round);
 const g=validateGeometry({...base,geometryRevision:src.geometryRevision,surfaces:src.surfaces,heightfield:{...h,cm}});geomCache.set(i,g);return g;
}
