// TIPLinks Coastal Corridor Reconstruction V0.1 — original H7–9 authored on V0.3 estate.
// Metres, existing terrain datum, standalone course data only. No engine rules.
import {FORMAT,validateGeometry,transformPoint,contains,edgeDistance} from '../construction/geometry.mjs';
import {sampleHeight} from '../terrain/model.mjs';
import {sources as original} from './opening-g2.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)},smoother=v=>{v=clamp(v);return v*v*v*(10+v*(-15+6*v))};
const round=v=>Math.round(v*100)/100,point=(x,z)=>[round(x),round(z)],yd=v=>v*.9144;
const bell=(u,v,rx,rz)=>Math.exp(-((u/rx)**2+(v/rz)**2));
const configs=[
 {n:7,title:'The Dune Passage',route:[[410,305],[563.6,407.9],[610,625]],yards:445,datum:34,rotation:2,bounds:{minX:-19,maxX:423,minZ:-123,maxZ:32},
  // Shoulder-to-valley corridor. Open left approach, a strategic inside-turn pot.
  sections:[[17,6,7],[32,11,10],[58,14,16],[83,19,16],[112,22,16],[138,20,15],[159,19,19],[180,23,20],[208,23,20],[233,19,22],[258,17,24],[284,19,19],[308,20,17],[331,22,16],[354,18,19],[374,15,16],[393,12,12]],
  landing:[205,0],pads:[[187,0,59,34,.43,.025,-.013],[255,0,45,32,.32,-.035,.012]],
  relief:[[58,-22,34,16,2.25,-.3],[90,18,30,15,-.85,.12],[126,-25,46,18,3.45,-.1],[165,22,36,18,1.75,.2],[196,-21,42,17,.85,.3],[225,20,38,17,-.9,-.13],[260,-22,52,17,3.0,-.2],[300,23,36,16,1.8,.25],[335,-18,32,22,-.85,.15],[365,23,42,17,2.6,.06]],
  green:{angle:-.28,rx:18,rz:13,offset:.12,profile:0,back:37,left:37,right:46,front:56,surround:[30,20,-7,-2]},
  pots:[[157,19,7.4,6.2,.1],[217,-21,7.4,6.1,-.16],[389,19,7.2,6.0,.22]],
 },
 {n:8,title:'The Falling Fairway',route:[[745,655],[776.9,830.7],[700,935]],yards:337,datum:30,rotation:3,bounds:{minX:-19,maxX:320,minZ:-108,maxZ:28},
  // Wide downhill shelf with a lower right channel and a more direct left line.
  sections:[[16,6,8],[33,11,13],[58,16,17],[81,19,20],[105,22,18],[128,23,20],[147,20,22],[166,23,20],[186,23,20],[207,19,21],[226,18,22],[244,15,18],[263,16,18],[281,12,14],[297,11,10]],
  landing:[190,1],pads:[[171,0,67,36,.31,-.025,.013],[214,0,63,35,.24,-.175,.012]],
  relief:[[45,-20,34,16,2.25,-.2],[75,20,34,16,2.45,.2],[110,-25,32,17,2.2,-.15],[132,16,40,14,-.9,.25],[164,-17,42,20,.65,-.2],[185,19,35,19,-.8,.22],[220,-22,38,18,2.8,-.2],[245,22,39,16,1.8,.2],[269,-20,35,17,-.72,.2]],
  green:{angle:.34,rx:17.5,rz:13.8,offset:.085,profile:1,back:29,left:27,right:29,front:43,surround:[28,21,-6,1]},
  pots:[[168,-16,7.7,6.3,-.1],[294,-20,7.6,6.1,.3]],
 },
 {n:9,title:'The Saddle',route:[[855,870],[972.7,820.9],[1120,810]],yards:301,datum:26,rotation:4,bounds:{minX:-19,maxX:315,minZ:-75,maxZ:29},
  // Tight inside corner and a wide outside shoulder; a short positional finish.
  sections:[[16,7,7],[31,12,12],[54,16,16],[77,18,20],[101,22,19],[124,20,22],[143,21,23],[158,18,23],[175,17,21],[193,16,22],[210,19,19],[229,19,16],[247,15,14],[264,12,12]],
  landing:[177,5],pads:[[167,4,67,38,.31,.080,-.024]],
  relief:[[44,-20,36,15,2.3,-.32],[70,17,34,16,-.65,.25],[101,-24,44,16,3.0,.08],[131,19,40,19,.7,.3],[160,-21,36,17,1.4,-.18],[187,23,42,17,2.45,.12],[213,-15,30,20,-.8,.16],[245,22,35,14,2.9,.16]],
  green:{angle:-.23,rx:16.8,rz:13.5,offset:.10,profile:2,back:32,left:34,right:39,front:53,surround:[27,20,-7,0]},
  pots:[[143,-20,7.3,6.0,.2],[254,-18,7,6.1,-.22]],
 }
];
function ellipse(p,rx,rz,angle=p.angle,irregular=0){const c=Math.cos(angle),s=Math.sin(angle);return Array.from({length:48},(_,i)=>{const a=i*Math.PI/24,r=1+irregular*(.62*Math.sin(3*a+.72)+.38*Math.cos(5*a-.1)),u=rx*r*Math.cos(a),v=rz*r*Math.sin(a);return point(p.x+c*u-s*v,p.z+s*u+c*v)})}
function curvedRing(vertices){return vertices.flatMap((b,i)=>{const a=vertices[(i+vertices.length-1)%vertices.length],c=vertices[(i+1)%vertices.length],d=vertices[(i+2)%vertices.length];return [0,1/3,2/3].map(t=>b.map((v,j)=>round(.5*((2*v)+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(-a[j]+3*v-3*c[j]+d[j])*t*t*t))))})}
const axes=(x,z,p)=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);return [dx*c+dz*s,-dx*s+dz*c]};
const shifted=(p,u,v)=>({x:p.x+u*Math.cos(p.angle)-v*Math.sin(p.angle),z:p.z+u*Math.sin(p.angle)+v*Math.cos(p.angle),angle:p.angle});
function makeHole(cfg){
 const {n,title,route,datum,bounds}=cfg,a=route[0],b=route.at(-1),yaw=Math.atan2(b[1]-a[1],b[0]-a[0])+cfg.rotation*Math.PI/180;
 const spec={slug:`tiplinks-hole-${n}`,name:`TIPLinks — Hole ${n}`,par:4,courseId:`8b4b2b40-72a0-4b42-a632-30000000000${n}`,holeId:`8b4b2b40-72a0-4b42-a632-30000000001${n}`,transform:{yawRadians:yaw,translation:{x:a[0],y:datum,z:a[1]}}};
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
 const source={...spec,localNumber:n,geometryRevision:`tiplinks-coastal-corridor-${n}-g2`,packageVersion:'1.1.0',layoutRevision:'standard-v1',northHeadingRadians:Math.atan2(Math.sin(-Math.PI/2-yaw),Math.cos(-Math.PI/2-yaw)),bounds,
  surfaces:{tee:[ellipse(tee,5.6,4.7,tee.angle,.03)],fairway:[fairway],surround:[surround],green:[green],sand,water:[],outOfBounds:[]},paths:[],trees:[],waterLevel:null,
  pinZone:ellipse(gframe,12,8.3,gframe.angle),aimPoints:[point(firstLanding.x,firstLanding.z),point(center.x,center.z)],palette:{...original[0].palette},flagColor:[1,1,.95],tees:[{id:'standard',name:'Standard',x:0,z:0,yardage:cfg.yards}],pins,
  presentation:{rightsRef:'tiplinks-original',attribution:`The Irish Par — original TIPLinks Hole ${n} preview geometry`,descriptor:`TIPLinks Hole ${n} · ${title} · Coastal Corridor Reconstruction V0.1`}};
 if(Math.round(length/.9144)!==cfg.yards)throw Error('Approved yardage changed');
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
   .010*u-.008*v+.00032*v*v-.00022*u*u+.068*Math.tanh((u-.60*v)/6),
   -.009*u+.005*v+.00038*u*u-.00028*v*v+.062*Math.tanh((v+.38*u)/6),
   .004*u-.008*v+.00043*v*v-.00042*u*u+.057*Math.tanh((u+.50*v)/5.6)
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
  if(n===7){h+=2.45*bell(u+2,v+26,37,14)-1.4*bell(u-18,v-26,34,19)-.56*bell(u+23,v+6,23,13)}
  if(n===8){h+=.85*bell(u+5,v-24,39,15)-1.6*bell(u+8,v+22,42,19)+.45*bell(u-22,v-7,28,17)}
  if(n===9){h+=2.6*bell(u+9,v-23,41,14)+1.4*bell(u-19,v+21,25,15)-.8*bell(u+20,v+10,26,14)}
  const w=(1-smoother((Math.abs(u)-(g.rx+1))/( (u<0?g.front:g.back)-g.rx-1)))*(1-smoother((Math.abs(v)-(g.rz+1))/((v<0?g.left:g.right)-g.rz-1)));
  h+=(greenTarget(u,v)-h)*w;
  // H7: a narrow notch in the seaward shoulder, not a raised green or
  // changed coastline. Preserve the dune beyond this local sightline.
  // A shallow saddle across the existing approach crest exposes the flag
  // from the nominal landing without cutting the surrounding dune shoulders.
  if(n===7)h-=1.22*bell(x-329,z+29,19,12);
  if(n===9)h-=.86*bell(x-200,z+24.6,17,14);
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
  const f=baseHeight(...rim(1)),r=baseHeight(...rim(-1)),floor=Math.min(baseHeight(c.x,c.z)-.55,f-1.48,r-.60);
  return {c,dir,ring,radius,floor,front:Math.max(f,floor+1.55),rear:floor+Math.min(.87,Math.max(.55,r-floor)),inset:edgeDistance([c.x,c.z],ring)*.92};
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
  for(let pass=0;pass<24;pass++){
   let changed=0;
   for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){
    const k=j*nx+i;
    for(const l of [k+1,k+nx]){const delta=cm[l]-cm[k];if(Math.abs(delta)<=60)continue;
     const sign=Math.sign(delta),amount=Math.ceil((Math.abs(delta)-60)/2);
     if(l%nx===nx-1||l>=nx*(nz-1)){cm[k]+=sign*(Math.abs(delta)-60)}
     else {cm[k]+=sign*amount;cm[l]-=sign*amount}
     changed++;
    }
   }
   if(!changed)break;
  }
  const {courseId,holeId,geometryRevision,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=source;
  geometry=validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor});return geometry;
 }
 return {spec,route,toWorld,fromWorld,rawHeight,station,length,firstLanding,sources:[source],geometryFor,naturalHeight,baseHeight,authorHeight};
}
export const newModules=configs.map(makeHole),newSources=newModules.flatMap(m=>m.sources),revisionNames=['dune-passage-g2','falling-fairway-g2','saddle-g2'];
export const geometryFor=src=>{const m=newModules.find(m=>m.spec.holeId===src.holeId);if(!m)throw Error('Unknown front-nine source');return m.geometryFor(src)};
