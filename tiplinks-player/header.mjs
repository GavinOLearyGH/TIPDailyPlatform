/** TIPLinks V0.1 — player-specific host adapter, not a TIPCore fork. */
import {mountProductHeader} from '../vendor/tipcore-0.4.0/components/product-menu/product-menu.mjs';
import {registry} from '../vendor/tipcore-0.4.0/registry/products.generated.mjs';
import {registryForHost} from '../vendor/tipcore-0.4.0/registry/preview-routing.mjs';
export const CLUBHOUSE='https://gavinolearygh.github.io/TIPClubhouse/';
export function mountTipLinksHeader(root){
 let active=false;
 const doc=root.ownerDocument,win=doc.defaultView;
 const permitted=()=>!active;
 const host=mountProductHeader(root,{currentId:'tiplinks',environment:'test',homeHref:'../tiplinks-estate-vegetation/',registryData:registryForHost(registry,win.location.hostname),beforeNavigate:permitted});
 // TIPClubhouse is a return route, not a product or fifth pillar.
 const nav=host.header.querySelector('.tip-product-nav');
 const clubhouse=doc.createElement('a');clubhouse.className='tip-product-nav__link tiplinks-clubhouse';clubhouse.href=CLUBHOUSE;
 clubhouse.textContent='‹ TIPClubhouse';clubhouse.setAttribute('aria-label','Return to TIPClubhouse');
 clubhouse.addEventListener('click',event=>{if(!permitted())event.preventDefault()});
 nav.querySelector('.tip-product-nav__head').after(clubhouse);
 const identity=host.header.querySelector('.tip-app-header__identity');
 identity.addEventListener('click',event=>{if(!permitted())event.preventDefault()});
 const unload=event=>{if(active){event.preventDefault();event.returnValue=''}};
 function setSessionActive(value){
  if(active===value)return;
  active=value;
  host.setDiscoveryEnabled(!active);
  if(active){identity.setAttribute('aria-disabled','true');identity.tabIndex=-1;win.addEventListener('beforeunload',unload)}
  else{identity.removeAttribute('aria-disabled');identity.removeAttribute('tabindex');win.removeEventListener('beforeunload',unload)}
 }
 return Object.freeze({setSessionActive});
}
