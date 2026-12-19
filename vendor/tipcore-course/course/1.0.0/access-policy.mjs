import {assertShape} from './schema.mjs';
import {requireContract as check,same,frozenJSON,ContractError} from './canonical.mjs';
import {instantMs} from './clock.mjs';
import {unique,assertPackage} from './package.mjs';
const covers=(allowed,requested)=>requested.every(x=>allowed.includes(x));
const privileged=['admin','export'];
function assertMockPolicy(policy) {
  assertShape('mock-access-policy',policy);
  for(const r of policy.rules) {
    unique(r.resourceIds,'policy resource');unique(r.holeIds,'policy hole');
    check(!privileged.includes(r.action)||r.audience==='staff','invalid-policy','Admin/export are staff-only');
    check(policy.model!=='private'||r.audience!=='guest'||['discover','asset'].includes(r.action),'invalid-policy','Private guest policy only permits explicit discovery/asset projection');
    check(policy.model!=='event-specific'||(!['play','practice','post','leaderboard','results','replay','community'].includes(r.action)),'invalid-policy','Event-specific policies cannot grant general daily access');
    if(r.audience==='event'||['event-play','event-results'].includes(r.action))check(r.eventId,'invalid-policy','Event action/grant requires event ID');
  }
}
function matchRule(rule,request) {
  return rule.action===request.action&&rule.resourceIds.includes(request.resourceId)&&covers(rule.holeIds,request.holeIds)&&rule.eventId===request.eventId;
}
export async function evaluateMockAccess({pkg,policy,request,grants=[]}) {
  // Synthetic only, default deny on invalid inputs. This is not authorization
  // for real assets, identities, storage, server operations, or live gameplay.
  const deny=reason=>frozenJSON({simulationOnly:true,allowed:false,reason});
  try {
    await assertPackage(pkg);
    assertMockPolicy(policy);assertShape('mock-access-request',request);
    check(Array.isArray(grants),'invalid-grant','Expected grant list');
    for(const g of grants)assertShape('mock-access-grant',g);
    const m=pkg.manifest,at=instantMs(request.at);
    if(m.purpose!=='synthetic-fixture'||request.realm.environment!=='preview')return deny('fixture-only');
    if(!same(policy.realm,request.realm)||policy.courseId!==request.courseId||m.courseId!==request.courseId)return deny('wrong-scope');
    if(!same(policy.policy,m.access.policy))return deny('unknown-policy');
    if(!request.holeIds.every(id=>m.holes.some(h=>h.holeId===id)))return deny('unknown-hole');
    unique(request.holeIds,'request hole');
    if(['play','practice','post','event-play'].includes(request.action)&&request.holeIds.length===0)return deny('lineup-required');
    if(request.action==='asset'&&!m.artifacts.some(a=>a.artifactId===request.resourceId))return deny('unknown-asset');
    if(['play','practice','event-play'].includes(request.action)) {
      const layout=m.layouts.find(l=>l.layoutId===request.resourceId);
      if(!layout||layout.availability!=='active'||!request.holeIds.every(id=>layout.slots.some(s=>s.holeId===id)))return deny('unknown-layout');
    }
    if(['event-play','event-results'].includes(request.action)&&!request.eventId)return deny('event-required');
    if(request.eventId&&!['event-play','event-results','asset','discover','admin','export'].includes(request.action))return deny('event-action-conflict');
    for(const rule of policy.rules) {
      if(!matchRule(rule,request))continue;
      if(rule.audience==='guest') {
        if(['play','practice','event-play'].includes(request.action) && (m.visibility!=='public'||m.layouts.find(l=>l.layoutId===request.resourceId)?.visibility!=='public'))continue;
        if(request.action==='asset'&&m.artifacts.find(a=>a.artifactId===request.resourceId)?.visibility!=='public')continue;
        if(request.holeIds.some(id=>m.holes.find(h=>h.holeId===id)?.visibility!=='public'))continue;
      } else {
        const authorized=grants.some(g=>{
          if(g.revoked||g.audience!==rule.audience||!same(g.realm,request.realm)||g.courseId!==request.courseId||g.eventId!==request.eventId)return false;
          const open=instantMs(g.opensAt),close=instantMs(g.expiresAt);
          return open<close&&at>=open&&at<close&&g.actions.includes(request.action)&&g.resourceIds.includes(request.resourceId)&&covers(g.holeIds,request.holeIds);
        });
        if(!authorized)continue;
      }
      return frozenJSON({simulationOnly:true,allowed:true,reason:'explicit-mock-rule',policy:policy.policy,projection:{action:request.action,resourceId:request.resourceId,holeIds:request.holeIds,...(request.eventId?{eventId:request.eventId}:{})}});
    }
    return deny('no-eligible-rule');
  } catch(e) {
    if(e instanceof ContractError)return deny(e.code);
    return deny('unavailable');
  }
}
