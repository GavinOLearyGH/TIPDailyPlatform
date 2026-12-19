import {mountProductHeader} from '../vendor/tipcore/components/product-menu/product-menu.mjs';
import {release} from './release.generated.mjs';

// The preview is intentionally not a registered product destination.
// Use the canonical TIPDaily identity without exposing cross-product navigation.
mountProductHeader(document.querySelector('#header'), {
  currentId: release.productId,
  environment: 'test',
  homeHref: './',
  discoveryEnabled: false,
  beforeNavigate: () => false
});
const set = (id, value) => { document.getElementById(id).textContent = value; };
set('version', release.displayVersion);
set('release-platform', release.displayVersion);
set('release-engine', release.engineReference.build);
set('release-core', release.tipCoreVersion);
set('release-design', release.designSystemVersion);
if (location.search) {
  const notice = document.createElement('p');
  notice.className = 'tip-status unavailable';
  notice.setAttribute('role', 'status');
  notice.textContent = 'Course and activity links are not available in this foundation release.';
  document.getElementById('main').prepend(notice);
}
document.documentElement.dataset.previewReady = 'true';
