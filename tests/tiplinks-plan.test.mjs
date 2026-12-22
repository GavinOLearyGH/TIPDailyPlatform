import test from 'node:test';import assert from 'node:assert/strict';
import {fitPlanFrame} from '../tiplinks/plan-v2.mjs';
import {sources as one} from '../tiplinks/opening.mjs';
import {sources as two} from '../tiplinks/ascent.mjs';
import {sources as three} from '../tiplinks/summit.mjs';
import {sources as four} from '../tiplinks/descent.mjs';
test('TIPLinks plan uses one metre scale in portrait, landscape, fullscreen and narrow rail',()=>{
 for(const {bounds} of [...one,...two,...three,...four])for(const [w,h] of [[700,1200],[1400,600],[1440,1440],[120,360],[180,510]]){
  const f=fitPlanFrame(w,h,bounds);assert.ok(f);
  assert.ok(f.x>=0&&f.y>=0&&f.x+f.width<=w&&f.y+f.height<=h);
  // The only anisotropy is integer pixel rounding at the content edge.
  const sx=f.scaleX,sy=f.scaleY,dx=bounds.maxX-bounds.minX,dz=bounds.maxZ-bounds.minZ;
  assert.ok(Math.abs(sx-sy)<=.5/dx+.5/dz+1e-10);
  assert.ok(Math.abs((w-f.width)-2*f.x)<=1&&Math.abs((h-f.height)-2*f.y)<=1);
  assert.ok(f.width===w||f.height===h);
 }
 assert.equal(fitPlanFrame(20,20,two[0].bounds),null);
});
