import {mountProductHeader} from '../vendor/tipcore/components/product-menu/product-menu.mjs';
mountProductHeader(document.querySelector('#header'),{currentId:'tipdaily',environment:'test',homeHref:'../',discoveryEnabled:false,beforeNavigate:()=>false});

const contents=document.querySelector('#contents'),mobile=matchMedia('(max-width:820px)');
const resize=()=>{contents.open=!mobile.matches};
resize();mobile.addEventListener('change',resize);
contents.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{if(mobile.matches)contents.open=false}));

const status=document.querySelector('#copy-status');
let timer;
function announce(message){status.textContent=message;clearTimeout(timer);timer=setTimeout(()=>{status.textContent=''},5500)}
function selectPrompt(pre){
 pre.focus();
 const selection=window.getSelection();
 if(!selection)return false;
 const range=document.createRange();range.selectNodeContents(pre);
 selection.removeAllRanges();selection.addRange(range);
 return true;
}
for(const button of document.querySelectorAll('button[data-copy]')){
 button.disabled=false;
 button.addEventListener('click',async()=>{
  const pre=document.getElementById(button.dataset.copy);
  if(!pre)return;
  const text=pre.textContent;
  try{
   // Clipboard API requires a secure origin and a direct user gesture.
   await navigator.clipboard.writeText(text);
   announce('Prompt copied to clipboard.');
   return;
  }catch{
   // Local preview / restrictive browser: select the exact prompt, not an
   // abbreviated version. If the legacy copy is denied, keep it selected.
   const details=pre.closest('details');if(details)details.open=true;
   if(selectPrompt(pre)){
    let copied=false;
    try{copied=document.execCommand('copy')}catch{}
    if(copied){window.getSelection()?.removeAllRanges();button.focus();announce('Prompt copied to clipboard.');return}
    announce('Prompt selected. Use your browser’s Copy command.');
   }else announce('Select the prompt text and copy it manually.');
  }
 });
}
document.documentElement.dataset.playbookReady='true';
