import {assertShape,MODE_IDS} from './schema.mjs';
import {courseTimeZone} from './clock.mjs';
import {requireContract as check, same, digestJSON, sha256Bytes, frozenJSON} from './canonical.mjs';
export const COURSE_CONTRACT_VERSION='1.0.0';
export function indexBy(values,key,description=key) {
  const map=new Map();
  for (const v of values) {
    check(!map.has(v[key]),'duplicate-id','Duplicate '+description+': '+v[key]); map.set(v[key],v);
  }
  return map;
}
export function getRef(map,id,description) {
  check(map.has(id),'invalid-reference','Unknown '+description+': '+id); return map.get(id);
}
export function unique(values,description) { check(new Set(values).size===values.length,'duplicate-id','Duplicate '+description); }
const artifactPath = /^(?:[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/;
function assertBounds(point,frame) {
  for (const axis of ['x','y','z']) check(point[axis]>=frame.min[axis]&&point[axis]<=frame.max[axis],'invalid-coordinate','Coordinate outside declared bounds');
}
export function assertManifest(m) {
  assertShape('course-manifest',m); courseTimeZone(m.timeZone);
  unique([m.slug,...m.aliases],'route slug/alias');
  check(m.slug.match(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)&&m.aliases.every(a=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a)),'invalid-route','Noncanonical route slug');
  for (const axis of ['x','y','z']) check(m.frame.min[axis]<m.frame.max[axis],'invalid-coordinate','Invalid frame bounds');
  assertBounds(m.frame.origin,m.frame);
  const artifacts=indexBy(m.artifacts,'artifactId'),holes=indexBy(m.holes,'holeId'),layouts=indexBy(m.layouts,'layoutId'),modes=indexBy(m.modes,'modeId');
  indexBy(m.engine.supportedBuilds,'buildId');
  unique(m.artifacts.map(a=>a.path.toLowerCase()),'artifact path (case-insensitive)');
  for (const a of m.artifacts) {
    check(artifactPath.test(a.path)&&!a.path.split('/').some(s=>s==='.'||s==='..'),'invalid-path','Unsafe artifact path');
    check(m.purpose!=='synthetic-fixture'||a.kind==='descriptor','fixture-only','Fixtures may only contain non-renderable descriptors');
    check(m.purpose!=='playable'||a.kind!=='descriptor','invalid-artifact','Playable geometry/assets cannot be mock descriptors');
  }
  function assetRefs(ids,visibility) {
    unique(ids,'asset reference');
    for (const id of ids) { const a=getRef(artifacts,id,'asset'); check(visibility!=='public'||a.visibility==='public','visibility-conflict','Public resource references restricted asset'); }
  }
  for (const h of m.holes) {
    check(h.courseId===m.courseId,'wrong-course','Hole owner differs from package');
    check(h.frameId===m.frame.frameId,'invalid-reference','Unknown hole frame');
    const geometry=getRef(artifacts,h.geometryArtifactId,'geometry');
    check(geometry.revision===h.geometryRevision&&(m.purpose==='synthetic-fixture'||geometry.kind==='geometry'),'geometry-revision','Geometry kind/revision mismatch');
    assetRefs([h.geometryArtifactId,...h.assetIds],h.visibility);
    indexBy(h.tees,'teeId'); indexBy(h.pins,'pinId');
    for (const x of [...h.tees,...h.pins]) assertBounds(x.position,m.frame);
    if(h.availability==='active') check(h.tees.some(t=>t.availability==='active')&&h.pins.some(p=>p.availability==='active'),'unavailable-hole','Active hole requires active tee and pin');
  }
  for (const l of m.layouts) {
    unique(l.slots.map(s=>s.holeId),'layout hole');
    unique(l.slots.map(s=>s.localNumber),'local hole number');
    l.slots.forEach((s,i)=>{
      check(s.position===i+1,'invalid-layout','Ordered positions must be contiguous starting at 1');
      const h=getRef(holes,s.holeId,'hole'),t=getRef(indexBy(h.tees,'teeId'),s.teeId,'tee');
      check(l.visibility!=='public'||h.visibility==='public','visibility-conflict','Public layout includes restricted hole');
      if(l.availability==='active') check(h.availability==='active'&&t.availability==='active','unavailable-hole','Active layout includes inactive hole/tee');
    });
  }
  check(m.capabilities.connectedWorld===Object.hasOwn(m,'world'),'capability-conflict','Connected-world descriptor required exactly when supported');
  if(m.world) {
    check(m.world.frameId===m.frame.frameId,'invalid-reference','Unknown world frame');
    const a=getRef(artifacts,m.world.artifactId,'world'), topology=getRef(artifacts,m.world.topologyArtifactId,'topology');
    check(a.revision===m.world.revision&&(m.purpose==='synthetic-fixture'||a.kind==='world'),'geometry-revision','World revision/kind mismatch');
    unique(m.world.transforms.map(t=>t.holeId),'world transform hole');
    for(const t of m.world.transforms) {getRef(holes,t.holeId,'world hole');assertBounds(t.translation,m.frame);}
    check(m.world.transforms.length===m.holes.length,'invalid-world','All holes require world transforms');
    if(m.visibility==='public') check(a.visibility==='public'&&topology.visibility==='public','visibility-conflict','Public world contains restricted assets');
  }
  for(const modeId of MODE_IDS) {
    const mode=getRef(modes,modeId,'mode');
    if(!mode.available) { if(mode.layoutId) getRef(layouts,mode.layoutId,'layout'); continue; }
    check(m.lifecycle==='active','unavailable-mode','Only active package may declare available modes');
    const l=getRef(layouts,mode.layoutId,'mode layout');
    check(l.availability==='active','unavailable-mode','Mode layout inactive');
    const min={play1:1,play3:3,play9:9,play18:18,'choose-hole':1,'driving-range':1,'cross-country':1}[modeId];
    check(l.slots.length>=min,'unavailable-mode','Insufficient holes for '+modeId);
    if(modeId==='cross-country') check(m.capabilities.connectedWorld,'capability-conflict','Cross-country requires connected world');
    else if(modeId==='driving-range') check(m.capabilities.drivingRange,'capability-conflict','Driving range capability missing');
    else check(m.capabilities.standalone,'capability-conflict','Standalone capability missing');
  }
  assetRefs(m.presentation.assetIds,m.visibility);
  return m;
}
export async function sealPackage(manifest) {
  assertManifest(manifest);
  const value=frozenJSON(manifest);
  return frozenJSON({manifest:value,manifestSha256:await digestJSON(value)});
}
export async function assertPackage(pkg) {
  assertShape('course-package',pkg); assertManifest(pkg.manifest);
  check(await digestJSON(pkg.manifest)===pkg.manifestSha256,'digest-mismatch','Manifest checksum mismatch');
  return pkg;
}
export function courseReference(pkg) {
  return frozenJSON({courseId:pkg.manifest.courseId,packageVersion:pkg.manifest.packageVersion,manifestSha256:pkg.manifestSha256});
}
export async function verifyArtifacts(pkg, bytesByArtifactId) {
  await assertPackage(pkg);
  check(bytesByArtifactId instanceof Map&&bytesByArtifactId.size===pkg.manifest.artifacts.length,'invalid-artifact','Provide exact artifact byte map');
  for(const a of pkg.manifest.artifacts) {
    const bytes=bytesByArtifactId.get(a.artifactId);
    check(bytes instanceof Uint8Array&&bytes.byteLength===a.byteLength&&await sha256Bytes(bytes)===a.sha256,'digest-mismatch','Artifact byte length/digest mismatch: '+a.artifactId);
  }
  return true;
}
export async function assertCompatible(pkg, trustedEngine, trustedProvider, {allowFixture=false}={}) {
  await assertPackage(pkg); const m=pkg.manifest;
  check(m.purpose==='playable'||allowFixture,'fixture-only','Synthetic fixture cannot enter gameplay');
  check(m.engine.supportedBuilds.some(b=>same(b,trustedEngine)),'incompatible-engine','Engine build/digest is not declared compatible');
  check(same({id:m.engine.providerId,version:m.engine.providerVersion},trustedProvider),'incompatible-provider','Unrecognized provider or version');
  return true; // Caller must supply independently trusted identities, not values copied from manifest.
}
// Current catalog and historical package releases are separate inputs. Enforce
// permanent hole ownership and immutable version/digest pairs across both.
export async function assertCatalog(current,history=[]) {
  const courses=new Set(),routes=new Set(),owners=new Map(),versions=new Map(),geometry=new Map(),layoutRevs=new Map(),purposes=new Map();
  for(const pkg of [...current,...history]) {
    await assertPackage(pkg); const m=pkg.manifest;
    check(!purposes.has(m.courseId)||purposes.get(m.courseId)===m.purpose,'fixture-only','Synthetic course IDs cannot be promoted to playable courses');purposes.set(m.courseId,m.purpose);
    const vk=m.courseId+'/'+m.packageVersion;
    check(!versions.has(vk)||versions.get(vk)===pkg.manifestSha256,'version-rewrite','Published package version was rewritten');
    versions.set(vk,pkg.manifestSha256);
    const assets=indexBy(m.artifacts,'artifactId');
    for(const h of m.holes) {
      check(!owners.has(h.holeId)||owners.get(h.holeId)===m.courseId,'wrong-course','Permanent hole owner changed'); owners.set(h.holeId,m.courseId);
      const key=h.holeId+'/'+h.geometryRevision,hash=assets.get(h.geometryArtifactId).sha256;
      check(!geometry.has(key)||geometry.get(key)===hash,'version-rewrite','Geometry revision rewritten');geometry.set(key,hash);
    }
    if(m.world) {
      const key=m.courseId+'/world/'+m.world.revision, hash=await digestJSON({world:m.world,geometry:assets.get(m.world.artifactId).sha256,topology:assets.get(m.world.topologyArtifactId).sha256});
      check(!geometry.has(key)||geometry.get(key)===hash,'version-rewrite','World revision rewritten');geometry.set(key,hash);
    }
    for(const l of m.layouts) {
      const key=m.courseId+'/'+l.layoutId+'/'+l.revision,hash=await digestJSON(l.slots);
      check(!layoutRevs.has(key)||layoutRevs.get(key)===hash,'version-rewrite','Layout revision rewritten');layoutRevs.set(key,hash);
    }
  }
  for(const pkg of current) {
    const m=pkg.manifest;
    check(!courses.has(m.courseId),'duplicate-id','Multiple current packages for course');courses.add(m.courseId);
    for(const slug of [m.slug,...m.aliases]) {check(!routes.has(slug),'duplicate-route','Route collision: '+slug);routes.add(slug);}
  }
  return true;
}
export async function resolveArchivedPackage(ref, catalog) {
  const matches=catalog.filter(p=>p.manifest.courseId===ref.courseId&&p.manifest.packageVersion===ref.packageVersion&&p.manifestSha256===ref.manifestSha256);
  check(matches.length===1,'historical-unavailable','Exact archived course package unavailable');
  await assertPackage(matches[0]); return frozenJSON(matches[0]);
}
// Gate an explicit public build's artifact inventory. Not a security boundary;
// do not include the full restricted manifest or private resources in Pages.
export async function assertPublicPackageAdmission(pkg,paths,{includeManifest=false}={}) {
  await assertPackage(pkg); const m=pkg.manifest;
  check(m.visibility==='public','private-artifact','Restricted course package cannot be published to public Pages');
  if(includeManifest) check(m.access.resourceVisibility==='public'&&m.holes.every(h=>h.visibility==='public')&&m.layouts.every(l=>l.visibility==='public')&&m.artifacts.every(a=>a.visibility==='public'),'private-artifact','Do not publish an unredacted restricted manifest');
  unique(paths,'public artifact path');
  const allowed=new Map(m.artifacts.map(a=>[a.path,a]));
  for(const path of paths) check(allowed.get(path)?.visibility==='public','private-artifact','Unknown or restricted public artifact: '+path);
  return true;
}
export function scorecard(manifest,layoutId) {
  assertManifest(manifest); const l=getRef(indexBy(manifest.layouts,'layoutId'),layoutId,'layout'),holes=indexBy(manifest.holes,'holeId');
  const slots=l.slots.map(s=>{const h=holes.get(s.holeId),t=h.tees.find(t=>t.teeId===s.teeId);return {...s,name:h.name,par:h.par,yardage:t.yardage};});
  return frozenJSON({layoutId,slots,totalPar:slots.reduce((n,s)=>n+s.par,0),totalYardage:slots.reduce((n,s)=>n+s.yardage,0)});
}
