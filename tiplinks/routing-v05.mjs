// Centreline studies only; not Course Data Contract packages or fairways.
// Route lengths are measured along the indicated provisional dogleg line.
export const proposed=[
 {n:10,par:4,name:'Return to the Atlantic',points:[[1270,830],[1135,912],[1000,1105]],width:62},
 {n:11,par:4,name:'The Coastal Sweep',points:[[900,1035],[725,1177],[605,1340]],width:64},
 {n:12,par:4,name:'The Southern Headland',points:[[675,1370],[540,1480],[455,1608]],width:56},
 {n:13,par:5,name:'The Dune Traverse',points:[[585,1600],[760,1425],[1055,1380]],width:78},
 {n:14,par:5,name:'The Long Dunes',points:[[1190,1400],[1385,1465],[1650,1420]],width:72},
 {n:15,par:4,name:'The Cross-Dune',points:[[1650,1325],[1435,1285],[1215,1255]],width:64},
 {n:16,par:3,name:'The Saddle',points:[[1165,1195],[1350,1145]],width:48},
 {n:17,par:4,name:'The Rising Diagonal',points:[[1430,1095],[1570,1040],[1750,865]],width:64},
 {n:18,par:4,name:'The Homeward Ridge',points:[[1780,775],[1565,760],[1355,850]],width:68}
].map(r=>({...r,yards:Math.round(r.points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-r.points[i][0],p[1]-r.points[i][1]),0)/.9144)}));
export const estateSize={width:2000,depth:1770};
