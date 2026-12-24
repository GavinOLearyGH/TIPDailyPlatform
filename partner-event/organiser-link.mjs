import {configFromSearch} from './event-config.mjs';
import {organiserHref} from './delivery-model.mjs';
const link=document.getElementById('organiser-workspace-link');
if(link)try{link.href=organiserHref(configFromSearch(location.search))}catch{link.hidden=true}
