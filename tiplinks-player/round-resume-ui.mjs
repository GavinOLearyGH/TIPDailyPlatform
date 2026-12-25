import {holes} from './scorecard.generated.mjs';
import {ROUND_SEAL} from './round-persistence-config.mjs';
import {createJournalStore,journalSummary,JOURNAL_KEY} from './round-journal.mjs';
export const store=createJournalStore(()=>window.localStorage,holes,ROUND_SEAL);
export const resumeHref=j=>'../tiplinks-round/?format='+encodeURIComponent(j.format)+'&resume=1';
export function mountSavedRound(root,{onChange=()=>{},showUnavailable=false}={}){
 const status=root.querySelector('[data-saved-status]'),link=root.querySelector('[data-saved-resume]'),discard=root.querySelector('[data-saved-discard]');
 let info;
 function refresh(){
  info=store.read();root.hidden=info.kind==='empty'||info.kind==='unavailable'&&!showUnavailable;
  link.hidden=info.kind!=='valid';discard.hidden=!['valid','invalid'].includes(info.kind);
  if(info.kind==='valid'){
   const s=journalSummary(info.value,holes);
   status.textContent=s.plan.title+' · '+info.value.day+' · '+(s.complete?'All holes complete · Results ready':s.completed+' of '+s.plan.holes.length+' complete · Hole '+s.next+(s.shots?' in progress':''));
   link.href=resumeHref(info.value);link.textContent=s.complete?'View saved results':'Resume round';
  }else if(info.kind==='invalid')status.textContent='This saved round cannot be restored with this course version. Discard it to start a new round.';
  else if(info.kind==='unavailable')status.textContent='Device storage is unavailable. Enable browser storage to start a saved round; Practice is still available.';
  onChange(info);
  return info;
 }
 discard.addEventListener('click',()=>{
  if(!['valid','invalid'].includes(info?.kind)||!confirm('Discard this saved round? Its progress cannot be recovered.'))return;
  try{store.remove(info.raw);refresh();const title=document.querySelector('main h1');if(title){if(!title.hasAttribute('tabindex'))title.tabIndex=-1;title.focus({preventScroll:true})}}catch{refresh();status.textContent='The saved round changed or could not be removed. Try again.'}
 });
 window.addEventListener('storage',e=>{if(e.key===JOURNAL_KEY||e.key===null)refresh()});
 window.addEventListener('pageshow',refresh);
 refresh();
 return {refresh,get info(){return info}};
}
const root=document.querySelector('[data-saved-round]');
if(root&&!document.body.matches('[data-player-entry=round]'))mountSavedRound(root);
