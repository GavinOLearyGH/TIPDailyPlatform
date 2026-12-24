// V1.4 review-only organiser state. No player identities, payments, server or access control.
import {EVENT,eventKey,eventHref,validateEvent,FORMATS,holeLabel,conditionsLabel,pinLabel} from './event-config.mjs';
import {metrics,scenario,feetLabel} from './event-model-v13.mjs';

export const DELIVERY_VERSION='1.4';
export const CHECKLIST=Object.freeze([
 ['identity','Confirm event identity and approved public labels'],
 ['rules','Review hole, attempts, fixed conditions and competition rules'],
 ['entry','Test the player link and QR on a phone'],
 ['station','Confirm browser, connectivity and event-day station setup'],
 ['support','Review participant instructions and organiser support plan']
].map(Object.freeze));
export const ZONES=Object.freeze({'America/New_York':'Eastern (New York)','America/Chicago':'Central (Chicago)','America/Denver':'Mountain (Denver)','America/Los_Angeles':'Pacific (Los Angeles)','Europe/Dublin':'Ireland (Dublin)','UTC':'UTC'});
export const STATUS=Object.freeze({draft:'Preparation',ready:'Ready for rehearsal',running:'Rehearsal in progress',closed:'Rehearsal closed'});
export const DEFAULT_PROJECTION=Object.freeze({participants:100,contribution:20,sponsor:500,costs:250});
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const whole=(v,min,max)=>Number.isInteger(v)&&finite(v,min,max);
const cleanDate=s=>typeof s==='string'&&(/^\d{4}-\d{2}-\d{2}$/.test(s))&&Number(s.slice(0,4))>=1900&&Number(s.slice(0,4))<=2100&&(()=>{const t=new Date(s+'T00:00:00Z');return Number.isFinite(+t)&&t.toISOString().slice(0,10)===s})();
const cleanTime=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
function projection(v){
 if(!v||!whole(v.participants,0,100000)||!['contribution','sponsor','costs'].every(k=>finite(v[k],0,1000000)&&Math.abs(v[k]*100-Math.round(v[k]*100))<.00001))throw Error('Use valid whole participants and monetary amounts (up to two decimals).');
 return {participants:v.participants,contribution:v.contribution,sponsor:v.sponsor,costs:v.costs};
}
export const normalizeProjection=v=>projection({participants:Math.max(0,Math.min(100000,Math.floor(Number(v.participants)||0))),...Object.fromEntries(['contribution','sponsor','costs'].map(k=>[k,Math.round(Math.max(0,Math.min(1000000,Number(v[k])||0))*100)/100]))});
function schedule(v){
 if(!v||typeof v.date!=='string'||(v.date!==''&&!cleanDate(v.date))||typeof v.open!=='string'||(v.open!==''&&!cleanTime(v.open))||typeof v.close!=='string'||(v.close!==''&&!cleanTime(v.close))||!Object.hasOwn(ZONES,v.zone))throw Error('Invalid planned event date, time or time zone.');
 return {date:v.date,open:v.open,close:v.close,zone:v.zone};
}
export function scheduleComplete(v){return !!(v.date&&v.open&&v.close&&v.open<v.close)}
export function scheduleText(v){return scheduleComplete(v)?v.date+' · '+v.open+'–'+v.close+' · '+ZONES[v.zone]:'Not yet scheduled (planning only)'}
export function readyForRehearsal(d){return scheduleComplete(d.schedule)&&CHECKLIST.every(([id])=>d.checks[id])}
function checked(v){
 if(!v||!CHECKLIST.every(([id])=>typeof v[id]==='boolean'))throw Error('Invalid readiness checklist.');
 return Object.fromEntries(CHECKLIST.map(([id])=>[id,v[id]]));
}
export function createDelivery(initialProjection=DEFAULT_PROJECTION){
 return {version:DELIVERY_VERSION,status:'draft',schedule:{date:'',open:'',close:'',zone:'America/New_York'},checks:Object.fromEntries(CHECKLIST.map(([id])=>[id,false])),projection:projection(initialProjection),snapshot:null};
}
// One aggregate for the current tab's single demo session. No data derived from fictional leaderboard rows.
export function measureLedger(value,config=EVENT){
 const c=validateEvent(config),m=metrics(value.state,c);
 return {attempts:m.attempts,allowance:c.attempts,greens:m.greens,aces:m.aces,best:m.best,qualifying:c.format==='ace'?m.aces:m.greens,finished:value.state.finished,pending:!!value.pending};
}
function validateMeasure(m,c){
 if(!m||m.allowance!==c.attempts||!whole(m.attempts,0,c.attempts)||!whole(m.greens,0,m.attempts)||!whole(m.aces,0,m.greens)||m.qualifying!==(c.format==='ace'?m.aces:m.greens)||typeof m.finished!=='boolean'||typeof m.pending!=='boolean'||m.finished&&m.pending||m.attempts===c.attempts&&!m.finished||m.greens===0&&m.best!==null||m.greens>0&&!finite(m.best,0,1e8)||m.aces>0&&m.best!==0)throw Error('Invalid rehearsal aggregate.');
 return {attempts:m.attempts,allowance:m.allowance,greens:m.greens,aces:m.aces,best:m.best,qualifying:m.qualifying,finished:m.finished,pending:m.pending};
}
function snapshot(s,c){
 if(s===null)return null;if(!s||typeof s.at!=='string'||!Number.isFinite(Date.parse(s.at))||new Date(s.at).toISOString()!==s.at)throw Error('Invalid rehearsal snapshot date.');
 return {at:s.at,measurement:validateMeasure(s.measurement,c)};
}
export function validateDelivery(d,config=EVENT){
 const c=validateEvent(config);
 if(!d||d.version!==DELIVERY_VERSION||!Object.hasOwn(STATUS,d.status))throw Error('Unsupported organiser draft.');
 const safe={version:DELIVERY_VERSION,status:d.status,schedule:schedule(d.schedule),checks:checked(d.checks),projection:projection(d.projection),snapshot:snapshot(d.snapshot,c)};
 if(safe.status!=='draft'&&!readyForRehearsal(safe))throw Error('Readiness requirements are incomplete.');
 return safe;
}
export function updatePreparation(d,{schedule:nextSchedule=d.schedule,checks=d.checks},config=EVENT){
 d=validateDelivery(d,config);if(['running','closed'].includes(d.status))throw Error('Return to preparation before editing event operations.');
 return validateDelivery({...d,status:'draft',schedule:nextSchedule,checks},config);
}
export function advanceDelivery(d,action,config=EVENT){
 d=validateDelivery(d,config);
 if(action==='ready'&&d.status==='draft'&&readyForRehearsal(d))return {...d,status:'ready'};
 if(action==='start'&&d.status==='ready')return {...d,status:'running'};
 if(action==='close'&&d.status==='running')return {...d,status:'closed'};
 if(action==='revise'&&['ready','closed'].includes(d.status))return {...d,status:'draft'};
 throw Error('Complete the readiness checks and follow the rehearsal stages in order.');
}
export function saveSnapshot(d,measurement,at,config=EVENT){
 d=validateDelivery(d,config);
 return validateDelivery({...d,snapshot:{at,measurement}},config);
}
export function currentReport(d,live,config=EVENT){
 const c=validateEvent(config);d=validateDelivery(d,c);
 const source=d.snapshot?'Saved single-session rehearsal snapshot':'Current browser tab · single demo session';
 const measurement=d.snapshot?.measurement??(live?validateMeasure(live,c):null);
 return {config:c,status:STATUS[d.status],schedule:scheduleText(d.schedule),readiness:CHECKLIST.filter(([id])=>d.checks[id]).length+'/'+CHECKLIST.length,
 source,at:d.snapshot?.at??null,measurement,projection:scenario(d.projection,c),assumptions:{...d.projection}};
}
export function deliveryStore(storage,config=EVENT,initialProjection=DEFAULT_PROJECTION){
 const c=validateEvent(config),key='tip.partner-event.delivery.v14:'+eventKey(c);
 return {read(){const raw=storage.getItem(key);return raw===null?createDelivery(initialProjection):validateDelivery(JSON.parse(raw),c)},write(d){const safe=validateDelivery(d,c);storage.setItem(key,JSON.stringify(safe));return safe}};
}
export function organiserHref(config){return eventHref(config,'configure.html','').replace('./configure.html?v=1.3','./organiser.html?v=1.4')}
const money=v=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(v);
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'Not applicable';
const yesNo=x=>x?'Yes':'No';
const unmeasured='Not measured in browser-only preview';
export function reportRows(report){
 const {config:c,measurement:m,projection:p,assumptions:a}=report;
 return [
 ['Event','Name',c.name],['Event','Host',c.organiser||'Not specified'],['Event','Beneficiary',c.cause||'Not specified'],['Event','Sponsor',c.sponsor||'Not specified'],
 ['Event','Competition',FORMATS[c.format]],['Event','Course','TIPLinks · '+holeLabel(c)],['Event','Conditions',conditionsLabel(c)+' · '+pinLabel(c)+' pin'],['Event','Attempts allowed',c.attempts],
 ['Delivery plan','Rehearsal status',report.status],['Delivery plan','Planned window (not enforced)',report.schedule],['Delivery plan','Readiness checklist',report.readiness],
 ['Measured demo','Source',report.source],['Measured demo','Snapshot time (UTC)',report.at??'Current view only'],
 ['Measured demo','Accepted shots',m?.attempts??'Unavailable'],['Measured demo','Green / ace shots',m?.greens??'Unavailable'],['Measured demo','Aces',m?.aces??'Unavailable'],['Measured demo','Qualifying shots',m?.qualifying??'Unavailable'],['Measured demo','Best green proximity',m?feetLabel(m.best):'Unavailable'],
 ['Measured demo','Attempt allowance used',m?pct(m.attempts,m.allowance):'Unavailable'],['Measured demo','Green / ace rate',m?pct(m.greens,m.attempts):'Unavailable'],['Measured demo','Demo marked finished',m?yesNo(m.finished):'Unavailable'],
 ['Planning only (USD)','Assumed supporters',a.participants],['Planning only (USD)','Assumed contribution per supporter',money(a.contribution)],['Planning only (USD)','Assumed sponsor contributions',money(a.sponsor)],['Planning only (USD)','Assumed costs',money(a.costs)],['Planning only (USD)','Maximum shot opportunities',p.capacity],['Planning only (USD)','Illustrative gross',money(p.gross)],['Planning only (USD)','Illustrative net after entered costs',money(p.net)],
 ['Not measured','Unique participants',unmeasured],['Not measured','QR scans / entry conversion',unmeasured],['Not measured','Shared competition rankings',unmeasured],['Not measured','Actual contributions / net proceeds',unmeasured],['Not measured','Sponsor engagement / returning participants',unmeasured],
 ['Scope','Review only','One tab-local demonstration; not official event-wide activity, fundraising, approvals or payments.']];
}
const escapeCsv=v=>{let s=String(v);if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export function reportCSV(report){return [['Category','Metric','Value'],...reportRows(report)].map(r=>r.map(escapeCsv).join(',')).join('\r\n')+'\r\n'}
export function reportText(report){
 const rows=reportRows(report),groups=Object.groupBy?Object.groupBy(rows,r=>r[0]):rows.reduce((a,r)=>{(a[r[0]]??=[]).push(r);return a},{});
 return ['THE IRISH PAR — PARTNER EVENT REVIEW','Golf. Beyond the Course.','',...Object.entries(groups).flatMap(([group,rs])=>[group.toUpperCase(),...rs.map(([,label,v])=>label+': '+v),'']),
 'Proposed next conversation: confirm partnership scope, approved event rules and branding, live reporting requirements, access controls and any payment or fundraising arrangements before deployment.'].join('\n');
}
