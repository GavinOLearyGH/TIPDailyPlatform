const dialog=document.querySelector('#presenter');
const slides=[...dialog.querySelectorAll('[data-slide]')];
const counter=document.querySelector('#counter');
const previous=document.querySelector('#previous');
const advance=document.querySelector('#advance');
let current=0, launcher=null;
function show(index){
 current=Math.max(0,Math.min(slides.length-1,index));
 slides.forEach((slide,i)=>{slide.hidden=i!==current;});
 counter.textContent=`${current+1} / ${slides.length}`;
 previous.disabled=current===0;
 advance.textContent=current===slides.length-1?'Finish':'Next';
 document.querySelector('#slides').scrollTop=0;
}
function next(){if(current===slides.length-1)dialog.close();else show(current+1);}
for(const button of document.querySelectorAll('[data-present]'))button.addEventListener('click',()=>{launcher=button;show(0);dialog.showModal();document.querySelector('#slides').focus();});
previous.addEventListener('click',()=>show(current-1));
advance.addEventListener('click',next);
document.querySelector('#close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('keydown',event=>{
 if(event.altKey||event.ctrlKey||event.metaKey)return;
 if(event.key==='ArrowRight'){event.preventDefault();next();}
 if(event.key==='ArrowLeft'){event.preventDefault();show(current-1);}
});
dialog.addEventListener('close',()=>launcher?.focus());
document.querySelector('#print').addEventListener('click',()=>window.print());
document.querySelector('#copy').addEventListener('click',async()=>{
 const status=document.querySelector('#status');
 try{await navigator.clipboard.writeText(new URL('index.html',location.href).href);status.textContent='Showcase link copied.';}
 catch{status.textContent='Copy the address from your browser to share this review.';}
});
