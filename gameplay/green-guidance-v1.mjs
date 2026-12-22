// Presentation only: distance to the putting surface, not the selected cup.
import {contains,edgeDistance} from '../construction/geometry.mjs';
import {caddieMessage} from './reads.mjs';
export function nearGreenEdge(geometry,ball,radius=9.144){
 const q=[ball.x,ball.z];return geometry.surfaces.green.some(r=>contains(q,r)||edgeDistance(q,r)<=radius);
}
export function shotGreenGrid(geometry,ball,animating){return !animating&&nearGreenEdge(geometry,ball)}
export function nextShotRead(course,geometry,options){
 // The previous stroke belongs to Patchman, not the next-shot read.
 const {lastShot,...next}=options;
 return caddieMessage(course,{...next,nearGreen:nearGreenEdge(geometry,next.ball,18.288)});
}
