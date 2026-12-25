import './entry-v02a.mjs';
// Normal Practice never exposes manual developer shot controls. The explicit
// platform catalog route retains them without changing the practice engine.
const p=new URLSearchParams(location.search);
if(p.getAll('developer').length===1&&p.get('developer')==='1'){
 document.getElementById('technical').hidden=false;
 document.body.dataset.developerReview='true';
}
