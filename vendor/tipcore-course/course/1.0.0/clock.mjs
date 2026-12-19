import {requireContract as check, frozenJSON} from './canonical.mjs';
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const instantPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
export function dateMs(date) {
  check(typeof date === 'string' && datePattern.test(date) && date.slice(0,4) >= '1900' && date.slice(0,4) <= '9998','invalid-date','Expected ISO civil date (1900–9998)');
  const ms = Date.parse(date+'T00:00:00.000Z');
  check(Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === date,'invalid-date','Invalid calendar date');
  return ms;
}
export function instantMs(value) {
  check(typeof value === 'string' && instantPattern.test(value),'invalid-instant','Expected canonical UTC timestamp with milliseconds');
  const ms = Date.parse(value);
  check(Number.isFinite(ms) && new Date(ms).toISOString() === value,'invalid-instant','Invalid UTC instant');
  return ms;
}
export function courseTimeZone(zone) {
  check(typeof zone === 'string' && /^(?:UTC|[A-Za-z_+-]+(?:\/[A-Za-z0-9_+-]+)+)$/.test(zone),'invalid-zone','Expected IANA time zone (or UTC)');
  try { new Intl.DateTimeFormat('en-US',{timeZone:zone}); } catch { check(false,'invalid-zone','Unsupported IANA time zone'); }
  return zone; // IANA aliases are preserved as published; equality is exact.
}
function formatter(zone) {
  return new Intl.DateTimeFormat('en-GB',{timeZone:courseTimeZone(zone),calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
}
function localParts(ms,fmt) {
  const p = Object.fromEntries(fmt.formatToParts(ms).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
  return {date:p.year.padStart(4,'0')+'-'+p.month+'-'+p.day,hour:p.hour,minute:p.minute,second:p.second};
}
export function challengeDateAt(instant,zone) { return localParts(instantMs(instant),formatter(zone)).date; }
// Find all exact midnight candidates from offsets near the target. Sampling every
// 30 minutes over ±48h covers IANA civil-day transitions; ambiguity/missing
// midnight fails closed rather than silently shifting the opening.
function midnight(date,fmt) {
  const nominal = dateMs(date), offsets = new Set();
  for (let m=nominal-172800000;m<=nominal+172800000;m+=1800000) {
    const p=localParts(m,fmt);
    const local=Date.parse(p.date+'T'+p.hour+':'+p.minute+':'+p.second+'.000Z');
    offsets.add(local-m);
  }
  const matches = [...offsets].map(offset=>nominal-offset).filter(m=>{
    const p=localParts(m,fmt); return p.date===date && p.hour==='00' && p.minute==='00' && p.second==='00';
  });
  check(matches.length===1,'unsupported-midnight','Missing or ambiguous local midnight: '+date);
  return matches[0];
}
export function challengeWindow(date,zone) {
  const next=new Date(dateMs(date)+86400000).toISOString().slice(0,10), fmt=formatter(zone);
  const open=midnight(date,fmt), close=midnight(next,fmt);
  check(close>open,'invalid-window','Non-positive challenge window');
  return frozenJSON({challengeDate:date,timeZone:zone,opensAt:new Date(open).toISOString(),closesAt:new Date(close).toISOString()});
}
export function assertStoredWindow(clock) {
  dateMs(clock.challengeDate); courseTimeZone(clock.timeZone);
  check(instantMs(clock.closesAt)>instantMs(clock.opensAt),'invalid-window','Non-positive challenge window');
  return clock; // Historical UTC endpoints are authoritative, NOT recomputed.
}
export function isInsideWindow(clock,instant) {
  assertStoredWindow(clock); const now=instantMs(instant);
  return now>=instantMs(clock.opensAt) && now<instantMs(clock.closesAt);
}
