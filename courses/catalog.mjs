import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
export const FIXED_AT='2027-03-14T12:00:00.000Z';
export const SPLIT_AT='2027-03-14T04:30:00.000Z';
export async function createCatalog({current,history,trust,descriptorBytes,conditions,savedContexts}){
  const all=[...current,...history].map(C.frozenJSON);
  const trusted=C.frozenJSON(trust);
  await C.assertCatalog(current,history);
  for(const pkg of all){
    await C.assertCompatible(pkg,trusted.engine,trusted.provider,{allowFixture:true});
    await C.verifyArtifacts(pkg,new Map(pkg.manifest.artifacts.map(x=>{
      const bytes=descriptorBytes.get(x.path);
      if(!bytes)throw Error('Missing descriptor: '+x.path);
      return [x.artifactId,bytes];
    })));
  }
  const routes=new Map();
  for(const p of current)for(const slug of [p.manifest.slug,...p.manifest.aliases]){
    if(routes.has(slug))throw Error('Ambiguous course route');
    routes.set(slug,p.manifest.courseId);
  }
  const archive=C.frozenJSON(all);
  const clockData=conditions.map(C.frozenJSON),saved=savedContexts.map(C.frozenJSON);
  const resolve=(slug,version,layoutId='foundation-three')=>{
    const id=routes.get(slug);if(!id)throw Error('Unknown course route');
    const recent=current.find(p=>p.manifest.courseId===id);
    const matches=archive.filter(x=>x.manifest.courseId===id&&x.manifest.packageVersion===(version??recent.manifest.packageVersion));
    if(matches.length!==1)throw Error('Unknown or ambiguous package revision');
    const pkg=matches[0];if(!pkg.manifest.layouts.some(x=>x.layoutId===layoutId))throw Error('Unknown layout');
    return pkg;
  };
  const restore=async(ref,{at=FIXED_AT,purpose='resume'}={})=>{
    // Ref is independently chosen by trusted catalog/attempt record, never derived from a supplied saved envelope.
    const context=saved.find(x=>x.contextSha256===ref.contextSha256);
    if(!context)throw Error('Unknown archived context');
    const pkg=await C.resolveArchivedPackage(ref.course,archive);
    const condition=clockData.find(x=>x.sha256===ref.conditionsSha256);
    if(!condition)throw Error('Missing archived condition snapshot');
    return C.restoreContext(context,{pkg,conditions:condition,expectedContextSha256:ref.contextSha256,trustedEngine:trusted.engine,trustedProvider:trusted.provider,realm:trusted.realm,courseId:ref.courseId,at,purpose,allowFixture:true});
  };
  const contextRef=(pkg)=>{
    const matches=saved.filter(x=>x.context.course.courseId===pkg.manifest.courseId&&x.context.course.manifestSha256===pkg.manifestSha256);
    if(matches.length!==1)throw Error('No daily context for this package');
    const x=matches[0];return C.frozenJSON({courseId:pkg.manifest.courseId,course:C.courseReference(pkg),contextSha256:x.contextSha256,conditionsSha256:x.context.conditions.sha256});
  };
  for(const x of saved){
    const pkg=await C.resolveArchivedPackage(x.context.course,archive);
    await restore(contextRef(pkg),{purpose:'historical'});
  }
  return Object.freeze({resolve,restore,contextRef,archive,trust:trusted,conditions:C.frozenJSON(clockData),routeSlugs:Object.freeze([...routes.keys()])});
}
export function parseRoute(hash){
  if(hash===''||hash==='#')return Object.freeze({kind:'catalog'});
  const m=/^#course\/([a-z0-9-]+)(?:\/([0-9]+\.[0-9]+\.[0-9]+))?$/.exec(hash);
  if(!m)throw Error('Invalid course route');
  return Object.freeze({kind:'course',slug:m[1],version:m[2]??null});
}
