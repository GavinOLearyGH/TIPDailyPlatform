// Input orchestration only: all power, aim, contact and calibration are engine-owned.
import {Controls,Execution,ShortGame} from '../engine/releases/0.1.0/index.mjs';
export function swingClock({club,lie,shotType='',precision=false,overdrive=false},start){
 let power=0,elapsed=0,at=start;
 const rate=()=>ShortGame.chipTiming(shotType,power,lie)?.rate??(precision?Execution.strikeRate(shotType?0:power,true,lie.id):shotType?1:Execution.strikeRate(power));
 const clock=now=>elapsed+Math.max(0,now-at)*rate();
 return Object.freeze({
  get power(){return power},
  clock,
  position:now=>club==='Putter'?0:Execution.strikePosition(clock(now)),
  setPower(value,now){elapsed=clock(now);at=now;power=Controls.shotPower(value,overdrive&&value>1);return power}
 });
}
// Keep the pull reachable in the visible central lane, including a tee-only
// overdrive detent. The engine still maps the actual depth to shot power.
export function fitPull(pull,bottom,overdrive){
 if(!pull)return null;
 if(overdrive)Controls.reserveOverdrivePull(pull,bottom);
 if(!pull.overdrive)pull.travel=Math.min(pull.travel,Math.max(24,bottom-pull.y-8));
 return pull;
}
export const wrapHeading=heading=>Math.atan2(Math.sin(heading),Math.cos(heading));
