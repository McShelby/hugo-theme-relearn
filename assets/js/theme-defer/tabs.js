// tabs and keeping the selection of a tab group

import { CONTENT_SHOWN, dir_key_end, dir_key_start, holdInPlace, notify, reducedmotion } from './core.js';

function switchTab(tabGroup, tabId, button) {
  var holdButton = holdInPlace(button, function () {
    return animations.some(function (animation) {
      return animation.playState == 'running';
    });
  });

  var activeText = function (panel) {
    return panel.querySelector(':scope > .tab-content-container > .tab-content.active > .tab-content-text');
  };
  var areas = Array.from(document.querySelectorAll('.tab-panel[data-tab-group="' + tabGroup + '"]')).map(function (panel) {
    var text = activeText(panel);
    return { panel: panel, text: text, height: text ? text.getBoundingClientRect().height : 0 };
  });

  window.relearn.selectTab(tabGroup, tabId);
  notify(CONTENT_SHOWN);

  // the new content is there at once and stays at the upper edge, while the area
  // grows or shrinks from the height of the former content to its own
  var animations = [];
  areas.forEach(function (area) {
    var text = activeText(area.panel);
    if (!text || !area.text || text == area.text || reducedmotion.matches) {
      return;
    }
    // a content still on its way from an earlier switch would report the height
    // it has reached by now instead of its own
    text.getAnimations().forEach(function (animation) {
      animation.cancel();
    });
    var height = text.getBoundingClientRect().height;
    if (height == area.height) {
      return;
    }
    // cut off at the height of the area but not to the sides
    animations.push(
      text.animate(
        [
          { height: area.height + 'px', overflowY: 'clip' },
          { height: height + 'px', overflowY: 'clip' },
        ],
        { duration: 175, easing: 'ease' }
      )
    );
  });

  // the areas above the button move it with every step they take
  holdButton();

  storeTabSelection(tabGroup, tabId);
}

function storeTabSelection(tabGroup, tabId) {
  // Store the selection to make it persistent
  if (window.localStorage) {
    var selectionsJSON = window.localStorage.getItem(window.relearn.absBaseUri + '/tab-selections');
    if (selectionsJSON) {
      var tabSelections = JSON.parse(selectionsJSON);
    } else {
      var tabSelections = {};
    }
    tabSelections[tabGroup] = tabId;
    window.localStorage.setItem(window.relearn.absBaseUri + '/tab-selections', JSON.stringify(tabSelections));
  }
}

export function handleTabs() {
  // one listener for all tabs, also those added later; the innermost panel is the
  // one a button belongs to
  document.addEventListener('click', function (event) {
    var button = event.target.closest('.tab-nav-button[data-tab-item]');
    if (!button) {
      return;
    }
    var tabPanel = button.closest('.tab-panel[data-tab-group]');
    tabPanel && switchTab(tabPanel.dataset.tabGroup, button.dataset.tabItem, button);
  });

  // the search of the browser found something in the hidden content of a tab, so
  // the tab is selected; without growing into place, as the browser scrolls to
  // the finding right away
  document.addEventListener('beforematch', function (event) {
    var content = event.target.closest('.tab-content[data-tab-item]');
    var tabPanel = content && content.closest('.tab-panel[data-tab-group]');
    if (!tabPanel || content != event.target) {
      return;
    }
    window.relearn.selectTab(tabPanel.dataset.tabGroup, content.dataset.tabItem);
    notify(CONTENT_SHOWN);
    storeTabSelection(tabPanel.dataset.tabGroup, content.dataset.tabItem);
  });

  // inside of a list of tabs the arrow keys move on to the neighbouring tab,
  // which is selected right away
  document.addEventListener('keydown', function (event) {
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    var button = event.target.closest('.tab-nav-button[data-tab-item]');
    var list = button && button.parentNode;
    if (!list) {
      return;
    }
    var buttons = Array.from(list.querySelectorAll(':scope > .tab-nav-button[data-tab-item]'));
    var index = buttons.indexOf(button);
    if (event.key == dir_key_start) {
      index = (index + buttons.length - 1) % buttons.length;
    } else if (event.key == dir_key_end) {
      index = (index + 1) % buttons.length;
    } else if (event.key == 'Home') {
      index = 0;
    } else if (event.key == 'End') {
      index = buttons.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    buttons[index].focus();
    buttons[index].click();
  });
}
