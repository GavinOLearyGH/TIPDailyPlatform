import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {AUDIENCES,SCOPES,PURPOSES,ACCESS,REFERENCES,DEFAULT,MODELS,GATES,OUTPUTS,validateDraft,derive,estimate,formatEstimate,material,encodeCourseTransfer,importCourseTransfer} from '../commercial-partnership/commercial-model.mjs';
import {DEFAULT as COURSE_DEFAULT,validateBrief} from '../course-partnership/partnership-model.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),dist=resolve(root,'dist');
const html=read(resolve(root,'commercial-partnership/index.html'),'utf8'),js=read(resolve(root,'commercial-partnership/commercial.mjs'),'utf8');
test('all six scope options and 1350 proposed partner combinations produce a relevant plan and pilot',()=>{
 assert.equal(Object.keys(SCOPES).length,6);let count=0;
 for(const scope of Object.keys(SCOPES))for(const audience of Object.keys(AUDIENCES))for(const purpose of Object.keys(PURPOSES))for(const access of Object.keys(ACCESS))for(const references of Object.keys(REFERENCES)){
  const d={...DEFAULT,name:'Sample Golf Club',scope,audience,purpose,access,references},b=derive(d);
  assert.equal(b.name,d.name);assert.equal(b.scope,SCOPES[scope].label);assert.equal(b.objective,PURPOSES[purpose].label);assert.equal(b.access,ACCESS[access].label);assert.equal(b.references,REFERENCES[references].label);
  assert.ok(b.pilot&&b.deliverable&&b.program&&b.technical&&b.measures.length>=3);
  assert.equal(b.course,['signature','collection','nine','eighteen'].includes(scope));
  assert.equal(b.preview.split('/').at(-2),b.course?'course-partnership':'partner-event');
  assert.match(material(d,'proposal'),/not a binding offer/);count++;
 }
 assert.equal(count,1350);
});
test('proposal and each outreach material reflect the selected scope and brand while ignoring internal fees',()=>{
 const d={...DEFAULT,name:'Sample Country Club',audience:'country',scope:'eighteen',purpose:'members',access:'member',references:'approved',model:'ongoing',currency:'EUR',initial:'42345.67',monthly:'9876.54',months:'12'};
 for(const key of Object.keys(OUTPUTS)){
  const text=material(d,key);assert.ok(text.includes(d.name));assert.match(text,/The Irish Par|THE IRISH PAR/);
  if(key!=='worksheet'){assert.doesNotMatch(text,/42,345\.67|42345\.67|9,876\.54|9876\.54|160,864\.15/)}
 }
 const proposal=material(d,'proposal');assert.match(proposal,/18-hole course/);assert.match(proposal,/Build \+ ongoing service/);assert.match(proposal,/No prices or dates are quoted/);assert.match(proposal,/authenticated eligibility/);assert.match(proposal,/written permission/);assert.match(proposal,/not a binding offer/);
 assert.match(material(d,'email'),/an 18-hole course/);assert.match(material(d,'conference'),/An 18-hole course/);
 assert.match(material(d,'worksheet'),/EUR\s*42,345\.67/);assert.match(material(d,'worksheet'),/EUR\s*9,876\.54/);
});
test('internal estimates keep blank apart from zero, use integer cents and strip inactive ongoing values',()=>{
 assert.equal(estimate(DEFAULT).total,null);assert.equal(formatEstimate(estimate(DEFAULT)).total,'To be agreed');
 assert.equal(estimate({...DEFAULT,initial:'0'}).total,0);assert.equal(estimate({...DEFAULT,initial:'1000.10'}).total,100010);
 const ongoing={...DEFAULT,model:'ongoing',currency:'GBP',initial:'1000.10',monthly:'99.99',months:'12'};
 assert.deepEqual(estimate(ongoing),{currency:'GBP',initial:100010,monthly:9999,months:12,total:219998});
 assert.equal(estimate({...ongoing,monthly:''}).total,null);assert.equal(estimate({...ongoing,months:''}).total,null);
 const once=validateDraft({...ongoing,model:'project'});assert.equal(once.monthly,'');assert.equal(once.months,'');assert.equal(estimate(once).total,100010);
 for(const bad of ['-1','10.111','1e3','1,000','1000001','NaN','infinity',' 42 '])assert.throws(()=>estimate({...DEFAULT,initial:bad}));
 for(const bad of ['0','61','1.5','-2','1e1'])assert.throws(()=>estimate({...ongoing,months:bad}));
 assert.throws(()=>validateDraft({...DEFAULT,currency:'JPY'}));
});
test('discussion checklist is topic progress, not approval, and scope boundaries remain explicit',()=>{
 const d={...DEFAULT,checks:Object.fromEntries(GATES.map(([k])=>[k,true]))},b=derive(d);
 assert.equal(b.completed,5);assert.equal(b.open.length,0);assert.match(b.next,/explicit scope, commercial and technical approval/);
 assert.match(material(d,'agenda'),/not approvals/);assert.match(material(d,'worksheet'),/explicit approvals still required/);
 assert.match(material(d,'proposal'),/no funds have been collected/);assert.match(material(d,'proposal'),/require separate implementation and validation/);
 assert.match(derive({...DEFAULT,scope:'series'}).pilot,/validate identity, shared results, schedule enforcement/);
 assert.ok(derive({...DEFAULT,scope:'eighteen',model:'pilot'}).approval.some(v=>v.includes('not the entire multi-hole course')));
 assert.throws(()=>validateDraft({...DEFAULT,checks:{objective:true}}));
 for(const key of ['scope','audience','purpose','access','references','context','model','currency'])assert.throws(()=>validateDraft({...DEFAULT,[key]:'__proto__'}));
 for(const name of ['x\nY','\u200bHidden','x'.repeat(65)])assert.throws(()=>validateDraft({...DEFAULT,name}));
 assert.equal(validateDraft({...DEFAULT,name:' <img src=x> '}).name,'<img src=x>');
});
test('V1.5 course transfer round-trips exact approved selections and clears unrelated fee and checklist data',()=>{
 const brief={...COURSE_DEFAULT,name:'Sample Golf Club',audience:'private',scope:'nine',purpose:'members',access:'member',references:'approved'};
 const encoded=encodeCourseTransfer(brief),imported=importCourseTransfer(encoded);
 assert.deepEqual(validateBrief(imported),validateBrief(brief));assert.equal(imported.model,'project');assert.equal(imported.initial,'');assert.equal(imported.monthly,'');assert.equal(imported.months,'');assert.ok(Object.values(imported.checks).every(x=>!x));
 assert.throws(()=>importCourseTransfer('invalid JSON'));assert.throws(()=>importCourseTransfer(JSON.stringify({type:'bad',brief})));
 assert.throws(()=>importCourseTransfer(JSON.stringify({type:'TIP-course-discovery-v1.5',brief:{...brief,scope:'event'}})));
 assert.throws(()=>importCourseTransfer('x'.repeat(2001)));assert.throws(()=>encodeCourseTransfer({...brief,name:'bad\nname'}));
 const controller=read(resolve(root,'course-partnership/course-partnership.mjs'),'utf8');assert.match(controller,/encodeCourseTransfer\(current\)/);assert.match(controller,/'copy-commercial'/);
});
test('links, material controls, copy and print targets, source artifacts and privacy boundary',()=>{
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 for(const m of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),m[1]);
 for(const m of js.matchAll(/\b(?:el|set)\('([^']+)'/g))assert.ok(ids.includes(m[1])||(m[1]==='check-'&&js.includes("i.id='check-'+k")),m[1]);
 for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  if(url.startsWith('#'))continue;const [path,anchor]=url.split('#'),clean=path.split('?')[0],target=resolve(dist,'commercial-partnership',clean+(clean.endsWith('/')?'index.html':''));
  assert.ok(target.startsWith(dist+'/'),url);assert.ok(statSync(target).isFile(),url);if(anchor)assert.match(read(target,'utf8'),new RegExp('id="'+anchor+'"'),url)
 }
 assert.deepEqual([...html.matchAll(/data-material="([^"]+)"/g)].map(m=>m[1]),Object.keys(OUTPUTS));assert.match(html,/noindex,nofollow/);assert.match(html,/connect-src 'none'/);
 assert.doesNotMatch(js,/innerHTML|insertAdjacentHTML|localStorage|sessionStorage|fetch\(|XMLHttpRequest|mailto:/);
 assert.match(js,/navigator.clipboard.writeText/);assert.match(js,/window.print\(\)/);
 for(const p of ['app/main.mjs','marketing-partnerships/index.html','partnership-showcase/index.html','course-development/index.html','course-partnership/index.html'])assert.ok(read(resolve(root,p),'utf8').includes('commercial-partnership/index.html'),p);
 const manifest=JSON.parse(read(resolve(dist,'artifact-manifest.json'),'utf8'));
 for(const f of ['index.html','commercial.css','commercial.mjs','commercial-model.mjs']){
  const source=read(resolve(root,'commercial-partnership',f)),built=read(resolve(dist,'commercial-partnership',f));assert.deepEqual(built,source);assert.equal(manifest.sha256['commercial-partnership/'+f],createHash('sha256').update(built).digest('hex'));
 }
});
