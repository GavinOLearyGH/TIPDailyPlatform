import {EVENT,createEvent,recordAttempt,finishEvent} from './event-model-v13.mjs';
import {eventKey,validateEvent} from './event-config.mjs';
export function createEventStore(storage,config=EVENT){
 config=validateEvent(config);
 const KEY=eventKey(config)===eventKey(EVENT)?'tip.partner-event.v121':'tip.partner-event.v13:'+eventKey(config);
 function read(){
  const raw=storage.getItem(KEY);
  if(raw===null)return {state:createEvent(),pending:null};
  const value=JSON.parse(raw);
  if(!value||!Array.isArray(value.state?.attempts)||typeof value.state.finished!=='boolean')throw Error('Invalid demo session');
  let state=createEvent();
  for(const shot of value.state.attempts){
   if(typeof shot.reason!=='string'||typeof shot.contact!=='string'||!Number.isFinite(shot.travelYards)||shot.travelYards<0)throw Error('Invalid demo shot');
   state=recordAttempt(state,shot,config);
  }
  if(value.state.finished)state=finishEvent(state);
  else if(state.finished)throw Error('Invalid demo completion');
  const pending=value.pending;
  if(pending!==null&&(state.finished||typeof pending?.token!=='string'||pending.token.length<1||pending.token.length>100||pending.attempt!==state.attempts.length+1))throw Error('Invalid pending attempt');
  return {state,pending};
 }
 function write(value){storage.setItem(KEY,JSON.stringify(value));return value}
 function begin(token){
  const value=read();
  if(value.state.finished)throw Error('Challenge complete');
  if(value.pending)return value.pending;
  if(typeof token!=='string'||!token||token.length>100)throw Error('Invalid attempt token');
  return write({...value,pending:{token,attempt:value.state.attempts.length+1}}).pending;
 }
 function complete(token,score){
  const value=read();
  if(!value.pending||value.pending.token!==token)throw Error('Attempt is no longer active');
  if(typeof score.reason!=='string'||typeof score.contact!=='string'||!Number.isFinite(score.travelYards)||score.travelYards<0)throw Error('Invalid demo shot');
  return write({state:recordAttempt(value.state,score,config),pending:null}).state;
 }
 function cancel(token){const value=read();if(value.pending?.token===token)write({...value,pending:null});}
 function finish(){const value=read();return write({state:finishEvent(value.state),pending:null}).state}
 function reset(){return write({state:createEvent(),pending:null}).state}
 return {read,begin,complete,cancel,finish,reset};
}
