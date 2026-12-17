// the variants of the theme and where the site is served from; the variants come
// with the script, which is built for each site
import * as params from '@params';

// the variants as configured, and the ones the variant switcher offers
export var themeVariants = params.themeVariants;
export var forceDefaultThemeVariant = params.forceDefaultThemeVariant;
export var themevariants = themeVariants
  .filter(function (variant) {
    return !variant.hidden;
  })
  .map(function (variant) {
    return variant.identifier;
  });

// what we keep in the browsers storage is filed below the root of the site as it is
// served, which may be another host than the configured `baseURL` or the file
// system; this script sits in the `js` directory of that root, whatever page loads it
export var absBaseUri;

export function init() {
  absBaseUri = new URL('..', document.currentScript.src).href.replace(/\/+$/, '');

  window.relearn = window.relearn || {};
  window.relearn.absBaseUri = absBaseUri;
  window.relearn.themevariants = themevariants;
}
