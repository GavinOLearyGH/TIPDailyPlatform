import {encodeCourseTransfer} from '../commercial-partnership/commercial-model.mjs';
import {AUDIENCES,SCOPES,PURPOSES,ACCESS,REFERENCES,DEFAULT,validateBrief,makeBrief,briefText,kickoffText} from './partnership-model.mjs';
const el=id=>document.getElementById(id),set=(id,value)=>{el(id).textContent=value};
const fields={name:'partner-name',audience:'partner-type',scope:'course-scope',purpose:'primary-objective',access:'intended-access',references:'reference-approach'};
const options={audience:AUDIENCES,scope:SCOPES,purpose:PURPOSES,access:ACCESS,references:REFERENCES};
for(const [key,items] of Object.entries(options)){
 for(const [value,item] of Object.entries(items)){const option=document.createElement('option');option.value=value;option.textContent=item.label;el(fields[key]).append(option)}
}
let current=null;
function read(){return validateBrief(Object.fromEntries(Object.entries(fields).map(([k,id])=>[k,el(id).value])))}
function write(value){for(const [key,id] of Object.entries(fields))el(id).value=value[key];render()}
function render(){
 try{
  current=read();const b=makeBrief(current);
  set('output-title',b.scope);set('brief-subtitle',b.name+' · '+b.audience);set('brief-audience',b.players);set('brief-opportunity',b.opportunity);set('brief-deliverable',b.deliverable);
  set('brief-pilot',b.pilot);set('brief-programme',b.program);
  el('brief-metrics').replaceChildren(...b.metrics.map(m=>{const li=document.createElement('li');li.textContent=m;return li}));
  set('brief-access',b.accessNote);set('brief-rights',b.referenceNote);
  set('brief-note',b.cautions.filter(m=>!['Scope, timeline, costs and delivery model are not quoted or agreed.', 'All proposed live competitions, shared reporting, access, payment and operational capabilities must be separately validated before commitments.', 'Use original or explicitly authorised assets only; confirm rights and approval before any external use.',b.accessNote,b.referenceNote].includes(m)).join(' ')||'Scope, price, schedule and live service readiness require a separate agreed proposal.');
  const summary=briefText(current);el('brief-text').value=summary;el('kickoff-text').value=kickoffText(current);el('commercial-text').value=encodeCourseTransfer(current);set('print-summary-text',summary);el('brief-error').hidden=true;
 }catch(e){current=null;set('brief-error',e.message);el('brief-error').hidden=false;el('brief-text').value='';el('kickoff-text').value='';el('commercial-text').value='';set('print-summary-text','Invalid discovery input. Please correct your brief before printing.')}
 for(const id of ['copy-brief','copy-kickoff','copy-commercial','print-brief'])el(id).disabled=!current;
 set('copy-feedback','');
}
for(const id of Object.values(fields))el(id).addEventListener(id==='partner-name'?'input':'change',render);
for(const button of document.querySelectorAll('[data-scope]'))button.addEventListener('click',()=>{
 el('course-scope').value=button.dataset.scope;render();document.getElementById('discovery').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});el('course-scope').focus({preventScroll:true});
});
el('reset-brief').addEventListener('click',()=>{write(DEFAULT);el('partner-name').focus()});
async function copy(id,label){
 if(!current)return;
 const target=el(id);
 try{await navigator.clipboard.writeText(target.value);set('copy-feedback',label+' copied.')}
 catch{target.closest('details').open=true;target.focus();target.select();set('copy-feedback','Clipboard unavailable. Text selected for manual copying.')}
}
el('copy-brief').addEventListener('click',()=>copy('brief-text','Discovery brief'));
el('copy-kickoff').addEventListener('click',()=>copy('kickoff-text','Development handoff'));
el('copy-commercial').addEventListener('click',()=>copy('commercial-text','Commercial inputs'));
el('print-brief').addEventListener('click',()=>{if(current)window.print()});
write(DEFAULT);
