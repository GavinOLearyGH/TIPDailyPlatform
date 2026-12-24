import {EVENT,configFromSearch,eventKey,eventHref,FORMATS,holeLabel,conditionsLabel,pinLabel} from './event-config.mjs';
import {createEventStore} from './event-store-v13.mjs';
import {scenario,feetLabel} from './event-model-v13.mjs';
import {CHECKLIST,ZONES,STATUS,DEFAULT_PROJECTION,createDelivery,deliveryStore,validateDelivery,updatePreparation,advanceDelivery,readyForRehearsal,scheduleComplete,scheduleText,measureLedger,saveSnapshot,currentReport,reportRows,reportCSV,reportText,normalizeProjection} from './delivery-model.mjs';
import {qrImage} from './qr-code.mjs';

const el=id=>document.getElementById(id),text=(id,value)=>el(id).textContent=value;
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}),number=new Intl.NumberFormat('en-US');
const scheduleFields={date:'schedule-date',zone:'schedule-zone',open:'schedule-open',close:'schedule-close'};
const projectionFields={participants:'plan-participants',contribution:'plan-contribution',sponsor:'plan-sponsor',costs:'plan-costs'};
let config,store,draft,live=null,entryUrl,qrSrc,storageWarning=false;
function error(message){text('workspace-error',message);el('workspace-error').hidden=false;el('workspace').hidden=true;text('workspace-name','Invalid event configuration');text('workspace-status','Review unavailable');el('player-top').hidden=true;el('storage-note').hidden=true;document.querySelector('.delivery-event').hidden=true;document.querySelector('.workspace-nav').hidden=true}
function note(message){text('storage-note',message)}
function fallback(message){
 const memory=new Map();store=deliveryStore({getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},config);
 storageWarning=true;note(message+' Changes remain in this page only. Download or copy your report before leaving.');
}
function initialProjection(){
 try{const p=JSON.parse(sessionStorage.getItem('tip.partner-event.projection:'+eventKey(config))||'null');return p!==null?normalizeProjection(p):DEFAULT_PROJECTION}catch{return DEFAULT_PROJECTION}
}
function loadDraft(){
 try{store=deliveryStore(localStorage,config,initialProjection());draft=store.read()}
 catch(e){fallback('Saved organiser planning is unavailable or invalid. A temporary draft is shown; existing saved data has not been overwritten.');draft=createDelivery(initialProjection())}
}
function persist(next){
 try{draft=store.write(next)}
 catch(e){
  // Keep the current valid draft, but never silently overwrite corrupt or inaccessible stored records.
  const safe=validateDelivery(next,config);fallback('This browser could not save organiser planning.');draft=store.write(safe);
 }
}
function setPreparation(){
 const locked=['running','closed'].includes(draft.status);
 for(const [k,id] of Object.entries(scheduleFields)){el(id).value=draft.schedule[k];el(id).disabled=locked}
 for(const [id] of CHECKLIST){el('check-'+id).checked=draft.checks[id];el('check-'+id).disabled=locked}
 const count=CHECKLIST.filter(([id])=>draft.checks[id]).length;
 text('readiness-count',count+'/'+CHECKLIST.length);el('readiness-progress').value=count;
 const windowSet=scheduleComplete(draft.schedule),hasTimes=draft.schedule.open&&draft.schedule.close;
 text('schedule-summary',hasTimes&&draft.schedule.open>=draft.schedule.close?'Closing time must be later than opening time on the same day.':scheduleText(draft.schedule));
 el('mark-ready').disabled=draft.status!=='draft'||!readyForRehearsal(draft);
 text('readiness-note',locked?'Preparation is locked within this rehearsal plan. Close the rehearsal, then return to preparation.':draft.status==='ready'?'Ready for rehearsal. Editing preparation returns it to draft.':!windowSet?'Set a complete planned event window.':count<CHECKLIST.length?'Complete all preparation checks before marking ready.':'Preparation complete. Mark ready to continue.');
}
function setStatus(){
 text('workspace-status',STATUS[draft.status]);
 const stages=['draft','ready','running','closed'],n=stages.indexOf(draft.status);
 for(const li of el('rehearsal-stages').querySelectorAll('[data-stage]')){const i=stages.indexOf(li.dataset.stage);li.classList.toggle('passed',i<n);if(i===n)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current')}
 text('rehearsal-message',{draft:'Complete the preparation checklist and planned window first.',ready:'Ready to rehearse. Open the player preview and test the event journey.',running:'Rehearsal in progress. Review actual shots and save a snapshot before closing.',closed:'Rehearsal closed in this workspace. Review and export the report.'}[draft.status]);
 el('start-rehearsal').disabled=draft.status!=='ready';el('close-rehearsal').disabled=draft.status!=='running';el('revise-plan').disabled=!['ready','closed'].includes(draft.status);
}
function transition(action){try{persist(advanceDelivery(draft,action,config));render()}catch(e){text('rehearsal-message',e.message)}}
function prepChange(){
 try{const s=Object.fromEntries(Object.entries(scheduleFields).map(([k,id])=>[k,el(id).value])),checks=Object.fromEntries(CHECKLIST.map(([id])=>[id,el('check-'+id).checked]));persist(updatePreparation(draft,{schedule:s,checks},config));render()}
 catch(e){text('schedule-summary',e.message);setPreparation()}
}
function readLive(){
 try{live=measureLedger(createEventStore(sessionStorage,config).read(),config)}
 catch{live=null}
}
function setActual(){
 const m=live;
 text('actual-attempts',m?number.format(m.attempts):'—');text('actual-allowance','of '+config.attempts+' allowed');
 text('actual-greens',m?m.greens:'—');text('actual-green-rate',m?.attempts?(100*m.greens/m.attempts).toFixed(1)+'% of accepted shots':'No rate yet');
 text('actual-aces',m?m.aces:'—');text('actual-qualifying',m?m.qualifying+' qualifying shot'+(m.qualifying===1?'':'s'):'Unavailable');
 text('actual-best',m?feetLabel(m.best):'—');text('actual-finished',!m?'Session unavailable':m.finished?'Session finished':m.pending?'Attempt pending · not counted':m.attempts?'Session in progress':'No accepted shots yet');
 el('capture-snapshot').disabled=!m||m.attempts===0;
 text('snapshot-status',draft.snapshot?'Saved '+new Date(draft.snapshot.at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})+' · '+draft.snapshot.measurement.attempts+' accepted shot'+(draft.snapshot.measurement.attempts===1?'':'s')+'. This saved aggregate is used in exports.':m?'No snapshot saved. Export uses the current tab’s single demo session.':'Current tab activity unavailable. No measured figure can be inferred.');
}
function setProjection(updateInputs=true){
 if(updateInputs)for(const [k,id] of Object.entries(projectionFields))el(id).value=draft.projection[k];
 const p=scenario(draft.projection,config);
 text('plan-capacity',number.format(p.capacity));text('plan-gross',dollars.format(p.gross));text('plan-net',dollars.format(p.net));
}
function projectionChange(final){
 const p=normalizeProjection(Object.fromEntries(Object.entries(projectionFields).map(([k,id])=>[k,el(id).value])));
 persist({...draft,projection:p});
 try{sessionStorage.setItem('tip.partner-event.projection:'+eventKey(config),JSON.stringify(p))}catch{}
 setProjection(final);renderReport();
}
function getReport(){return currentReport(draft,live,config)}
function renderReport(){
 const report=getReport();
 text('export-source','Source: '+report.source+(report.at?' · '+new Date(report.at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):''));
 el('report-text').value=reportText(report);text('print-report-title',config.name);
 const groups=el('print-report-groups');groups.replaceChildren();
 let group,table;
 for(const [category,label,value] of reportRows(report)){
  if(group!==category){group=category;const section=document.createElement('section'),h=document.createElement('h3');h.textContent=category;table=document.createElement('table');section.append(h,table);groups.append(section)}
  const row=document.createElement('tr'),th=document.createElement('th'),td=document.createElement('td');th.scope='row';th.textContent=label;td.textContent=value;row.append(th,td);table.append(row);
 }
}
function render(){setPreparation();setStatus();setActual();setProjection();renderReport()}
function refresh(){readLive();setActual();renderReport()}
function capture(){readLive();if(!live||!live.attempts){setActual();return}
 persist(saveSnapshot(draft,live,new Date().toISOString(),config));setActual();renderReport()
}
async function copy(value,status,kind){try{await navigator.clipboard.writeText(value);text(status,kind+' copied.')}catch{text(status,'Clipboard unavailable. '+(kind==='Report summary'?'Expand the report text to select and copy it.':'Open the player preview and copy its address.'))}}
function print(mode){document.body.dataset.print=mode;window.print()}
window.addEventListener('afterprint',()=>delete document.body.dataset.print);
function downloadCSV(){
 refresh();const blob=new Blob(['\uFEFF',reportCSV(getReport())],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='TIP-Partner-Event-Review.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);text('export-feedback','CSV report prepared from the displayed source.')
}
function identity(){
 document.title=config.name+' · Organiser | The Irish Par';text('workspace-name',config.name);
 const credits=[config.organiser&&'Hosted by '+config.organiser,config.cause&&'Supporting '+config.cause,config.sponsor&&'Presented by '+config.sponsor].filter(Boolean).join(' · ');text('workspace-credits',credits);el('workspace-credits').hidden=!credits;
 text('workspace-hole',holeLabel(config));text('workspace-conditions',conditionsLabel(config)+' · '+pinLabel(config)+' pin');text('workspace-format',FORMATS[config.format]+' · '+config.attempts+' attempt'+(config.attempts===1?'':'s'));
 const player=eventHref(config);entryUrl=new URL(player,location.href).href;for(const id of ['open-player','player-top'])el(id).href=player;
 el('edit-event').href=eventHref(config,'configure.html','');
 try{qrSrc=qrImage(entryUrl);el('delivery-qr').src=qrSrc;el('print-entry-qr').src=qrSrc}catch{el('delivery-qr').hidden=true;el('print-sign').disabled=true;text('entry-feedback','QR unavailable; use the player link.')}
 text('print-entry-title',config.name);text('print-entry-info','TIPLinks · '+holeLabel(config)+' · '+FORMATS[config.format]+' · '+config.attempts+' attempt'+(config.attempts===1?'':'s'));
}
function initialize(){
 try{config=configFromSearch(location.search)}catch{error('Invalid event link. Return to Configure event to create a new preview.');return}
 identity();loadDraft();
 for(const [v,label] of Object.entries(ZONES)){const o=document.createElement('option');o.value=v;o.textContent=label;el('schedule-zone').append(o)}
 for(const [id,label] of CHECKLIST){const l=document.createElement('label'),i=document.createElement('input'),s=document.createElement('span');i.type='checkbox';i.id='check-'+id;s.textContent=label;l.append(i,s);el('readiness-checks').append(l);i.addEventListener('change',prepChange)}
 for(const id of Object.values(scheduleFields))el(id).addEventListener('change',prepChange);
 for(const id of Object.values(projectionFields)){el(id).addEventListener('input',()=>projectionChange(false));el(id).addEventListener('change',()=>projectionChange(true))}
 for(const [id,action] of [['mark-ready','ready'],['start-rehearsal','start'],['close-rehearsal','close'],['revise-plan','revise']])el(id).addEventListener('click',()=>transition(action));
 el('copy-entry').addEventListener('click',()=>copy(entryUrl,'entry-feedback','Player link'));el('print-sign').addEventListener('click',()=>print('entry'));
 el('refresh-actual').addEventListener('click',refresh);el('capture-snapshot').addEventListener('click',capture);
 el('print-report').addEventListener('click',()=>{refresh();print('report')});el('download-report').addEventListener('click',downloadCSV);
 el('copy-report').addEventListener('click',()=>{refresh();copy(reportText(getReport()),'export-feedback','Report summary')});
 readLive();render();
 window.addEventListener('pageshow',e=>{if(e.persisted&&!storageWarning){try{draft=store.read()}catch{}}readLive();render()});
}
initialize();
