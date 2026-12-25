import {EVENT} from './event-config.mjs';
import {createEventStore} from './event-store-v13.mjs';

// Same fixed TIPLinks event, isolated session namespace. No URL-controlled events.
export const PUBLIC_EVENT=EVENT;
export const RETURN_HREF='./public.html#player';
export function createPublicStore(storage){
 return createEventStore({
  getItem:key=>storage.getItem('tip.public-partnership.v1:'+key),
  setItem:(key,value)=>storage.setItem('tip.public-partnership.v1:'+key,value)
 },PUBLIC_EVENT);
}
