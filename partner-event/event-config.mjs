// V1.3: reviewed single-hole partner configuration, never a server event.
export const VERSION='1.3';
export const HOLES=Object.freeze([
 {slug:'tiplinks-hole-3',number:3,name:'The Summit',yards:167,front:'Front'},
 {slug:'tiplinks-hole-6',number:6,name:'The Atlantic Window',yards:195,front:'Front left'},
 {slug:'tiplinks-hole-12',number:12,name:'The Southern Headland',yards:215,front:'Front left'},
 {slug:'tiplinks-hole-16',number:16,name:'The Saddle',yards:155,front:'Front left'}
].map(Object.freeze));
export const WINDS=Object.freeze({calm:'Calm',cross:'8 mph crosswind',head:'8 mph headwind',tail:'8 mph tailwind',wsw:'8 mph WSW'});
export const FORMATS=Object.freeze({'closest':'Closest to the pin','ace':'Hole in one'});
export const EVENT=Object.freeze({name:'The Irish Par Charity Challenge',organiser:'',cause:'',sponsor:'',format:'closest',slug:'tiplinks-hole-16',teeId:'standard',pinId:'centre',stimp:11,wind:'calm',windModel:'fixed',precipitation:'neutral',attempts:5});
const fields=['name','organiser','cause','sponsor','format','slug','pinId','stimp','wind','precipitation','attempts'];
const validText=(v,max,required=false)=>typeof v==='string'&&v.length<=max&&v===v.trim()&&(!required||v.length>0)&&!/[\p{Cc}\p{Cf}]/u.test(v);
export function validateEvent(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid event configuration');
 const c=Object.fromEntries(fields.map(k=>[k,value[k]]));
 if(!validText(c.name,64,true)||!['organiser','cause','sponsor'].every(k=>validText(c[k],48)))throw Error('Use a title (up to 64 characters) and optional labels (up to 48).');
 if(!Object.hasOwn(FORMATS,c.format)||!HOLES.some(h=>h.slug===c.slug)||!['centre','front','rear-right'].includes(c.pinId)||!Number.isInteger(c.stimp)||c.stimp<9||c.stimp>14||!Object.hasOwn(WINDS,c.wind)||!['neutral','dry','wet'].includes(c.precipitation)||!Number.isInteger(c.attempts)||c.attempts<1||c.attempts>10)throw Error('Choose supported competition settings.');
 return Object.freeze({...c,teeId:'standard',windModel:'fixed'});
}
export const eventKey=c=>JSON.stringify([VERSION,...fields.map(k=>validateEvent(c)[k])]);
export function encodeEvent(c){const bytes=new TextEncoder().encode(eventKey(c));return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
export function decodeEvent(value){
 if(typeof value!=='string'||value.length>1400||!/^[A-Za-z0-9_-]+$/.test(value))throw Error('Invalid event link');
 try{
  const a=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))));
  if(!Array.isArray(a)||a.length!==fields.length+1||a[0]!==VERSION)throw Error('Unsupported configuration');
  return validateEvent(Object.fromEntries(fields.map((k,i)=>[k,a[i+1]])));
 }catch{throw Error('Invalid or unsupported event configuration link')}
}
export function configFromSearch(search){
 const params=new URLSearchParams(search),values=params.getAll('event');
 if(values.length>1)throw Error('Duplicate event configuration');
 return values.length?decodeEvent(values[0]):validateEvent(EVENT);
}
export function eventHref(config,file='preview.html',anchor='player'){
 if(!['preview.html','index.html','play-v13.html','configure.html'].includes(file))throw Error('Unsupported event route');
 const params=new URLSearchParams({v:VERSION});
 if(eventKey(config)!==eventKey(EVENT))params.set('event',encodeEvent(config));
 return './'+file+'?'+params.toString()+(anchor?'#'+anchor:'');
}
export function holeFor(c){return HOLES.find(h=>h.slug===c.slug)}
export function holeLabel(c){const h=holeFor(c);return 'Hole '+h.number+(h.name?' · '+h.name:'')}
export function conditionsLabel(c){return holeFor(c).yards+' yd · Par 3 · '+WINDS[c.wind]+' · Stimp '+c.stimp+' · '+c.precipitation}
export function pinLabel(c){return c.pinId==='front'?holeFor(c).front:c.pinId==='rear-right'?'Rear right':'Centre'}
export const PRESETS=Object.freeze({
 charity:EVENT,
 club:Object.freeze({...EVENT,name:'Club Members Challenge',format:'closest',slug:'tiplinks-hole-3',attempts:3,wind:'cross'}),
 conference:Object.freeze({...EVENT,name:'Conference Ace Challenge',format:'ace',attempts:1}),
 sponsor:Object.freeze({...EVENT,name:'Sponsored Closest-to-the-Pin',slug:'tiplinks-hole-6',attempts:5,wind:'wsw'})
});
