// A presentation adapter only. It selects an already admitted hole through
// the existing UI; weather, providers, game stage and progression are untouched.
import {holes} from './scorecard.generated.mjs';
import {courseDay,roundPlan,holeRange,requestedFormat,practiceEntry} from './round-formats.mjs';
const $=id=>document.getElementById(id),daily=document.body.dataset.playerEntry==='daily',format=daily?requestedFormat(location.search):null;
const plan=format?roundPlan(format,courseDay(),holes):null,practice=daily?null:practiceEntry(location.search);
if(plan){
 $('round-preview').hidden=false;
 $('round-preview-title').textContent=plan.title+' · '+holeRange(plan);
 $('round-preview-detail').textContent='Par '+plan.par+' · '+plan.yards.toLocaleString('en-US')+' yards · '+plan.day+' UTC';
 $('round-preview-holes').hidden=true;
 $('start').textContent='Preview opening hole';
}
if(practice){
 const labels={choose:'Choose any hole',front:'Front nine · Start at Hole 1',back:'Back nine · Start at Hole 10',all:'Full course · Start at Hole 1'};
 $('practice-selection').textContent=labels[practice.mode];
 document.querySelectorAll('[data-practice-mode]').forEach(a=>{if(a.dataset.practiceMode===practice.mode)a.setAttribute('aria-current','page')});
}
const start=plan?.start??practice?.start;
if(start){
 const choose=()=>{if(document.documentElement.dataset.labState==='ready'){
  const b=document.querySelector('#holes button[data-slug="tiplinks-hole-'+start+'"]');
  if(b)b.click();
 }};
 const obs=new MutationObserver(choose);
 obs.observe(document.documentElement,{attributes:true,attributeFilter:['data-lab-state']});choose();
}
