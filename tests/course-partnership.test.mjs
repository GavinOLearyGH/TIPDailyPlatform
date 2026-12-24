import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SCOPES,AUDIENCES,PURPOSES,ACCESS,REFERENCES,DEFAULT,GATES,validateBrief,makeBrief,briefText,kickoffText} from '../course-partnership/partnership-model.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),dir=resolve(root,'course-partnership'),dist=resolve(root,'dist');
const html=read(resolve(dir,'index.html'),'utf8'),js=read(resolve(dir,'course-partnership.mjs'),'utf8');
test('scope choices, partner audiences, objectives, access and rights form coherent reviewed briefs',()=>{
 assert.equal(Object.keys(SCOPES).length,4);assert.equal(makeBrief(DEFAULT).extent,'1 hole');
 assert.equal(makeBrief({...DEFAULT,scope:'collection'}).extent,'2–8 holes (to agree)');
 assert.equal(makeBrief({...DEFAULT,scope:'nine'}).extent,'9 holes');
 assert.equal(makeBrief({...DEFAULT,scope:'eighteen'}).extent,'18 holes');
 let count=0;
 for(const scope of Object.keys(SCOPES))for(const audience of Object.keys(AUDIENCES))for(const purpose of Object.keys(PURPOSES))for(const access of Object.keys(ACCESS))for(const references of Object.keys(REFERENCES)){
  const input={name:'Sample Golf Club',scope,audience,purpose,access,references},b=makeBrief(input);
  assert.equal(b.name,input.name);assert.equal(b.scope,SCOPES[scope].label);assert.equal(b.access,ACCESS[access].label);assert.equal(b.references,REFERENCES[references].label);
  assert.ok(b.deliverable&&b.pilot&&b.program&&b.technical&&b.metrics.length===3&&b.cautions.length>=3);
  assert.match(briefText(input),/not a quote or commitment/);
  count++;
 }
 assert.equal(count,900);
});
test('invalid choice and invisible control input rejected; names remain plain data',()=>{
 assert.throws(()=>validateBrief(null));assert.throws(()=>validateBrief({...DEFAULT,scope:'36'}));
 for(const key of ['scope','purpose','audience','access','references'])assert.throws(()=>validateBrief({...DEFAULT,[key]:'__proto__'}));
 assert.throws(()=>validateBrief({...DEFAULT,name:'A\nB'}));assert.throws(()=>validateBrief({...DEFAULT,name:'\u200bHidden'}));assert.throws(()=>validateBrief({...DEFAULT,name:'a'.repeat(65)}));
 assert.equal(validateBrief({...DEFAULT,name:'  Éire Golf Club  '}).name,'Éire Golf Club');
 assert.equal(makeBrief({...DEFAULT,name:'<img src=x>'}).name,'<img src=x>');
 assert.doesNotMatch(js,/innerHTML|insertAdjacentHTML|localStorage|sessionStorage|fetch\(|XMLHttpRequest/);
});
test('explicit readiness requirements vary with audience, scope, access, rights and purpose',()=>{
 const privateBrief=makeBrief({...DEFAULT,audience:'private',purpose:'members',access:'member',scope:'eighteen',references:'approved'});
 assert.match(privateBrief.accessNote,/authenticated eligibility/);assert.match(privateBrief.referenceNote,/written permission/);
 assert.match(privateBrief.program,/championship/);assert.match(privateBrief.technical,/master routing/);
 const eventBrief=makeBrief({...DEFAULT,audience:'events',purpose:'charity',scope:'nine',access:'invite'});
 assert.ok(eventBrief.cautions.some(s=>s.includes('signature-hole event pilot first')));
 assert.ok(eventBrief.cautions.some(s=>s.includes('No fundraising is represented as collected')));
 assert.match(eventBrief.accessNote,/QR alone does not restrict access/);
 const membership=makeBrief({...DEFAULT,purpose:'members'});
 assert.ok(membership.cautions.some(s=>s.includes('cannot be made private')));
});
test('handoff is grounded, first-gate only and preserves existing platform',()=>{
 const draft={...DEFAULT,name:'Sample Country Club',audience:'country',scope:'eighteen',purpose:'repeat',access:'member'};
 const full=briefText(draft),kick=kickoffText(draft);
 for(const s of ['Sample Country Club','18-hole course','Member-controlled access','Repeat play','Active browser/session IDs','Reference approach','not a quote or commitment'])assert.ok(full.includes(s),s);
 assert.ok(kick.includes(full));for(const s of ['FIRST GATE ONLY','Stop at this first approval gate','Course Data Contract','Springhaven','TIPmas','event functionality','live site','existing TIPLinks','gameplay/HUD/engine','Do not promise dates, prices'])assert.ok(kick.includes(s),s);
 assert.match(kick,/course-development\/index.html/);assert.match(kick,/marketing-partnerships\/index.html/);
});
test('every link, local asset, copy target, navigation anchor and all twelve technical stages resolve',()=>{
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 for(const m of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),m[1]);
 for(const m of js.matchAll(/\b(?:el|set)\('([^']+)'/g))assert.ok(ids.includes(m[1]),m[1]);
 for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  if(url.startsWith('#'))continue;
  const [path,anchor]=url.split('#');const target=resolve(dist,'course-partnership',path.split('?')[0]+(path.endsWith('/')?'index.html':''));
  assert.ok(target.startsWith(dist+'/'),url);assert.ok(statSync(target).isFile(),url);
  if(anchor)assert.match(read(target,'utf8'),new RegExp('id="'+anchor+'"'),url);
 }
 const guide=read(resolve(root,'course-development/index.html'),'utf8');
 assert.equal(GATES.length,12);
 for(const [id] of GATES){assert.ok(html.includes('course-development/index.html#'+id),id);assert.ok(guide.includes('id="'+id+'"'),id)}
 assert.deepEqual([...html.matchAll(/data-scope="([^"]+)"/g)].map(x=>x[1]),Object.keys(SCOPES));
});
test('public review boundaries and bidirectional playbook links, build artifacts and source integrity',()=>{
 assert.match(html,/noindex,nofollow/);assert.match(html,/connect-src 'none'/);assert.match(html,/not currently activated services/);assert.match(html,/nothing is submitted, saved or written to a share link/);
 for(const p of ['app/main.mjs','marketing-partnerships/index.html','partnership-showcase/index.html','course-development/index.html'])assert.ok(read(resolve(root,p),'utf8').includes('course-partnership/index.html'),p);
 const manifest=JSON.parse(read(resolve(dist,'artifact-manifest.json'),'utf8'));
 for(const f of ['index.html','course-partnership.css','course-partnership.mjs','partnership-model.mjs']){
  const source=read(resolve(dir,f)),built=read(resolve(dist,'course-partnership',f));
  assert.deepEqual(built,source);assert.equal(manifest.sha256['course-partnership/'+f],createHash('sha256').update(built).digest('hex'));
 }
});
