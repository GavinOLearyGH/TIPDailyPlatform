import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {FIXED_AT} from '../courses/catalog.mjs';
export function request(pkg,action='play',resourceId='foundation-three',holeIds=pkg.manifest.holes.map(h=>h.holeId),extra={}){
 return {realm:{environment:'preview',deploymentId:'tipdaily-platform-preview'},courseId:pkg.manifest.courseId,action,resourceId,holeIds,at:FIXED_AT,...extra};
}
export function grant(pkg,audience='member',actions=['play'],resourceIds=['foundation-three'],holeIds=pkg.manifest.holes.map(h=>h.holeId),extra={}){
 return {simulationOnly:true,realm:{environment:'preview',deploymentId:'tipdaily-platform-preview'},courseId:pkg.manifest.courseId,grantId:'synthetic-grant',audience,actions,resourceIds,holeIds,opensAt:'2027-03-14T00:00:00.000Z',expiresAt:'2027-03-15T00:00:00.000Z',revoked:false,...extra};
}
export const evaluate=(pkg,policy,req,grants=[])=>C.evaluateMockAccess({pkg,policy,request:req,grants});
export function mockAuthorizer(entries){
 return async(ctx,at)=>{
  const found=entries.find(x=>x.pkg.manifestSha256===ctx.context.course.manifestSha256);
  if(!found)return false;
  const req=request(found.pkg,'play',ctx.context.layout.layoutId,ctx.context.lineup.map(x=>x.holeId),{at});
  return (await evaluate(found.pkg,found.policy,req,found.grants??[])).allowed;
 };
}
