import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EVENT,PRESETS,configFromSearch,eventKey,eventHref} from '../partner-event/event-config.mjs';
import {createEventStore} from '../partner-event/event-store-v13.mjs';
import {scoreShot} from '../partner-event/event-model-v13.mjs';
import {CHECKLIST,createDelivery,deliveryStore,readyForRehearsal,advanceDelivery,updatePreparation,measureLedger,saveSnapshot,currentReport,reportRows,reportCSV,reportText,organiserHref,normalizeProjection,validateDelivery} from '../partner-event/delivery-model.mjs';
const mem=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),map}};
const checks=Object.fromEntries(CHECKLIST.map(([k])=>[k,true]));
const schedule={date:'2027-03-15',open:'09:00',close:'15:00',zone:'Europe/Dublin'};
const c={...PRESETS.club,name:'Sample review',attempts:2};
const stage=()=>updatePreparation(createDelivery(),{schedule,checks},c);
const shot=(outcome,surface='green')=>scoreShot({outcome:{outcome,to:{x:5,z:10},metrics:{contact:'Clean',total:100}},pin:{x:5,z:9},surface});
test('organiser route preserves the exact V1.3 event configuration',()=>{
 for(const config of [EVENT,c,PRESETS.conference,PRESETS.sponsor]){
  const url=new URL(organiserHref(config),'https://example.org/partner-event/');
  assert.equal(url.pathname,'/partner-event/organiser.html');assert.equal(url.searchParams.get('v'),'1.4');
  assert.equal(eventKey(configFromSearch(url.search)),eventKey(config));
  assert.match(eventHref(config),/preview\.html\?v=1\.3/);
 }
});
test('planned window and readiness are required; rehearsal stages are ordered, local and reversible',()=>{
 const d=createDelivery();assert.equal(readyForRehearsal(d),false);assert.throws(()=>advanceDelivery(d,'ready',c));assert.throws(()=>advanceDelivery(d,'start',c));
 assert.throws(()=>updatePreparation(d,{schedule:{...schedule,date:'2027-02-30'},checks},c),/Invalid/);
 assert.equal(readyForRehearsal(updatePreparation(d,{schedule:{...schedule,close:'08:00'},checks},c)),false);
 assert.equal(readyForRehearsal(updatePreparation(d,{schedule,checks:{...checks,entry:false}},c)),false);
 const ready=advanceDelivery(stage(),'ready',c),running=advanceDelivery(ready,'start',c);
 assert.equal(updatePreparation(ready,{schedule},c).status,'draft');assert.throws(()=>updatePreparation(running,{schedule},c));assert.throws(()=>advanceDelivery(running,'revise',c));
 const closed=advanceDelivery(running,'close',c);assert.throws(()=>updatePreparation(closed,{schedule},c));assert.equal(advanceDelivery(closed,'revise',c).status,'draft');
 assert.throws(()=>validateDelivery({...d,status:'running'},c),/incomplete/);
});
test('drafts are isolated by the exact public config and projection is bounded',()=>{
 const storage=mem(),a=deliveryStore(storage,c),b=deliveryStore(storage,EVENT);
 a.write(stage());assert.deepEqual(a.read().checks,checks);assert.equal(b.read().schedule.date,'');
 assert.deepEqual(normalizeProjection({participants:3.9,contribution:1.234,sponsor:-3,costs:1000001}),{participants:3,contribution:1.23,sponsor:0,costs:1000000});
 assert.throws(()=>a.write({...stage(),projection:{participants:1.5,contribution:0,sponsor:0,costs:0}}));
});
test('only accepted shots are measured; pending/cancelled shots and example players are excluded',()=>{
 const s=mem(),l=createEventStore(s,c);assert.equal(measureLedger(l.read(),c).attempts,0);
 l.begin('pending');assert.equal(measureLedger(l.read(),c).pending,true);assert.equal(measureLedger(l.read(),c).attempts,0);
 l.cancel('pending');assert.equal(measureLedger(l.read(),c).pending,false);assert.equal(measureLedger(l.read(),c).attempts,0);
 l.begin('first');l.complete('first',shot('rest'));assert.deepEqual(measureLedger(l.read(),c),{attempts:1,allowance:2,greens:1,aces:0,best:1/.3048,qualifying:1,finished:false,pending:false});
 const ace={...c,format:'ace'},a=createEventStore(s,ace);
 a.begin('a1');a.complete('a1',shot('rest'));assert.equal(measureLedger(a.read(),ace).qualifying,0);
 a.begin('a2');a.complete('a2',shot('holed'));assert.equal(measureLedger(a.read(),ace).qualifying,1);assert.equal(measureLedger(a.read(),ace).finished,true);
});
test('snapshots replace, survive player resets, and preserve only an aggregate',()=>{
 const l=createEventStore(mem(),c);l.begin('first');l.complete('first',shot('rest'));
 let d=saveSnapshot(stage(),measureLedger(l.read(),c),'2027-03-15T10:00:00.000Z',c);
 l.begin('second');l.complete('second',shot('holed'));
 assert.equal(currentReport(d,measureLedger(l.read(),c),c).measurement.attempts,1);
 d=saveSnapshot(d,measureLedger(l.read(),c),'2027-03-15T11:00:00.000Z',c);
 l.reset();assert.equal(currentReport(d,measureLedger(l.read(),c),c).measurement.attempts,2);
 assert.equal(d.snapshot.measurement.aces,1);assert.equal(d.snapshot.measurement.best,0);
 const serialized=JSON.stringify(d);assert.doesNotMatch(serialized,/"token"|"contact"|"travelYards"|"reason"|"feet"|Example player/);
 assert.throws(()=>saveSnapshot(d,{...d.snapshot.measurement,greens:5},'2027-03-15T11:00:00.000Z',c),/Invalid/);
});
test('report distinguishes measured, unavailable and hypothetical values; exports escape spreadsheet formulas',()=>{
 const config={...c,name:'=Example "Review"',organiser:'Sample Club'},d=stage(),r=currentReport(d,null,config);
 const rows=reportRows(r),get=(label)=>rows.find(x=>x[1]===label)[2];
 assert.equal(get('Accepted shots'),'Unavailable');assert.equal(get('Unique participants'),'Not measured in browser-only preview');
 assert.equal(get('Maximum shot opportunities'),200);assert.equal(get('Illustrative gross'),'$2,500.00');
 assert.equal(get('Illustrative net after entered costs'),'$2,250.00');assert.match(reportText(r),/PLANNING ONLY \(USD\)/);
 assert.match(reportCSV(r),/"'=Example ""Review"""/);assert.doesNotMatch(reportText(r),/Example player A|token/);
});
test('workspace markup contains unique controller targets, review boundary and safe navigation',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const html=read('partner-event/organiser.html'),js=read('partner-event/organiser.mjs'),ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);for(const m of js.matchAll(/\b(?:el|text)\('([^']+)'/g))assert.ok(ids.includes(m[1])||(m[1]==='check-'&&js.includes("i.id='check-'+id")),m[1]);
 for(const m of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),m[1]);
 assert.match(html,/noindex,nofollow/);assert.match(html,/No official event, shared leaderboard, payments or live scheduling/);assert.match(html,/connect-src 'none'/);
 assert.doesNotMatch(js,/fetch\(|XMLHttpRequest/);
 assert.match(read('partner-event/configure.html'),/organiser\.html/);assert.match(read('partner-event/index.html'),/organiser-link\.mjs/);
 assert.match(read('scripts/build.mjs'),/delivery-model\.mjs/);
});
