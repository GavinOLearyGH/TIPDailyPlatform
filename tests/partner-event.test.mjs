import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EVENT,createEvent,recordAttempt,finishEvent,metrics,scoreShot,sampleLeaderboard,scenario,feetLabel} from '../partner-event/event-model-v13.mjs';
const pin={x:10,z:10};
const shot=(outcome,x=10,z=10,surface='green')=>scoreShot({outcome:{outcome,to:{x,z},metrics:{contact:'Clean',total:100}},pin,surface});
test('real settled proximity, ace and penalty scoring',()=>{
 assert.equal(shot('holed').feet,0);assert.equal(shot('holed').valid,true);
 const good=shot('rest',10.3048,10);assert.ok(Math.abs(good.feet-1)<1e-9);assert.equal(good.valid,true);
 assert.equal(shot('rest',10,10,'sand').valid,false);
 for(const outcome of ['water','out'])assert.equal(shot(outcome).valid,false);
 assert.throws(()=>shot('rest',NaN,10),/Invalid/);
});
test('five attempts, best valid result, completion and restart',()=>{
 let state=createEvent();state=recordAttempt(state,shot('rest',12,10,'rough'));
 assert.equal(metrics(state).best,null);state=recordAttempt(state,shot('rest',11,10));
 state=recordAttempt(state,shot('holed'));state=recordAttempt(state,shot('water'));state=recordAttempt(state,shot('rest',12,10));
 assert.equal(state.finished,true);assert.deepEqual(metrics(state),{attempts:5,remaining:0,greens:3,aces:1,best:0});
 assert.throws(()=>recordAttempt(state,shot('rest')),/remaining/);assert.equal(metrics(createEvent()).attempts,0);
 const early=finishEvent(recordAttempt(createEvent(),shot('rest')));assert.equal(early.finished,true);assert.throws(()=>recordAttempt(early,shot('rest')),/remaining/);
});
test('illustrative board is clearly separated and correctly sorted',()=>{
 const initial=sampleLeaderboard(createEvent());assert.equal(initial.length,4);assert.ok(initial.every(r=>r.example));
 const rows=sampleLeaderboard(recordAttempt(createEvent(),shot('holed')));assert.equal(rows[0].name,'You · this session');assert.equal(rows[0].rank,1);assert.equal(rows.filter(r=>!r.example).length,1);assert.equal(feetLabel(0),'ACE');
 assert.equal(sampleLeaderboard(recordAttempt(createEvent(),shot('rest',20,20,'rough'))).length,4);
});
test('scenario applies cents, boundaries and costs, not actual outcomes',()=>{
 assert.deepEqual(scenario({participants:100,contribution:20,sponsor:500,costs:250}),{participants:100,capacity:500,participationGross:2000,sponsors:500,gross:2500,costs:250,net:2250});
 assert.equal(scenario({participants:3.9,contribution:1.23,sponsor:.11,costs:100}).net,-96.2);
 assert.equal(scenario({participants:-9,contribution:-10,sponsor:'abc',costs:1}).net,-1);
});
test('review boundary and connected navigation',()=>{
 const html=readFileSync(new URL('../partner-event/index.html',import.meta.url),'utf8'),controller=readFileSync(new URL('../partner-event/event-v13.mjs',import.meta.url),'utf8');
 assert.match(html,/noindex,nofollow/);assert.match(html,/Fictional event/);assert.match(html,/not a live competition/);assert.match(html,/No registration or payment/);
 assert.doesNotMatch(controller,/localStorage|fetch\(/);
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 for(const m of [...controller.matchAll(/\b(?:el|text)\('([^']+)'/g)])assert.ok(ids.includes(m[1]),m[1]);
 for(const m of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),m[1]);
 for(const f of ['app/main.mjs','marketing-partnerships/index.html','partnership-showcase/index.html'])assert.match(readFileSync(new URL('../'+f,import.meta.url),'utf8'),/partner-event\/index.html/);
 assert.equal(EVENT.attempts,5);
});

import {createEventStore} from '../partner-event/event-store-v13.mjs';
test('tab-local ledger reserves, resumes, counts exactly once, cancels and resets',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 let ledger=createEventStore(storage);
 assert.equal(ledger.begin('pending').attempt,1);assert.equal(ledger.begin('ignored').token,'pending');
 ledger=createEventStore(storage);assert.equal(ledger.read().pending.token,'pending');
 ledger.cancel('wrong');assert.ok(ledger.read().pending);
 ledger.complete('pending',shot('rest',11,10));
 assert.throws(()=>ledger.complete('pending',shot('holed')),/no longer active/);
 assert.equal(ledger.read().state.attempts.length,1);
 ledger.begin('cancel');ledger.cancel('cancel');assert.equal(ledger.read().state.attempts.length,1);
 for(let i=2;i<=5;i++){ledger.begin('shot'+i);ledger.complete('shot'+i,shot('rest',12,10,'rough'))}
 assert.equal(ledger.read().state.finished,true);assert.throws(()=>ledger.begin('sixth'),/complete/);
 ledger.reset();ledger.begin('stale');ledger.reset();ledger.begin('fresh');
 assert.throws(()=>ledger.complete('stale',shot('holed')),/no longer active/);
 ledger.complete('fresh',shot('holed'));ledger.finish();assert.equal(ledger.read().state.finished,true);
});
test('generated event stage and actual input/camera presentation are identical to TIPLinks',()=>{
 const read=p=>readFileSync(new URL('../dist/'+p,import.meta.url),'utf8');
 const orig=read('tiplinks-estate-vegetation/index.html'),event=read('partner-event/play-v13.html');
 const stage=s=>s.slice(s.indexOf('<div id="stage"'),s.indexOf('<div class="round-actions">'));
 assert.equal(stage(orig),stage(event));
 const original=read('lab/main-tiplinks-estate-vegetation.mjs'),adapter=read('lab/main-tiplinks-partner-event-v13.mjs');
 const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 assert.equal(part(original,'function startSwing','function shoot'),part(adapter,'function startSwing','function shoot'));
 assert.equal(part(original,'function idleFrame','async function start'),part(adapter,'function idleFrame','async function start'));
 assert.equal(part(original,'function refreshRound','function initRenderer'),part(adapter,'function refreshRound','function initRenderer'));
 assert.match(adapter,/cluster-v38\.generated\.mjs/);assert.match(adapter,/estate-vegetation-cluster-v10\.mjs/);
 assert.match(adapter,/commitTeeShot\(after\)/);assert.doesNotMatch(adapter,/el\('manual-strike'\)\.onclick/);
 assert.match(event,/<details id="technical" hidden>/);
});

import {HOLES,PRESETS,validateEvent,encodeEvent,decodeEvent,eventKey,eventHref,configFromSearch} from '../partner-event/event-config.mjs';
import {qrMatrix} from '../partner-event/qr-code.mjs';
test('configuration round-trips, validates supported fields and rejects malformed/duplicate links',()=>{
 const c=validateEvent({...PRESETS.club,name:"Éire Club's Challenge",organiser:'Sample Club',cause:'Community Fund',sponsor:'Example Sponsor',pinId:'rear-right',attempts:2,stimp:14,precipitation:'wet'});
 assert.deepEqual(decodeEvent(encodeEvent(c)),c);assert.equal(eventKey(configFromSearch(new URL(eventHref(c),'https://example.com/').search)),eventKey(c));
 assert.equal(configFromSearch('?entry=qr').slug,EVENT.slug);assert.throws(()=>configFromSearch('?event=broken'),/Invalid/);
 assert.throws(()=>configFromSearch('?event=x&event=y'),/Duplicate/);for(const invalid of [{slug:'private'},{attempts:11},{pinId:'custom'},{format:'stroke'},{wind:'storm'},{stimp:15},{name:''},{name:'a\n'},{organiser:'x'.repeat(49)}])assert.throws(()=>validateEvent({...EVENT,...invalid}));
 assert.ok(eventHref(c).startsWith('./preview.html?'));assert.ok(eventHref(c,'play-v13.html','').startsWith('./play-v13.html?'));
 assert.throws(()=>eventHref(c,'https://example.com'),/Unsupported/);
 const q=qrMatrix(new URL(eventHref(c),'https://gavinolearygh.github.io/TIPDailyPlatform/partner-event/').href);
 assert.ok(q.length>=21&&q.length===q[0].length);assert.equal(q[0].slice(0,7).every(Boolean),true);
});
test('changed rules and identity yield independent ledgers, quotas, rankings and capacity',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const c=validateEvent({...EVENT,format:'ace',attempts:2,name:'Sample ace event'}),a=createEventStore(storage,c),b=createEventStore(storage,EVENT);
 a.begin('a1');a.complete('a1',shot('rest',11,10));assert.equal(a.read().state.finished,false);assert.equal(metrics(a.read().state,c).remaining,1);assert.equal(sampleLeaderboard(a.read().state,c).filter(r=>!r.example).length,0);assert.equal(b.read().state.attempts.length,0);
 a.begin('a2');a.complete('a2',shot('holed'));assert.equal(a.read().state.finished,true);assert.equal(sampleLeaderboard(a.read().state,c).filter(r=>!r.example).length,1);
 assert.equal(scenario({participants:100,contribution:0,sponsor:0,costs:0},c).capacity,200);assert.throws(()=>a.begin('third'),/complete/);
 assert.equal(createEventStore(storage,{...c,name:'Other event'}).read().state.attempts.length,0);
});
test('adapter uses a TIPCore safe relative home route and dynamically validates configured hole',()=>{
 const adapter=readFileSync(new URL('../dist/lab/main-tiplinks-partner-event-v13.mjs',import.meta.url),'utf8');
 assert.equal(adapter,readFileSync(new URL('../dist/lab/main-tiplinks-partner-event.mjs',import.meta.url),'utf8'));
 assert.match(adapter,/homeHref:returnHref\(\)/);assert.match(adapter,/eventHref\(EVENT\)/);assert.match(adapter,/createEventStore\(sessionStorage,EVENT\)/);assert.match(adapter,/holeFor\(EVENT\)\.yards/);
 for(const c of Object.values(PRESETS)){assert.match(eventHref(c),/^(?:\.\.?\/|#|\/[^/])/);assert.doesNotMatch(eventHref(c),/[\\\s]/)}
 const cfg=readFileSync(new URL('../partner-event/configure.html',import.meta.url),'utf8');assert.match(cfg,/Open playable preview/);assert.match(cfg,/noindex,nofollow/);
});
