import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
const root=new URL('../marketing-partnerships/',import.meta.url);
const html=read(new URL('index.html',root),'utf8');
const evidence=JSON.parse(read(new URL('evidence-2026-12-22.json',root),'utf8'));
test('aggregate evidence reconciles',()=>{
 assert.equal(Object.values(evidence.mode_totals).reduce((v,m)=>v+m.shots,0),evidence.shots);
 assert.equal(evidence.periods.reduce((v,p)=>v+p.shots,0),evidence.shots);
 assert.equal(evidence.completed_multi_hole_rounds+evidence.single_shot_attempts,1521);
 assert.ok(evidence.repeat_ids_2plus_days<=evidence.active_browser_ids);
 assert.equal(evidence.active_days,evidence.calendar_days);
 for(const n of [evidence.shots,evidence.active_browser_ids,evidence.completed_multi_hole_rounds,evidence.repeat_ids_2plus_days])assert.ok(html.includes(n.toLocaleString('en-US')));
});
test('every internal jump and copy button targets one element',()=>{
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);
 for(const m of html.matchAll(/(?:href="#|data-copy=")([^"]+)"/g))assert.ok(ids.includes(m[1]),'Missing target '+m[1]);
});
test('review and privacy boundary',()=>{
 assert.match(html,/noindex, nofollow/);
 assert.match(html,/practice-only/);
 assert.match(html,/not measured/);
 assert.doesNotMatch(html+JSON.stringify(evidence),/[a-f0-9]{32,}/i);
});
