// TIPLinks Atlantic Corridor — playable V0.4 routes on the approved estate.
// Metres, existing terrain datum, standalone course data only. No engine rules.
import {FORMAT,validateGeometry,transformPoint,contains,edgeDistance,surfaceAt} from '../construction/geometry.mjs';
import {playableHeight as sampleHeight} from './atlantic-v04-terrain.mjs';
import {study} from '../atlantic/study.mjs';
import {sources as original} from './opening-g2.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)},smoother=v=>{v=clamp(v);return v*v*v*(10+v*(-15+6*v))};
const round=v=>Math.round(v*100)/100,point=(x,z)=>[round(x),round(z)],yd=v=>v*.9144;
const bell=(u,v,rx,rz)=>Math.exp(-((u/rx)**2+(v/rz)**2));
// Width and landform stations are metres along the approved smooth alignment.
const configs=[
 {n:6,title:'The Head',datum:34,rotation:0,bounds:{minX:-12,maxX:195,minZ:-27,maxZ:25},
  sections:[[12,6,6],[24,8,9],[43,10,11],[65,12,12],[88,13,11],[110,11,13],[130,10,12],[148,10,12],[160,10,10]],
  landing:[161,0],pads:[],relief:[[60,-19,34,14,1.05,.15],[100,17,29,12,.85,-.18],[138,-17,30,12,-.65,.18]],
  green:{angle:0,rx:15,rz:10.8,offset:.10,profile:0,back:24,left:25,right:24,front:46,surround:[23,16,-5,0]},pots:[[150,-17,6.4,4.8,.1]]},
 {n:7,title:'The Coastal Shelf',datum:28,rotation:0,bounds:{minX:-13,maxX:436,minZ:-36,maxZ:64},
  sections:[[15,6,8],[32,11,12],[59,14,16],[85,19,17],[110,20,17],[140,19,20],[165,21,19],[188,22,20],[212,20,21],[237,19,20],[260,20,18],[285,18,20],[310,17,19],[335,20,17],[360,17,18],[380,15,14],[399,12,12]],
  landing:[210,0],pads:[[202,0,68,32,.28,-.025,.008],[280,0,45,30,.25,.02,-.006]],
  relief:[[80,-21,36,15,1.4,.2],[118,21,37,15,1.1,-.3],[155,-22,44,18,-.8,.13],[215,21,50,18,1.0,.2],[263,-23,42,17,1.3,-.2],[305,20,40,15,-.85,.21],[350,-20,32,16,1.5,.2]],
  green:{angle:-.24,rx:17,rz:12.5,offset:.12,profile:1,back:32,left:34,right:38,front:52,surround:[29,20,-6,-1]},pots:[[186,-22,7.4,5.5,-.1],[268,25,7.4,5.7,.14],[389,19,7.2,5.7,.2]]},
 {n:8,title:'The Bay',datum:25,rotation:0,bounds:{minX:-13,maxX:371,minZ:-32,maxZ:59},
  sections:[[15,6,8],[28,11,10],[50,15,16],[75,18,17],[100,20,17],[125,21,20],[150,18,21],[175,22,18],[198,20,20],[220,22,17],[243,19,20],[265,17,19],[285,18,18],[307,14,16],[325,11,13],[337,11,10]],
  landing:[212,0],pads:[[195,0,70,34,.50,.012,.008],[259,0,43,30,.32,.03,-.008]],
  relief:[[67,-21,37,16,1.4,.15],[109,22,38,16,-.7,-.15],[143,-22,40,18,1.1,.12],[180,21,39,16,.8,.2],[230,-22,41,18,1.2,-.18],[278,21,41,16,-.8,.12]],
  green:{angle:.28,rx:17,rz:13,offset:.11,profile:2,back:34,left:32,right:37,front:54,surround:[29,20,-6,1]},pots:[[177,23,7,5.8,.1],[316,-19,7.2,5.5,-.2]]},
 {n:9,title:'The Inlet',datum:22,rotation:0,bounds:{minX:-13,maxX:417,minZ:-76,maxZ:32},
  sections:[[15,6,8],[32,10,11],[55,15,16],[80,19,17],[103,20,18],[128,19,22],[151,21,19],[175,19,23],[200,22,20],[226,20,19],[250,19,21],[274,18,20],[298,20,17],[322,18,16],[344,16,17],[365,14,13],[385,11,11]],
  landing:[211,0],pads:[[195,0,62,35,.30,.015,-.01],[268,0,48,30,.28,-.015,.008]],
  relief:[[61,-21,37,15,1.2,.2],[100,21,39,16,-.7,-.1],[147,-22,39,16,1.5,.12],[196,23,38,17,1.0,-.2],[247,-20,42,17,-.9,.24],[295,22,38,17,1.4,-.12],[341,-20,36,15,1.6,.1]],
  green:{angle:-.22,rx:17.5,rz:13,offset:.10,profile:3,back:36,left:35,right:36,front:53,surround:[29,20,-6,0]},pots:[[197,-23,7.3,5.7,.1],[365,20,7.1,5.6,-.2]]}
].map(c=>({...c,route:study.routes[c.n].points,yards:study.routes[c.n].yards}));
function ellipse(p,rx,rz,angle=p.angle,irregular=0){const c=Math.cos(angle),s=Math.sin(angle);return Array.from({length:48},(_,i)=>{const a=i*Math.PI/24,r=1+irregular*(.62*Math.sin(3*a+.72)+.38*Math.cos(5*a-.1)),u=rx*r*Math.cos(a),v=rz*r*Math.sin(a);return point(p.x+c*u-s*v,p.z+s*u+c*v)})}
function curvedRing(vertices){return vertices.flatMap((b,i)=>{const a=vertices[(i+vertices.length-1)%vertices.length],c=vertices[(i+1)%vertices.length],d=vertices[(i+2)%vertices.length];return [0,1/3,2/3].map(t=>b.map((v,j)=>round(.5*((2*v)+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(-a[j]+3*v-3*c[j]+d[j])*t*t*t))))})}
const axes=(x,z,p)=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [dx*c+dz*s,-dx*s+dz*c]};
const shifted=(p,u,v)=>({x:p.x+u*Math.cos(p.angle)-v*Math.sin(p.angle),z:p.z+u*Math.sin(p.angle)+v*Math.cos(p.angle),angle:p.angle});
function makeHole(cfg){
 const {n,title,route,datum,bounds}=cfg,a=route[0],b=route.at(-1),yaw=Math.atan2(b[1]-a[1],b[0]-a[0])+cfg.rotation*Math.PI/180;
 const spec={slug:`tiplinks-hole-${n}`,name:`TIPLinks — Hole ${n}`,par:study.routes[n].par,courseId:`8b4b2b40-72a0-4b42-a632-30000000000${n}`,holeId:`8b4b2b40-72a0-4b42-a632-30000000001${n}`,transform:{yawRadians:yaw,translation:{x:a[0],y:datum,z:a[1]}}};
 const toWorld=(x,z,y=0)=>transformPoint({x,z,y},spec.transform),fromWorld=p=>transformPoint(p,spec.transform,true),rawHeight=(x,z)=>{const w=toWorld(x,z);return sampleHeight(w.x,w.z)-datum};
 const line=route.map(([x,z])=>fromWorld({x,y:datum,z})),segments=line.slice(1).map((p,i)=>{const a=line[i],dx=p.x-a.x,dz=p.z-a.z,len=Math.hypot(dx,dz);return {a,p,len,dx:dx/len,dz:dz/len}}),length=segments.reduce((sum,s)=>sum+s.len,0);
 function station(d,off=0){d=clamp(d,0,length);let seg=segments[0];for(const q of segments){seg=q;if(d<=q.len||q===segments.at(-1)){d=Math.min(d,q.len);break}d-=q.len}return {x:seg.a.x+seg.dx*d-seg.dz*off,z:seg.a.z+seg.dz*d+seg.dx*off,angle:Math.atan2(seg.dz,seg.dx)}}
 function cross(d,off){const p=station(d),a=station(d-18),b=station(d+18),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);return point(p.x-dz/n*off,p.z+dx/n*off)}
 const tee=station(0),center=station(length),gframe={...center,angle:center.angle+cfg.green.angle};
 const fairway=curvedRing([...cfg.sections.map(([d,l])=>cross(d,-l)),...cfg.sections.slice().reverse().map(([d,l,r])=>cross(d,r))]);
 const g=cfg.green,green=ellipse(gframe,g.rx,g.rz,gframe.angle,g.offset),surround=ellipse(shifted(gframe,g.surround[2],g.surround[3]),g.surround[0],g.surround[1],gframe.angle,.08);
 const pots=cfg.pots.map(([d,v,rx,rz,angle])=>{const p=station(d,v);return {...p,rx,rz,angle:p.angle+angle}});
 const sand=pots.map(p=>ellipse(p,p.rx,p.rz,p.angle,.09));
 const firstLanding=station(...cfg.landing),pins=[['centre','Centre',0,0],['front','Front left',-6,-3],['rear-right','Rear right',6,3]].map(([id,name,u,v])=>{const p=shifted(gframe,u,v);return {id,name,x:round(p.x),z:round(p.z)}});
 // Coastal water is outside the playable corridor. A clearly marked
 // out-of-bounds strip covers only the low coastal edge inside the rectangular
 // local field. The physical sea is rendered on the shared landscape.
 const coastLimit=[];
 for(let x=bounds.minX;x<=bounds.maxX;x+=2){let z=bounds.maxZ;if(rawHeight(x,z)+datum>=2)continue;while(z>bounds.minZ&&rawHeight(x,z-1)+datum<2)z--;coastLimit.push([x,z]);}
 if(coastLimit.length&&coastLimit.at(-1)[0]!==bounds.maxX){let x=bounds.maxX,z=bounds.maxZ;while(z>bounds.minZ&&rawHeight(x,z-1)+datum<2)z--;coastLimit.push([x,z])}
 const ob=coastLimit.length>2?[[[coastLimit[0][0]-1,bounds.maxZ],...coastLimit.filter(q=>q[1]<bounds.maxZ),[bounds.maxX,bounds.maxZ]]]:[];
 const source={...spec,localNumber:n,geometryRevision:`tiplinks-atlantic-v04-${n}-g1`,packageVersion:'2.0.0',layoutRevision:'standard-v1',northHeadingRadians:Math.atan2(Math.sin(-Math.PI/2-yaw),Math.cos(-Math.PI/2-yaw)),bounds,
  surfaces:{tee:[ellipse(tee,5.6,4.7,tee.angle,.03)],fairway:[fairway],surround:[surround],green:[green],sand,water:[],outOfBounds:ob},paths:[],trees:[],waterLevel:null,
  pinZone:ellipse(gframe,12,8.3,gframe.angle),aimPoints:n===6?[point(center.x,center.z)]:[point(firstLanding.x,firstLanding.z),point(center.x,center.z)],palette:{...original[0].palette},flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:cfg.yards}],pins,
  presentation:{rightsRef:'tiplinks-original',attribution:`The Irish Par — original TIPLinks Hole ${n} preview geometry`,descriptor:`TIPLinks Hole ${n} · ${title} · Atlantic Corridor V0.1`}};
 if(Math.abs(length/.9144-cfg.yards)>1)throw Error('Approved yardage changed');
 const pads=[[0,0,15,13,.42,.009,-.003],...cfg.pads].map(([d,v,rx,rz,inner,du,dv])=>{const p=station(d,v);return {...p,rx,rz,inner,du,dv,y:rawHeight(p.x,p.z)}});
 const relief=cfg.relief.map(([d,v,rx,rz,h,turn])=>{const p=station(d,v);return {...p,angle:p.angle+turn,rx,rz,h}});
 const boundary=(x,z)=>smoother(Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z)/12);
 const greenY=rawHeight(center.x,center.z);
 // Continuous landforms before mowing or sand: preserve the raw estate, then
 // model long directional ridges and swales that cross the fairway edges.
 // A quintic anisotropic transition into the putting contours has zero slope
 // and curvature at its anchors. No edge-distance collar or ring displacement.
 function greenTarget(u,v){
  const shape=[
   -.005*u-.017*v+.00032*v*v-.00025*u*u+.048*Math.tanh((u-.60*v)/6),
   -.009*u+.005*v+.00038*u*u-.00028*v*v+.062*Math.tanh((v+.38*u)/6),
   .004*u-.008*v+.00043*v*v-.00042*u*u+.057*Math.tanh((u+.50*v)/5.6),
   -.007*u+.004*v+.00034*v*v-.00028*u*u+.073*Math.tanh((v-.45*u)/6)
  ][g.profile];
  return greenY+shape;
 }
 function naturalHeight(x,z){
  const raw=rawHeight(x,z);let h=raw;
  for(const p of pads){const [u,v]=axes(x,z,p),r=Math.hypot(u/p.rx,v/p.rz);if(r<1)h+=clamp(p.y+p.du*u+p.dv*v-h,-2.5,2.5)*(1-smoother((r-p.inner)/(1-p.inner)))}
  for(const f of relief){const [u,v]=axes(x,z,f);if(Math.abs(u)<f.rx*3&&Math.abs(v)<f.rz*3)h+=f.h*bell(u,v,f.rx,f.rz)}
  const [u,v]=axes(x,z,gframe);
  // Different directional settings: a gathering dune valley, a low shelf
  // set into the descent, and a cross-slope saddle. Landforms extend beyond
  // the putting surface; the transition never follows a mowing outline.
  if(n===6){h+=1.3*bell(u-4,v+18,29,11)-.7*bell(u+10,v-17,30,11)}
  if(n===7){h+=1.65*bell(u+2,v+26,37,14)-1.4*bell(u-18,v-26,34,19)-.56*bell(u+23,v+6,23,13)}
  if(n===8){h+=.85*bell(u+5,v-24,39,15)-1.6*bell(u+8,v+22,42,19)+.45*bell(u-22,v-7,28,17)}
  if(n===9){h+=2.6*bell(u+9,v-23,41,14)+1.4*bell(u-19,v+21,25,15)-.8*bell(u+20,v+10,26,14)}
  const w=(1-smoother((Math.abs(u)-(g.rx+1))/( (u<0?g.front:g.back)-g.rx-1)))*(1-smoother((Math.abs(v)-(g.rz+1))/((v<0?g.left:g.right)-g.rz-1)));
  h+=(greenTarget(u,v)-h)*w;
  // H7: a narrow notch in the seaward shoulder, not a raised green or
  // changed coastline. Preserve the dune beyond this local sightline.
  // A shallow saddle across the existing approach crest exposes the flag
  // from the nominal landing without cutting the surrounding dune shoulders.
  
  return raw+(h-raw)*boundary(x,z);
 }
 // Seat each pot in an inclined local shoulder before carving its floor.
 // This absorbs the steep native cross-slope across the sand footprint rather
 // than cutting a metre-high step into one cell of surrounding terrain.
 const shelves=pots.map(p=>({...p,y:naturalHeight(p.x,p.z)}));
 function baseHeight(x,z){
  let h=naturalHeight(x,z);
  for(const p of shelves){
   const [u,v]=axes(x,z,p),r=Math.hypot(u/(p.rx+13),v/(p.rz+13));
   if(r>=1)continue;
   const gap=contains([x,z],green)?0:edgeDistance([x,z],green);
   h+=clamp(p.y+.025*u-.012*v-h,-.7,.7)*(1-smoother((r-.48)/.52))*smoother((gap-1)/6)*boundary(x,z);
  }
  return h;
 }
 // Physical, directional bunker faces facing the flag. Match the native
 // height at the outside of a long feather; no raised ring of grass.
 const frames=sand.map((ring,i)=>{
  const c={x:ring.reduce((s,p)=>s+p[0]/ring.length,0),z:ring.reduce((s,p)=>s+p[1]/ring.length,0)},d=Math.hypot(center.x-c.x,center.z-c.z),dir=[(center.x-c.x)/d,(center.z-c.z)/d],radius=Math.max(...ring.map(q=>Math.hypot(q[0]-c.x,q[1]-c.z)));
  const rim=sign=>{for(let t=.05;t<=radius+1;t+=.05){const q=[c.x+sign*t*dir[0],c.z+sign*t*dir[1]];if(!contains(q,ring))return q}throw Error('Invalid bunker centre')};
  const f=baseHeight(...rim(1)),r=baseHeight(...rim(-1)),floor=Math.min(baseHeight(c.x,c.z)-.55,f-(n===7&&i===2?1.95:1.48),r-.60);
  return {c,dir,ring,radius,floor,front:Math.max(f,floor+(n===7&&i===2?1.85:1.55)),rear:floor+Math.min(.87,Math.max(.55,r-floor)),inset:edgeDistance([c.x,c.z],ring)*.92};
 });
 function authorHeight(x,z){
  let h=baseHeight(x,z);const p=[x,z];
  for(const f of frames){const dx=x-f.c.x,dz=z-f.c.z,r=Math.hypot(dx,dz);if(r>f.radius+10)continue;
   const inside=contains(p,f.ring),d=edgeDistance(p,f.ring),side=ease(.5+.66*(dx*f.dir[0]+dz*f.dir[1])/Math.max(1,r)),rim=f.rear+(f.front-f.rear)*side;
   const gap=contains(p,green)?0:edgeDistance(p,green),protection=smoother((gap-1.4)/3.2),fade=boundary(x,z);
   // The exterior follows native terrain: feather only the rim correction,
   // rather than flattening the whole shoulder to a single rim elevation.
   let closest,nearest=Infinity;
   for(let j=0;j<f.ring.length;j++){const a=f.ring[j],b=f.ring[(j+1)%f.ring.length],ux=b[0]-a[0],uz=b[1]-a[1],t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz)),q=[a[0]+t*ux,a[1]+t*uz],dd=Math.hypot(x-q[0],z-q[1]);if(dd<nearest){closest=q;nearest=dd}}
   const radial=[closest[0]-f.c.x,closest[1]-f.c.z],rimMix=ease(.5+.66*(radial[0]*f.dir[0]+radial[1]*f.dir[1])/Math.max(1,Math.hypot(...radial))),edge=f.rear+(f.front-f.rear)*rimMix;
   const correction=clamp(edge-baseHeight(...closest),-1.4,1.4);
   const local=h+correction;
   const target=inside?local+(f.floor-local)*ease(d/f.inset):h+correction*(1-smoother(d/10));
   h+=(target-h)*protection*fade;
  }
  return h;
 }
 let geometry;function geometryFor(src){
  if(src.holeId!==source.holeId||src.geometryRevision!==source.geometryRevision)throw Error('Unknown front-nine hole revision');if(geometry)return geometry;
  const nx=bounds.maxX-bounds.minX+1,nz=bounds.maxZ-bounds.minZ+1,cm=[];
  for(let z=bounds.minZ;z<=bounds.maxZ;z++)for(let x=bounds.minX;x<=bounds.maxX;x++)cm.push(Math.round(authorHeight(x,z)*100));
  // Relax only cells that violate the construction grade ceiling. Do not
  // smooth any other green, fairway or dune features, and keep the estate
  // boundary fixed. This is an earthwork constraint, not engine physics.
  const playing=new Uint8Array(cm.length);
  const SG={surfaces:source.surfaces,paths:[],bounds};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const x=bounds.minX+i,z=bounds.minZ+j,lie=surfaceAt(SG,x,z);
   playing[j*nx+i]=lie==='green'||lie==='tee'?3:lie==='fairway'||lie==='surround'?2:lie==='sand'?1:0;
  }
  // Local earthwork constraints, not generic smoothing. Preserve every
  // cell unless an edge violates the walking/landing grade envelope.
  // Sand faces retain a separate, steeper allowance. Keep the pin core fixed.
  const edgeCap=(k,l)=>{const a=playing[k],b=playing[l];return a>=2&&b>=2?11:a>=2||b>=2?14:62};
  // Two discrete Lipschitz envelopes. Only height samples implicated in
  // excessive grades change, half the necessary correction each way.
  function envelope(sign,anchorsOnly=false){
   const out=cm.map((h,i)=>anchorsOnly&&playing[i]!==3?100000:sign*h);
   for(let pass=0;pass<Math.max(nx,nz);pass++){
    let changed=false;
    for(const reverse of [false,true])for(let j0=0;j0<nz;j0++)for(let i0=0;i0<nx;i0++){
     const j=reverse?nz-1-j0:j0,i=reverse?nx-1-i0:i0,k=j*nx+i;
     for(const l of [i>0?k-1:-1,i<nx-1?k+1:-1,j>0?k-nx:-1,j<nz-1?k+nx:-1]){
      if(l<0)continue;const h=out[l]+edgeCap(k,l);if(h<out[k]){out[k]=h;changed=true}
     }
    }if(!changed)break;
   }return out
  }
  const low=envelope(1),high=envelope(-1),coreLow=envelope(-1,true),coreHigh=envelope(1,true);
  for(let k=0;k<cm.length;k++)cm[k]=Math.round(clamp((low[k]-high[k])/2,-coreLow[k],coreHigh[k]));
  const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=source;
  geometry=validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor});return geometry;
 }
 return {spec,route,toWorld,fromWorld,rawHeight,station,length,firstLanding,sources:[source],geometryFor,naturalHeight,baseHeight,authorHeight};
}
export const newModules=configs.map(makeHole),newSources=newModules.flatMap(m=>m.sources),revisionNames=['atlantic-head-g1','atlantic-shelf-g1','atlantic-bay-g1','atlantic-inlet-g1'];
export const geometryFor=src=>{const m=newModules.find(m=>m.spec.holeId===src.holeId);if(!m)throw Error('Unknown front-nine source');return m.geometryFor(src)};
