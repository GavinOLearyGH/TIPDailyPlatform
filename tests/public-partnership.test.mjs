import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PUBLIC_EVENT,createPublicStore,RETURN_HREF} from '../partner-event/public-config.mjs';
import {EVENT} from '../partner-event/event-config.mjs';
import {createEventStore} from '../partner-event/event-store-v13.mjs';
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('fixed public event reuses original rules in a separate tab-local store',()=>{
 assert.deepEqual(PUBLIC_EVENT,EVENT);
 assert.equal(RETURN_HREF,'./public.html#player');
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const internal=createEventStore(storage,EVENT),visitor=createPublicStore(storage);
 internal.begin('internal');visitor.begin('visitor');
 for(let i=0;i<5;i++){
  const token=visitor.read().pending?.token??'visitor-'+i;visitor.begin(token);
  visitor.complete(token,{valid:true,ace:false,feet:10-i,reason:'On the green',contact:'perfect',travelYards:155});
 }
 assert.equal(visitor.read().state.finished,true);
 assert.equal(visitor.read().state.attempts.length,5);
 assert.equal(internal.read().pending.token,'internal');
 assert.equal(internal.read().state.attempts.length,0);
 visitor.reset();assert.equal(internal.read().pending.token,'internal');
});
test('public pages omit organiser and developer navigation',()=>{
 const entry=source('partner-event/public.html');
 assert.match(entry,/Fictional event/);assert.match(entry,/not a live competition/);
 assert.doesNotMatch(entry,/href="[^"]*(?:configure|organiser|commercial-partnership|course-development|marketing-partnerships)/);
 assert.match(entry,/partnerships\/showcase\//);
 const player=source('dist/partner-event/play-public.html');
 assert.match(player,/main-tiplinks-partner-public-v47\.mjs/);
 assert.doesNotMatch(player,/Platform catalog|href="[^"]*estate-vegetation/);
 const viewer=source('dist/estate-vegetation/public.html');
 assert.match(viewer,/Back to showcase/);assert.doesNotMatch(viewer,/href="[^"]*estate-back-nine|TIPDaily Platform/);
});
