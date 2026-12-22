// Review navigation only. Each hole remains a separate admitted practice session.
export function nextReviewSetup(list,setup,complete){
 if(!complete||!setup)return null;
 const i=list.findIndex(entry=>entry.slug===setup.slug);
 if(i<0||i===list.length-1)return null;
 const next=list[i+1];
 return {...setup,slug:next.slug,teeId:next.tees.find(t=>t.teeId===setup.teeId)?.teeId??next.tees[0].teeId,
  pinId:next.pins.find(p=>p.pinId===setup.pinId)?.pinId??next.pins.find(p=>p.pinId==='centre')?.pinId??next.pins[0].pinId};
}
