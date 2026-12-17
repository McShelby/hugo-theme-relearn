// the selected tab of a tab group
// activates the tab `tabId` in every panel of `tabGroup` that has one. it only touches
// what is already there and can be run again at will, so it is safe on a panel the
// parser is still busy with: a panel whose tab has not arrived yet is left alone
export function selectTab(tabGroup, tabId) {
  var tabs = Array.from(document.querySelectorAll('.tab-panel[data-tab-group="' + tabGroup + '"]')).filter(function (e) {
    return !!e.querySelector('[data-tab-item="' + tabId + '"]');
  });
  tabs.forEach(function (tab) {
    // only the items of this panel, not those of a panel nested in one of its tabs
    Array.from(tab.querySelectorAll('[data-tab-item]'))
      .filter(function (e) {
        return e.closest('.tab-panel') == tab;
      })
      .forEach(function (e) {
        var active = e.dataset.tabItem == tabId;
        e.classList.toggle('active', active);
        if (!e.classList.contains('tab-nav-button')) {
          // a hidden content is still found by the search of the browser, which
          // then selects its tab
          e.hidden = active ? false : 'until-found';
          return;
        }
        // of all tabs of a panel only the selected one is a stop for the tab key,
        // the others are reached from there by the arrow keys
        e.setAttribute('aria-selected', active ? 'true' : 'false');
        e.setAttribute('tabindex', active ? '0' : '-1');
      });
  });
}

export function init() {
  // read by theme-defer
  window.relearn.selectTab = selectTab;
}
