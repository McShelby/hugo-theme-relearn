// what the reader selected, restored while the page is parsed
import { absBaseUri } from './config.js';
import { markVariant } from './variant.js';
import { selectTab } from './tabs.js';
import { centerActiveMenuEntry } from './menu.js';

export function init() {
  // the markup preselects the first variant and the first tab of each panel, and both
  // are drawn while the parser is still busy. mutation callbacks run before the next
  // paint, so we correct them as soon as they appear; as they arrive piece by piece, we
  // keep at it until the document is parsed. the same goes for the menu, which starts
  // at its top and is complete once the page body follows it
  var tabSelections = JSON.parse(window.localStorage.getItem(absBaseUri + '/tab-selections') || '{}');
  var isMenuComplete = false;
  var restoreSelections = function () {
    markVariant();
    Object.keys(tabSelections).forEach(function (tabGroup) {
      selectTab(tabGroup, tabSelections[tabGroup]);
    });
    if (!isMenuComplete) {
      isMenuComplete = !!document.querySelector('#R-body');
      centerActiveMenuEntry();
    }
  };
  var observer = new MutationObserver(restoreSelections);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener(
    'DOMContentLoaded',
    function () {
      observer.disconnect();
      restoreSelections();
    },
    { once: true }
  );
}
