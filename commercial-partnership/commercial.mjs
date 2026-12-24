import {AUDIENCES,SCOPES,PURPOSES,ACCESS,REFERENCES,CONTEXTS,MODELS,CURRENCIES,GATES,OUTPUTS,DEFAULT,validateDraft,derive,formatEstimate,material,importCourseTransfer} from './commercial-model.mjs';
const el=id=>document.getElementById(id),set=(id,value)=>{el(id).textContent=value};
const fields={name:'org-name',audience:'audience',scope:'scope',purpose:'purpose',access:'access',references:'references',context:'context',model:'model',currency:'currency',initial:'initial',monthly:'monthly',months:'months'};
const options={audience:AUDIENCES,scope:SCOPES,purpose:PURPOSES,access:ACCESS,references:REFERENCES,context:CONTEXTS,model:MODELS,currency:CURRENCIES};
for(const [k,values] of Object.entries(options))for(const [v,item] of Object.entries(values)){const o=document.createElement('option');o.value=v;o.textContent=typeof item==='string'?item:item.label;el(fields[k]).append(o)}
for(const [k,label] of GATES){const l=document.createElement('label'),i=document.createElement('input'),s=document.createElement('span');i.id='check-'+k;i.type='checkbox';s.textContent=label;l.append(i,s);el('checks').append(l);i.addEventListener('change',render)}
let current=null,selected='proposal';
function read(){return validateDraft({...Object.fromEntries(Object.entries(fields).map(([k,id])=>[k,el(id).value])),checks:Object.fromEntries(GATES.map(([k])=>[k,el('check-'+k).checked]))})}
function write(d){for(const [k,id] of Object.entries(fields))el(id).value=d[k];for(const [k] of GATES)el('check-'+k).checked=d.checks[k];render()}
function toggleOngoing(){
 const active=el('model').value==='ongoing';
 for(const id of ['ongoing-fields','recurring-output','term-output'])el(id).hidden=!active;
 for(const id of ['monthly','months'])el(id).disabled=!active;
}
function render(){
 toggleOngoing();
 try{
  current=read();const b=derive(current),e=b.estimate,f=formatEstimate(e);
  set('scope-title',b.scope);set('scope-subtitle',(current.name||'Proposed partner')+' · '+b.audience);
  set('audience-summary',b.players+' · '+b.objective);set('deliverable',b.deliverable);set('pilot',b.pilot);set('program',b.program);
  el('metrics').replaceChildren(...b.measures.map(m=>{const li=document.createElement('li');li.textContent=m;return li}));
  el('preview-link').href=b.course?'../course-partnership/index.html':'../partner-event/index.html';set('preview-note',b.course?'Original TIPLinks course demonstration and development methodology; not a live partner course.':'Authentic par-3 free event demo with browser-tab-local data; no shared competition or payment.');
  set('readiness',b.completed+'/'+GATES.length);el('progress').value=b.completed;set('next-action',b.next);
  set('model-explanation',b.modelNote);set('initial-output',f.initial);set('monthly-output',f.monthly);set('months-output',e.months===null?'To be agreed':e.months+' months');set('total-output',f.total);set('fee-note',e.total===null?'Complete the relevant assumptions to show a total.':'Entered assumptions only · not a quote or actual proceeds.');
  el('draft-error').hidden=true;el('fee-error').hidden=true;
 }catch(e){current=null;set('draft-error',e.message);el('draft-error').hidden=false;set('fee-error',e.message);el('fee-error').hidden=false;for(const id of ['initial-output','monthly-output','months-output','total-output'])set(id,'—');set('fee-note','Correct the input before using estimates or material.')}
 renderMaterial();
}
function renderMaterial(){
 for(const b of document.querySelectorAll('[data-material]'))b.setAttribute('aria-pressed',String(b.dataset.material===selected));
 set('material-title',OUTPUTS[selected]);set('material-type',selected==='worksheet'?'Internal only':'Review draft');el('material-type').classList.toggle('internal',selected==='worksheet');
 set('material-guidance',selected==='worksheet'?'Internal fee assumptions and discussion checklist. Do not distribute as a quote.':'Review and customise wording, scope and approvals before external use. Internal fee assumptions are excluded.');
 const text=current?material(current,selected):'';el('material-text').value=text;set('print-title',OUTPUTS[selected]);set('print-text',text||'Invalid draft — correct inputs before printing.');
 for(const id of ['copy','print'])el(id).disabled=!current;set('material-status','');
}
for(const [k,id] of Object.entries(fields))el(id).addEventListener(['name','initial','monthly','months'].includes(k)?'input':'change',()=>{if(k==='model'&&el('model').value!=='ongoing'){el('monthly').value='';el('months').value=''}render()});
for(const button of document.querySelectorAll('[data-material]'))button.addEventListener('click',()=>{selected=button.dataset.material;renderMaterial()});
el('reset').addEventListener('click',()=>{selected='proposal';write(DEFAULT);el('transfer-input').value='';set('import-feedback','Draft reset.');el('org-name').focus({preventScroll:true})});
el('import').addEventListener('click',()=>{try{write(importCourseTransfer(el('transfer-input').value));el('transfer-input').value='';set('import-feedback','Course inputs imported. Fee assumptions and discussion checks reset.')}catch(e){set('import-feedback',e.message)}});
el('copy').addEventListener('click',async()=>{if(!current)return;try{await navigator.clipboard.writeText(el('material-text').value);set('material-status',OUTPUTS[selected]+' copied.')}catch{el('material-text').focus();el('material-text').select();set('material-status','Clipboard unavailable; text selected for copying.')}});
el('print').addEventListener('click',()=>{if(current)window.print()});
write(DEFAULT);
