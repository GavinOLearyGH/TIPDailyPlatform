import {EVENT} from './event-config.mjs';
export {EVENT};
export const EXAMPLE_BOARD=Object.freeze([{name:'Example player A',feet:5.4},{name:'Example player B',feet:11.8},{name:'Example player C',feet:18.2},{name:'Example player D',feet:27.1}].map(Object.freeze));
export function scoreShot({outcome,pin,surface}){
 if(!outcome||!pin||!Number.isFinite(outcome.to?.x)||!Number.isFinite(outcome.to?.z)||!Number.isFinite(pin.x)||!Number.isFinite(pin.z))throw Error('Invalid shot outcome');
 const ace=outcome.outcome==='holed';
 const penalty=['water','out'].includes(outcome.outcome);
 const feet=ace?0:Math.hypot(outcome.to.x-pin.x,outcome.to.z-pin.z)/.3048;
 const valid=ace||(!penalty&&outcome.outcome==='rest'&&surface==='green');
 return Object.freeze({ace,valid,feet,reason:ace?'Hole in one':penalty?(outcome.outcome==='water'?'Water · no ranking':'Out of bounds · no ranking'):valid?'On the green':'Off green · no ranking',contact:String(outcome.metrics?.contact??''),travelYards:(outcome.metrics?.total??0)/.9144});
}
export function recordAttempt(state,shot,config=EVENT){
 if(state.finished||state.attempts.length>=config.attempts)throw Error('No attempts remaining');
 if(!shot||typeof shot.valid!=='boolean'||typeof shot.ace!=='boolean'||!Number.isFinite(shot.feet)||shot.feet<0||shot.ace&&(!shot.valid||shot.feet!==0))throw Error('Invalid attempt');
 const attempts=[...state.attempts,Object.freeze({...shot})];
 return Object.freeze({attempts:Object.freeze(attempts),finished:attempts.length===config.attempts});
}
export function finishEvent(state){return Object.freeze({attempts:Object.freeze([...state.attempts]),finished:true})}
export function createEvent(){return Object.freeze({attempts:Object.freeze([]),finished:false})}
export function metrics(state,config=EVENT){
 const valid=state.attempts.filter(a=>a.valid),best=valid.length?Math.min(...valid.map(a=>a.feet)):null;
 return {attempts:state.attempts.length,remaining:config.attempts-state.attempts.length,greens:valid.length,aces:state.attempts.filter(a=>a.ace).length,best};
}
export function sampleLeaderboard(state,config=EVENT){
 const best=config.format==='ace'?(metrics(state,config).aces?0:null):metrics(state,config).best,rows=(config.format==='ace'?[{name:'Example player A',feet:0}]:EXAMPLE_BOARD).map(r=>({...r,example:true}));
 if(best!==null)rows.push({name:'You · this session',feet:best,example:false});
 rows.sort((a,b)=>a.feet-b.feet||Number(a.example)-Number(b.example));
 return rows.map((r,i)=>({...r,rank:1+rows.findIndex(x=>x.feet===r.feet)}));
}
export function scenario({participants,contribution,sponsor,costs},config=EVENT){
 const number=(value,max)=>Math.max(0,Math.min(max,Number.isFinite(Number(value))?Number(value):0));
 const players=Math.floor(number(participants,100000)),cents=value=>Math.round(number(value,1000000)*100);
 const entryCents=cents(contribution),sponsorCents=cents(sponsor),costCents=cents(costs),gross=players*entryCents+sponsorCents;
 return {participants:players,capacity:players*config.attempts,participationGross:players*entryCents/100,sponsors:sponsorCents/100,gross:gross/100,costs:costCents/100,net:(gross-costCents)/100};
}
export function feetLabel(feet){return feet===null?'—':feet===0?'ACE':feet.toFixed(1)+' ft'}
