import {organiserHref} from './delivery-model.mjs';
import {EVENT,PRESETS,HOLES,WINDS,FORMATS,validateEvent,configFromSearch,eventHref,conditionsLabel,holeLabel,pinLabel,holeFor} from './event-config.mjs';
const el=id=>document.getElementById(id),text=(id,value)=>{el(id).textContent=value};
const formMap={name:'event-name',organiser:'event-organiser',cause:'event-cause',sponsor:'event-sponsor',format:'event-format',attempts:'event-attempts',slug:'event-hole',pinId:'event-pin',wind:'event-wind',stimp:'event-stimp',precipitation:'event-ground'};
function options(id,rows){el(id).replaceChildren(...rows.map(([v,label])=>{const o=document.createElement('option');o.value=v;o.textContent=label;return o}))}
options('event-hole',HOLES.map(h=>[h.slug,'Hole '+h.number+' · '+h.name+' · '+h.yards+' yd']));
options('event-attempts',Array.from({length:10},(_,i)=>[i+1,String(i+1)]));
options('event-wind',Object.entries(WINDS));options('event-stimp',Array.from({length:6},(_,i)=>[i+9,(i+9)+' · '+(i<2?'Slow':i<4?'Medium':'Fast')]));
function pins(slug,selected='centre'){const h=HOLES.find(x=>x.slug===slug);options('event-pin',[['centre','Centre'],['front',h.front],['rear-right','Rear right']]);el('event-pin').value=selected}
function write(c){pins(c.slug,c.pinId);for(const [key,id] of Object.entries(formMap))el(id).value=c[key];render()}
function read(){const c=Object.fromEntries(Object.entries(formMap).map(([key,id])=>[key,el(id).value]));for(const k of ['name','organiser','cause','sponsor'])c[k]=c[k].trim();c.attempts=Number(c.attempts);c.stimp=Number(c.stimp);return validateEvent(c)}
let current=null;
function render(){
 try{
  current=read();text('preview-name',current.name);text('preview-format',FORMATS[current.format]);text('preview-hole',holeLabel(current));text('preview-conditions',conditionsLabel(current));text('preview-pin',pinLabel(current));text('preview-attempts',current.attempts);
  const credits=[current.organiser&&'Hosted by '+current.organiser,current.cause&&'Supporting '+current.cause,current.sponsor&&'Presented by '+current.sponsor].filter(Boolean).join(' · ');
  text('preview-credit',credits);el('preview-credit').hidden=!credits;
  text('preview-rule',current.format==='ace'?'Only a hole in one ranks. Proximity is still recorded for review.':'Closest valid green result ranks; an ace is 0 ft.');
  el('open-preview').href=eventHref(current);el('open-organiser').href=organiserHref(current);el('open-organiser').removeAttribute('aria-disabled');el('open-preview').removeAttribute('aria-disabled');el('copy-preview').disabled=false;
  text('config-status','The preview is a free demonstration, not an activated event.');
 }catch(e){current=null;el('open-preview').removeAttribute('href');el('open-organiser').removeAttribute('href');el('open-organiser').setAttribute('aria-disabled','true');el('open-preview').setAttribute('aria-disabled','true');el('copy-preview').disabled=true;text('config-status',e.message)}
}
for(const b of document.querySelectorAll('[data-preset]'))b.addEventListener('click',()=>{for(const n of document.querySelectorAll('[data-preset]'))n.setAttribute('aria-pressed',String(n===b));write(PRESETS[b.dataset.preset])});
for(const id of Object.values(formMap))el(id).addEventListener('input',()=>{if(id==='event-hole')pins(el(id).value,el('event-pin').value);for(const n of document.querySelectorAll('[data-preset]'))n.setAttribute('aria-pressed','false');render()});
el('copy-preview').addEventListener('click',async()=>{if(!current)return;const url=new URL(eventHref(current),location.href).href;try{await navigator.clipboard.writeText(url);text('config-status','Preview link copied. Anyone with the link can open the fictional demo.')}catch{ text('config-status','Open the playable preview and copy its address.')}});
try{const config=configFromSearch(location.search);if(new URLSearchParams(location.search).has('event'))for(const n of document.querySelectorAll('[data-preset]'))n.setAttribute('aria-pressed','false');write(config)}catch(e){write(EVENT);text('config-status','The supplied configuration could not be read. A default draft is shown; review before sharing.')}
