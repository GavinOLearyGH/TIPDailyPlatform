// Pure, bounded data format. Numeric polygons in the same metre frame as the engine.
export const FORMAT='tipdaily-geometry/1.0.0';
export const MATERIALS=Object.freeze(['tee','fairway','surround','green','sand','water','outOfBounds']);
const fail=(s)=>{throw Error('Geometry: '+s)};
const check=(b,s)=>{if(!b)fail(s)};
const finite=(n)=>typeof n==='number'&&Number.isFinite(n);
const keys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const id=(s)=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(s);
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clamp=(a,b,c)=>Math.max(b,Math.min(a,c));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const eps=1e-7;
function segmentDistance(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz,t=len?clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len,0,1):0;return dist(p,[a[0]+t*dx,a[1]+t*dz])}
export function edgeDistance(p,ring){return Math.min(...ring.map((a,i)=>segmentDistance(p,a,ring[(i+1)%ring.length])))}
export function contains(p,ring){if(edgeDistance(p,ring)<eps)return true;let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function intersects(a,b,c,d){const x=orient(a,b,c),y=orient(a,b,d),z=orient(c,d,a),w=orient(c,d,b);return (x*y<0&&z*w<0)||[ [c,a,b],[d,a,b],[a,c,d],[b,c,d] ].some(([p,q,r])=>segmentDistance(p,q,r)<eps)}
function overlaps(a,b){return a.some(p=>contains(p,b))||b.some(p=>contains(p,a))||a.some((p,i)=>b.some((q,j)=>intersects(p,a[(i+1)%a.length],q,b[(j+1)%b.length])))}
function insideBounds([x,z],b){return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ}
function checkPoint(p,b){check(Array.isArray(p)&&p.length===2&&p.every(finite)&&insideBounds(p,b),'invalid/out-of-bounds point')}
function checkRing(r,b){check(Array.isArray(r)&&r.length>=3&&r.length<=128,'invalid polygon size');for(const p of r)checkPoint(p,b);let area=0;for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length];check(dist(a,c)>eps,'duplicate polygon point');area+=a[0]*c[1]-a[1]*c[0];for(let j=i+1;j<r.length;j++){if(j===i+1||(i===0&&j===r.length-1))continue;check(!intersects(a,c,r[j],r[(j+1)%r.length]),'self-intersecting polygon')}}check(Math.abs(area)>0.1,'degenerate polygon')}
export function surfaceAt(g,x,z){const p=[x,z];if(g.surfaces.outOfBounds.some(r=>contains(p,r)))return 'rough';for(const k of ['water','sand','green','tee','surround','fairway'])if(g.surfaces[k].some(r=>contains(p,r)))return k;for(const line of g.paths)for(let i=1;i<line.points.length;i++)if(segmentDistance(p,line.points[i-1],line.points[i])<=line.width/2)return 'path';return 'rough'}
export function groundAt(g,x,z){const b=g.bounds,t=g.heightfield;const u=clamp((x-b.minX)/t.spacing,0,t.nx-1),v=clamp((z-b.minZ)/t.spacing,0,t.nz-1),i=Math.min(t.nx-2,Math.floor(u)),j=Math.min(t.nz-2,Math.floor(v)),a=u-i,c=v-j,idx=j*t.nx+i;const A=t.cm[idx],B=t.cm[idx+1],D=t.cm[idx+t.nx],E=t.cm[idx+t.nx+1];return (a>=c?A+(B-A)*a+(E-B)*c:A+(E-D)*a+(D-A)*c)/100}
export function slopeAt(g,x,z,delta=1){return Math.hypot((groundAt(g,x+delta,z)-groundAt(g,x-delta,z))/(2*delta),(groundAt(g,x,z+delta)-groundAt(g,x,z-delta))/(2*delta))}
const POLY_KEYS=['format','courseId','holeId','geometryRevision','bounds','heightfield','surfaces','paths','trees','waterLevel','pinZone','aimPoints','palette','flagColor'];
export function validateGeometry(g){
 check(keys(g,POLY_KEYS)&&g.format===FORMAT,'unsupported geometry format/fields');
 check([g.courseId,g.holeId].every(x=>typeof x==='string'&&/^[0-9a-f-]{36}$/.test(x))&&id(g.geometryRevision),'invalid scope');
 const b=g.bounds;check(keys(b,['minX','maxX','minZ','maxZ'])&&Object.values(b).every(Number.isSafeInteger)&&b.maxX>b.minX&&b.maxZ>b.minZ&&Object.values(b).every(n=>Math.abs(n)<=1000),'invalid bounds');
 const h=g.heightfield;check(keys(h,['spacing','nx','nz','cm'])&&h.spacing===1&&h.nx===b.maxX-b.minX+1&&h.nz===b.maxZ-b.minZ+1&&h.nx*h.nz<=150000&&Array.isArray(h.cm)&&h.cm.length===h.nx*h.nz&&h.cm.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=5000),'invalid or incomplete heightfield');
 for(let j=0;j<h.nz;j++)for(let i=0;i<h.nx;i++){const q=j*h.nx+i;if(i&&Math.abs(h.cm[q]-h.cm[q-1])>65||j&&Math.abs(h.cm[q]-h.cm[q-h.nx])>65)fail('terrain grade discontinuity over 65%')}
 check(keys(g.surfaces,MATERIALS),'invalid material keys');
 for(const k of MATERIALS){const rings=g.surfaces[k];check(Array.isArray(rings)&&rings.length<=24,'too many rings');for(const r of rings)checkRing(r,b);for(let i=0;i<rings.length;i++)for(let j=i+1;j<rings.length;j++)check(!overlaps(rings[i],rings[j]),'overlapping '+k+' rings')}
 check(g.surfaces.green.length===1&&g.surfaces.tee.length>=1&&g.surfaces.fairway.length>=1,'missing tee/fairway/green');
 // Fairway/fringe nesting and overlaps are intentional; sand/water/OB must not conflict with each other or tee/green.
 for(const k of ['water','sand','outOfBounds'])for(const r of g.surfaces[k])for(const other of ['tee','green','water','sand','outOfBounds'])if(other!==k)for(const s of g.surfaces[other])check(!overlaps(r,s),'ambiguous '+k+'/'+other+' overlap');
 check(g.surfaces.water.length?finite(g.waterLevel):g.waterLevel===null,'water level must match geometry');
 if(g.waterLevel!==null)for(const ring of g.surfaces.water){for(const p of ring)check(Math.abs(groundAt(g,...p)-g.waterLevel)<=.2,'water shoreline elevation mismatch')}
 checkRing(g.pinZone,b);for(const p of g.pinZone)check(contains(p,g.surfaces.green[0])&&edgeDistance(p,g.surfaces.green[0])>=.3,'pin zone outside green');
 check(Array.isArray(g.paths)&&g.paths.length<=12,'invalid paths');for(const p of g.paths){check(keys(p,['points','width'])&&finite(p.width)&&p.width>=1&&p.width<=6&&p.points.length>=2&&p.points.length<=40,'invalid path');p.points.forEach(x=>checkPoint(x,b));for(let i=1;i<p.points.length;i++){const a=p.points[i-1],c=p.points[i],steps=Math.ceil(dist(a,c)*2);check(steps>0,'duplicate path point');for(let k=0;k<=steps;k++){const t=k/steps,x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t;for(const r of ['tee','fairway','surround','green','sand','water','outOfBounds'].flatMap(key=>g.surfaces[key]))check(!contains([x,z],r)&&edgeDistance([x,z],r)>p.width/2,'path overlaps playing surface or hazard')}}}
 check(Array.isArray(g.trees)&&g.trees.length<=80,'invalid trees');for(const t of g.trees){check(keys(t,['x','z','height'])&&finite(t.height)&&t.height>=2&&t.height<=18,'invalid tree');checkPoint([t.x,t.z],b);check(surfaceAt(g,t.x,t.z)==='rough','tree on incompatible material')}
 check(Array.isArray(g.aimPoints)&&g.aimPoints.length>=1&&g.aimPoints.length<=10,'invalid aim points');g.aimPoints.forEach(p=>checkPoint(p,b));
 check(keys(g.palette,['rough','fairway','surround','green','tee','sand','water'])&&Object.values(g.palette).every(x=>/^#[0-9a-fA-F]{6}$/.test(x)),'invalid palette');
 check(Array.isArray(g.flagColor)&&g.flagColor.length===3&&g.flagColor.every(x=>finite(x)&&x>=0&&x<=1),'invalid flag');
 return g
}
export function validatePlacements(g,hole){for(const tee of hole.tees){const p=tee.position;check(surfaceAt(g,p.x,p.z)==='tee'&&Math.abs(groundAt(g,p.x,p.z)-p.y)<1e-6,'invalid tee placement/elevation');check(!g.surfaces.outOfBounds.some(r=>contains([p.x,p.z],r)),'tee out of bounds')}
 for(const pin of hole.pins){const p=pin.position;check(pin.placementConstraintRef==='pin-zone'&&contains([p.x,p.z],g.pinZone)&&surfaceAt(g,p.x,p.z)==='green'&&edgeDistance([p.x,p.z],g.surfaces.green[0])>=3&&Math.abs(groundAt(g,p.x,p.z)-p.y)<1e-6,'invalid pin placement/elevation/clearance');for(const dx of [-1,0,1])for(const dz of [-1,0,1])check(slopeAt(g,p.x+dx,p.z+dz)<=.03+eps,'pin neighborhood too steep')}
}
// Explicit rigid transform only; no scaling. Reserved for future connected world.
export function transformPoint(p,{yawRadians,translation},inverse=false){check([yawRadians,translation.x,translation.y,translation.z,p.x,p.y,p.z].every(finite),'invalid transform');const c=Math.cos(yawRadians),s=Math.sin(yawRadians);if(inverse){const x=p.x-translation.x,z=p.z-translation.z;return {x:c*x+s*z,y:p.y-translation.y,z:-s*x+c*z}}return {x:c*p.x-s*p.z+translation.x,y:p.y+translation.y,z:s*p.x+c*p.z+translation.z}}
export function authorGeometry(src){const b=src.bounds,t=src.terrain;check(keys(t,['base','ramp','crossSlope','mounds'])&&[t.base,t.crossSlope,...t.ramp,...t.mounds.flat()].every(finite)&&t.ramp.length===3&&t.ramp[1]>t.ramp[0]&&t.mounds.every(m=>m.length===5&&m[2]>0&&m[3]>0),'invalid terrain source');
 const nx=b.maxX-b.minX+1,nz=b.maxZ-b.minZ+1;check(Number.isSafeInteger(nx)&&Number.isSafeInteger(nz)&&nx>=2&&nz>=2&&nx*nz<=150000,'grid budget exceeded');
 const cm=[];for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++){
  let y=t.base+t.ramp[2]*smooth((x-t.ramp[0])/(t.ramp[1]-t.ramp[0]))+z*t.crossSlope;
  for(const [cx,cz,rx,rz,a] of t.mounds)y+=a*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
  for(const ring of src.surfaces.sand)if(contains([x,z],ring))y-=src.bunkerDepth*smooth(edgeDistance([x,z],ring)/4);
  for(const ring of src.surfaces.water){const p=[x,z],f=contains(p,ring)?1:1-smooth(edgeDistance(p,ring)/8);y=y*(1-f)+src.waterLevel*f}
  cm.push(Math.round(y*100));
 }
 const {courseId,holeId,geometryRevision,bounds,surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor}=src;
 return validateGeometry({format:FORMAT,courseId,holeId,geometryRevision,bounds,heightfield:{spacing:1,nx,nz,cm},surfaces,paths,trees,waterLevel,pinZone,aimPoints,palette,flagColor})
}
// Preview-only future topology validation. Does not enable connected-course play:
// a separate world provider must validate terrain seams, shared hazards and traversal.
export function validateTopology(nodes,edges){
 check(Array.isArray(nodes)&&nodes.length>0&&nodes.length<=100&&Array.isArray(edges)&&edges.length<=300,'invalid topology');
 const ids=new Set(),footprints=[];
 for(const node of nodes){
  check(keys(node,['holeId','bounds','transform'])&&typeof node.holeId==='string'&&!ids.has(node.holeId),'duplicate/missing topology node');
  const b=node.bounds;check(keys(b,['minX','maxX','minZ','maxZ'])&&Object.values(b).every(finite)&&b.minX<b.maxX&&b.minZ<b.maxZ,'invalid topology bounds');
  ids.add(node.holeId);const ring=[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]].map(([x,z])=>{const p=transformPoint({x,y:0,z},node.transform);return [p.x,p.z]});
  check(!footprints.some(r=>overlaps(r,ring)),'overlapping standalone footprints');footprints.push(ring);
 }
 const seen=new Set();for(const edge of edges){check(Array.isArray(edge)&&edge.length===2&&edge[0]!==edge[1]&&edge.every(id=>ids.has(id)),'unknown/self topology edge');const k=edge.join('/');check(!seen.has(k),'duplicate topology edge');seen.add(k)}
 return true
}
