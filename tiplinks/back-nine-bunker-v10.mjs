// Phase C: local pot and dune-cut architecture from the exact V37 field.
// Existing mowing outlines, pin/tee positions, green complex topography and
// the Phase A fairway proper are anchors. Sand is an intentional new lie in
// selected landing/lay-up zones; non-sand short grass is never regraded.
import {modules,sources} from './homeward-ridge-v01.mjs';
import {contains,edgeDistance,groundAt,slopeAt,validateGeometry,validatePlacements} from '../construction/geometry.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
const round=v=>Math.round(v*100)/100;
const gap=(p,r)=>contains(p,r)?0:edgeDistance(p,r);
const centre=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0]);
// [station yd, signed lateral offset metres, along and across radii metres,
// face depth target metres, face ramp metres, irregularity seed].
// Compact, staggered strategic cuts, not symmetrical green decoration.
export const additions=[
 [[175,17,5.6,4.4,2.15,3.7,1]], // short four: challenge the safer short-drive shelf
 [[346,22.5,6.5,4.7,1.95,3.3,2]], // coastal four: defend the low lay-up angle
 [], // 215 yd headland: already three hazards, preserve running entrance
 [[322,14,6.6,4.6,2.15,3.7,0]], // par five: second-shot lay-up choice
 [[354,23.5,7.0,4.8,2.15,3.8,2],[490,-24,6.6,4.7,2.0,3.5,1]], // downhill five: alternate sides, preserve central run
 [[175,-21,5.7,4.5,2.15,3.5,0]], // crossed grain: challenge short left landing line
 [], // saddle: preserve its playable entry
 [], // rising diagonal: already five
 [] // homeward: already six
];
// Depth and face-width per existing bunker. The broader dune cuts retain
// a relaxed floor; compact strategic pots demand higher loft and recovery.
// Ahead of greens, keep face depths subordinate to the approved green relief.
const existing=[
 [[2.25,3.8],[2.05,3.4],[1.82,3.0],[2.30,3.8]],
 [[2.18,3.8],[2.24,3.9],[1.85,3.1],[1.88,3.2]],
 [[1.95,3.3],[2.15,3.7],[1.72,3.0]],
 [[2.24,3.9],[2.08,3.5],[2.12,3.6],[1.85,3.2],[1.95,3.3]],
 [[2.25,3.9],[2.15,3.7],[2.22,3.8],[1.85,3.2],[1.92,3.3]],
 [[2.18,3.8],[2.28,3.9],[1.92,3.3],[1.88,3.1]],
 [[2.00,3.3],[2.17,3.6],[1.82,3.1]],
 [[2.05,3.5],[2.25,3.9],[2.15,3.7],[1.93,3.3],[1.86,3.2]],
 [[2.20,3.8],[2.25,3.9],[2.15,3.7],[2.05,3.5],[1.88,3.2],[1.95,3.3]]
];
const outlines=[[1,.91,1.12,.97,.92,1.05,.88,1.02],[1.04,1.15,.90,.94,1.08,.86,.97,1.03],[.94,1.08,1.09,.88,1.02,.98,1.13,.89]];
function outline(c,p,rx,rz,seed){
 const a=Math.atan2(p.z-c[1],p.x-c[0]),u=Math.cos(a),v=Math.sin(a),shape=outlines[seed];
 return Array.from({length:48},(_,j)=>{const t=j*2*Math.PI/48,s=j/6,k=Math.floor(s),d=shape[k]+(shape[(k+1)%8]-shape[k])*smooth(s-k),x=rx*Math.cos(t)*d,z=rz*Math.sin(t)*d;return [round(c[0]+u*x-v*z),round(c[1]+v*x+u*z)]});
}
const direction=(c,p)=>{const l=Math.hypot(p.x-c[0],p.z-c[1]);return [(p.x-c[0])/l,(p.z-c[1])/l]};
function rim(c,dir,ring){let t=.05;while(t<40&&contains(c.map((v,k)=>v+t*dir[k]),ring))t+=.05;return c.map((v,k)=>v+t*dir[k])}
export function frames(src,g){
 const pin=src.pins.find(p=>p.id==='centre');
 return g.surfaces.sand.map((ring,i)=>{
  const c=centre(ring),dir=direction(c,pin),front=rim(c,dir,ring),back=rim(c,dir.map(t=>-t),ring),sides=[[-dir[1],dir[0]],[dir[1],-dir[0]]].map(q=>rim(c,q,ring)),frontY=groundAt(g,...front),centreY=groundAt(g,...c);
  const exits=[back,...sides].map(q=>({q,y:groundAt(g,...q)})).sort((a,b)=>a.y-b.y);
  return {ring,i,c,dir,front,back,sides,frontY,centreY,exits};
 });
}
function newRings(m,g,h,marks){
 const pin=h.pins.find(p=>p.pinId==='centre').position,forms=[];
 for(const [d,off,rx,rz,lip,ramp,seed] of marks){
  const t=m.station(d),a=m.station(d-4),b=m.station(d+4),l=Math.hypot(b.x-a.x,b.z-a.z),c=[round(t.x-(b.z-a.z)/l*off),round(t.z+(b.x-a.x)/l*off)],r=outline(c,pin,rx,rz,seed);
  const blockers=[...g.surfaces.green,...g.surfaces.surround,...g.surfaces.tee,...g.surfaces.water,...g.surfaces.outOfBounds,...g.surfaces.sand,...forms.map(f=>f.ring)];
  if(!r.every(p=>Math.min(p[0]-g.bounds.minX,g.bounds.maxX-p[0],p[1]-g.bounds.minZ,g.bounds.maxZ-p[1])>=4&&blockers.every(b=>gap(p,b)>=3)))throw Error('Unsafe new bunker H'+h.localNumber+' '+c+' min clearance '+Math.min(...r.flatMap(p=>blockers.map(b=>gap(p,b)))));
  forms.push({ring:r,lip,ramp});
 }
 return forms;
}
function sculpt(g,cm,p,design,isNew,worldY){
 const {ring,c,dir,frontY,centreY,exits}=p,{nx,nz}=g.heightfield,b=g.bounds,[targetLip,frontRamp]=design,feather=5.5;
 const x0=Math.max(0,Math.floor(Math.min(...ring.map(q=>q[0]))-b.minX-feather-2)),x1=Math.min(nx-1,Math.ceil(Math.max(...ring.map(q=>q[0]))-b.minX+feather+2));
 const z0=Math.max(0,Math.floor(Math.min(...ring.map(q=>q[1]))-b.minZ-feather-2)),z1=Math.min(nz-1,Math.ceil(Math.max(...ring.map(q=>q[1]))-b.minZ+feather+2));
 const W=x1-x0+1,H=z1-z0+1,N=W*H,base=new Int32Array(N),want=new Int32Array(N),fixed=new Uint8Array(N),sand=new Uint8Array(N);
 const protectedRings=[...g.surfaces.green,...g.surfaces.tee,...g.surfaces.outOfBounds,...g.surfaces.water,...g.surfaces.sand.filter(r=>r!==ring)];
 const short=[...g.surfaces.fairway,...g.surfaces.surround];
 // Keep floor depth physically plausible and above the estate water level.
 // Retain native crest, avoid excessive lowering of established pots.
 const floor=Math.max(2-worldY,Math.min(isNew?centreY-1.10:centreY+.08,frontY-targetLip,exits[0].y-.40));
 const lip=clamp(frontY-floor,1.65,2.45),exit=clamp(exits[0].y-floor,.38,.80);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const k=j*W+i,ix=x0+i,iz=z0+j,n=iz*nx+ix,q=[b.minX+ix,b.minZ+iz],xd=q[0]-c[0],zd=q[1]-c[1],r=Math.hypot(xd,zd),de=edgeDistance(q,ring);
  base[k]=want[k]=cm[n];sand[k]=contains(q,ring)?1:0;
  if(i===0||j===0||i===W-1||j===H-1||ix<=1||iz<=1||ix>=nx-2||iz>=nz-2||(!sand[k]&&(de>=feather||short.some(r=>contains(q,r))))||protectedRings.some(r=>gap(q,r)<=1.6)){fixed[k]=1;continue}
  const f=smooth(.5+.72*(xd*dir[0]+zd*dir[1])/Math.max(.1,r)),edge=floor+exit+(lip-exit)*f;
  if(sand[k]){
   // Broad central plateau, low rear/side slope, high directional sand face.
   // Use native rim heights to blend into approved short-grass anchors;
   // the interior face can be steep without inventing a separate wall.
   const ramp=1.35+f*(frontRamp-1.35);
   const weight=1-smooth(de/ramp);
   want[k]=Math.round(100*(floor+(edge-floor)*weight));
  }else{
   // Rough-only shoulder, tightly localized. The native dune remains the
   // crest; small cut/raise blends the lip into it, not a separate ring.
   const w=(1-smooth(de/feather))*Math.min(...protectedRings.map(r=>smooth((gap(q,r)-1.6)/3.4)),1)*Math.min(...short.map(r=>smooth(gap(q,r)/2.5)),1);
   want[k]=Math.round(base[k]+(100*edge-base[k])*w*.65);
  }
 }
 const lim=(a,b)=>sand[a]||sand[b]?65:Math.max(18,Math.abs(base[a]-base[b]));
 function envelope(sign,anchors){
  const v=Int32Array.from(want,(h,k)=>anchors&&!fixed[k]?100000:sign*(fixed[k]?base[k]:h));
  for(let pass=0;pass<W+H;pass++){let moved=false;for(const reverse of [false,true])for(let jj=0;jj<H;jj++)for(let ii=0;ii<W;ii++){
   const i=reverse?W-1-ii:ii,j=reverse?H-1-jj:jj,k=j*W+i;
   for(const l of [i?k-1:-1,i<W-1?k+1:-1,j?k-W:-1,j<H-1?k+W:-1])if(l>=0){const t=v[l]+lim(k,l);if(t<v[k]){v[k]=t;moved=true}}
  }if(!moved)break}
  return v;
 }
 const low=envelope(1,false),high=envelope(-1,false),amin=envelope(-1,true),amax=envelope(1,true);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(!fixed[k])cm[(z0+j)*nx+x0+i]=Math.round(clamp((low[k]-high[k])/2,-amin[k],amax[k]))}
}
function refine(m,old,h,i){
 const added=newRings(m,old,h,additions[i]),surfaces={...old.surfaces,sand:[...old.surfaces.sand,...added.map(p=>p.ring)]},cm=old.heightfield.cm.slice(),g={...old,surfaces};
 const pin=h.pins.find(p=>p.pinId==='centre').position,src={pins:[{id:'centre',x:pin.x,z:pin.z}]};
 for(const p of frames(src,g)){
  const isNew=p.i>=old.surfaces.sand.length,design=isNew?[added[p.i-old.surfaces.sand.length].lip,added[p.i-old.surfaces.sand.length].ramp]:existing[i][p.i];
  sculpt(g,cm,p,design,isNew,m.spec.transform.translation.y);
 }
 const result=validateGeometry({...g,geometryRevision:'tiplinks-h'+(i+10)+'-back-nine-phase-c-v10',heightfield:{...old.heightfield,cm}});
 validatePlacements(result,h);return result;
}
export function authorBackNineBunkers(baseline){
 const revised=[],byId=new Map();
 for(let i=9;i<18;i++){
  const manifest=baseline.packages[i].manifest,old=JSON.parse(baseline.artifacts.find(a=>a[0]===manifest.artifacts[0].sha256)[1]),h=manifest.holes[0],m=modules[i];
  const g=refine(m,old,h,i-9),source={...sources[i],...g,localNumber:i+1,packageVersion:'2.2.0',layoutRevision:'standard-v2',tees:h.tees.map(t=>({id:t.teeId,name:t.name,x:t.position.x,z:t.position.z,yardage:t.yardage})),pins:h.pins.map(p=>({id:p.pinId,name:p.name,x:p.position.x,z:p.position.z})),presentation:{...sources[i].presentation,descriptor:'TIPLinks Hole '+(i+1)+' · Back Nine Bunker Architecture V1.0'}};
  revised.push(source);byId.set(h.holeId,g);
 }
 return {sources:revised,geometryFor:s=>byId.get(s.holeId)};
}
