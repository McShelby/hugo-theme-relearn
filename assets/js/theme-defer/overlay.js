// what lies above the page: the sidebar in the small layout, the flyouts of
// the topbar and the enlarged graphs and images, and the keys that open them

import { isPrint } from './core.js';

// our shortcuts stay on the deprecated `event.which`: it names the letter on the
// key in the reader's layout, which neither replacement does. `event.key` gives
// the character typed, so a non-Latin layout never produces our letters and on
// Windows, where Ctrl+Alt is AltGr, some layouts type another character instead;
// `event.code` gives the key's position on a US keyboard, which moves our
// letters on layouts like AZERTY
function navShortcutHandler(event) {
  if (!event.shiftKey && event.altKey && event.ctrlKey && !event.metaKey && event.which == 78 /* n */) {
    toggleNav();
  }
}

function tocShortcutHandler(event) {
  if (!event.shiftKey && event.altKey && event.ctrlKey && !event.metaKey && event.which == 84 /* t */) {
    toggleToc();
  }
}

function editShortcutHandler(event) {
  if (!event.shiftKey && event.altKey && event.ctrlKey && !event.metaKey && event.which == 87 /* w */) {
    showEdit();
  }
}

function printShortcutHandler(event) {
  if (!event.shiftKey && event.altKey && event.ctrlKey && !event.metaKey && event.which == 80 /* p */) {
    showPrint();
  }
}

// a toggling button tells assistive technology whether its target is shown
function setExpanded(toggles, expanded) {
  toggles.forEach(function (e) {
    e.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  });
}

// back to the button that opened what was just closed; one that is not
// displayed can not take the focus, which then stays where it is
function focusToggle(toggle) {
  if (toggle) {
    toggle.focus();
  }
}

function getNavToggles() {
  return document.querySelectorAll('button[data-button-action="toggle-nav"]');
}

// in the small layout the open sidebar lies above the page, which then is out
// of reach for the keyboard and screen readers, same as it is for the mouse;
// the overlay stays in reach, as a click on it closes the sidebar
function adjustNavInert() {
  var b = document.querySelector('body');
  var covered = document.documentElement.classList.contains('menu-s-width') && b.classList.contains('sidebar-flyout');
  document.querySelectorAll('#R-body > :not(#R-body-overlay)').forEach(function (e) {
    e.inert = covered || lightboxInerted.includes(e);
  });
}

// an enlarged graph or image tells assistive technology that it is modal, so
// what lies beside it is out of reach for the keyboard and screen readers, same
// as it is for the mouse below its backdrop; the toasts stay, as they tell of
// what is done inside. what someone else made inert is left alone
var lightboxes = {};
var lightboxInerted = [];
export function setLightboxInert(kind, box) {
  // the open sidebar makes the page inert, the lightbox inside of it included,
  // so only one of them can be open at a time
  if (box && document.querySelector('body').classList.contains('sidebar-flyout')) {
    closeNav();
  }
  lightboxes[kind] = box;
  var inert = [];
  Object.values(lightboxes).forEach(function (box) {
    for (var e = box; e && e != document.body; e = e.parentElement) {
      Array.from(e.parentElement.children).forEach(function (sibling) {
        if (sibling != e && sibling.id != 'toast-container' && (!sibling.inert || lightboxInerted.includes(sibling))) {
          inert.push(sibling);
        }
      });
    }
  });
  lightboxInerted.forEach(function (e) {
    if (!inert.includes(e)) {
      e.inert = false;
    }
  });
  inert.forEach(function (e) {
    e.inert = true;
  });
  lightboxInerted = inert;
  adjustNavInert();
}

export function openNav() {
  // the flyout only exists in the small layout of a page with a sidebar, and
  // never above an enlarged graph or image
  var hasFlyout = document.documentElement.classList.contains('menu-s-width') && document.querySelector('#R-sidebar');
  if (!hasFlyout || Object.values(lightboxes).some(Boolean)) {
    return;
  }
  closeSomeTopbarButtonFlyout();
  var b = document.querySelector('body');
  b.classList.add('sidebar-flyout');
  adjustNavInert();
  setExpanded(getNavToggles(), true);
  var a = document.querySelector('#R-sidebar a');
  if (a) {
    a.focus();
  }
}

export function closeNav() {
  var b = document.querySelector('body');
  var wasOpen = b.classList.contains('sidebar-flyout');
  b.classList.remove('sidebar-flyout');
  adjustNavInert();
  setExpanded(getNavToggles(), false);
  // the sidebar is about to be hidden, which would drop the focus resting in it
  if (wasOpen && document.activeElement.closest('#R-sidebar')) {
    focusToggle(getNavToggles()[0]);
  }
}

function toggleNav() {
  var b = document.querySelector('body');
  if (b.classList.contains('sidebar-flyout')) {
    closeNav();
  } else {
    openNav();
  }
}

function navEscapeHandler(event) {
  if (event.key == 'Escape') {
    // without an open sidebar there is nothing to close, and the focus stays
    // where it is
    if (document.querySelector('body').classList.contains('sidebar-flyout')) {
      closeNav();
      focusToggle(getNavToggles()[0]);
    }
  }
}

function getTopbarButtonParent(e) {
  var button = e;
  while (button && !button.classList.contains('topbar-button')) {
    button = button.parentElement;
  }
  return button;
}

function getTopbarButtonToggles(button) {
  return button.querySelectorAll(':scope > .btn > button');
}

function openTopbarButtonFlyout(button) {
  closeNav();
  var body = document.querySelector('body');
  button.classList.add('topbar-flyout');
  body.classList.add('topbar-flyout');
  setExpanded(getTopbarButtonToggles(button), true);
  // the focus rests on the button, wherever the flyout was opened from; this
  // announces its new state and has the flyout next in reach
  focusToggle(getTopbarButtonToggles(button)[0]);
}

function closeTopbarButtonFlyout(button) {
  var body = document.querySelector('body');
  button.classList.remove('topbar-flyout');
  body.classList.remove('topbar-flyout');
  setExpanded(getTopbarButtonToggles(button), false);
}

function closeSomeTopbarButtonFlyout() {
  var someButton = document.querySelector('.topbar-button.topbar-flyout');
  if (someButton) {
    closeTopbarButtonFlyout(someButton);
  }
  return someButton;
}

function toggleTopbarButtonFlyout(button) {
  var someButton = closeSomeTopbarButtonFlyout();
  if (button && button != someButton) {
    openTopbarButtonFlyout(button);
  }
}

function toggleTopbarFlyout(e) {
  var button = getTopbarButtonParent(e);
  if (!button) {
    return;
  }
  toggleTopbarButtonFlyout(button);
}

export function toggleTopbarFlyoutEvent(event) {
  if (event.target.classList.contains('topbar-content') || event.target.classList.contains('topbar-content-wrapper')) {
    // the scrollbar was used, don't close flyout
    return;
  }
  toggleTopbarFlyout(event.target);
}

export function handleTopbarButtons() {
  // a toggle of the author: what it shows and hides is unknown to us, so each
  // click changes its state; capturing, for the author's own listener to
  // already find the new state. our own toggles are set where their target
  // is shown and hidden, as that happens by other means than a click as well
  document.addEventListener(
    'click',
    function (event) {
      var button = event.target.closest('.btn > button[aria-expanded]');
      if (!button || ['toggle-nav', 'toggle-flyout'].includes(button.dataset.buttonAction)) {
        return;
      }
      setExpanded([button], button.getAttribute('aria-expanded') != 'true');
    },
    true
  );

  // one listener for all buttons declaring an action, wherever they were moved to;
  // an action we don't know is left to the author's own listener
  document.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-button-action]');
    if (!button) {
      return;
    }
    var action = button.dataset.buttonAction;
    if (action == 'toggle-nav') {
      toggleNav();
    } else if (action == 'toggle-flyout') {
      toggleTopbarFlyout(button);
    }
  });
}

function topbarFlyoutEscapeHandler(event) {
  if (event.key == 'Escape') {
    // the target is where the key was pressed; closing moves the focus away
    var target = event.target;
    var button = closeSomeTopbarButtonFlyout();
    if (button) {
      // who is in the flyout loses their place with it and goes back to the
      // button; who has moved on elsewhere stays where they are
      focusToggle(button.contains(target) ? getTopbarButtonToggles(button)[0] : target);
    }
  }
}

function toggleToc() {
  toggleTopbarButtonFlyout(document.querySelector('.topbar-button-toc'));
}

function showEdit() {
  var l = document.querySelector('.topbar-button-edit a');
  if (l) {
    l.click();
  }
}

function showPrint() {
  var l = document.querySelector('.topbar-button-print a');
  if (l) {
    l.click();
  }
}

export function initOverlays() {
  if (isPrint) {
    return;
  }

  document.addEventListener('keydown', editShortcutHandler);
  document.addEventListener('keydown', navShortcutHandler);
  document.addEventListener('keydown', printShortcutHandler);
  document.addEventListener('keydown', tocShortcutHandler);
  document.addEventListener('keydown', navEscapeHandler);
  document.addEventListener('keydown', topbarFlyoutEscapeHandler);

  var b = document.querySelector('#R-body-overlay');
  if (b) {
    b.addEventListener('click', closeNav);
  }
  var m = document.querySelector('#R-main-overlay');
  if (m) {
    m.addEventListener('click', closeSomeTopbarButtonFlyout);
  }

  // the content is out of reach as long as the sidebar lies above it, so the
  // sidebar is closed before the browser follows the link
  var s = document.querySelector('#R-skiplink');
  if (s) {
    s.addEventListener('click', closeNav);
  }
  // the same goes for any other link of the sidebar to a place on this page
  var sidebar = document.querySelector('#R-sidebar');
  if (sidebar) {
    sidebar.addEventListener('click', function (event) {
      var a = event.target.closest('a[href]');
      if (a && a.hash && a.pathname == window.location.pathname && a.search == window.location.search) {
        closeNav();
      }
    });
  }
}

// the topbar puts its buttons where the width of the page has room for them
export function initTopbar() {
  var html = document.documentElement;
  var body = document.querySelector('body');
  var topbar = document.querySelector('#R-topbar');
  function addTopbarButtonInfos() {
    // initially add some management infos to buttons and areas
    var areas = body.querySelectorAll('.topbar-area');
    areas.forEach(function (area) {
      area.dataset.area = 'area-' + area.dataset.area;
      var buttons = area.querySelectorAll(':scope > .topbar-button');
      buttons.forEach(function (button) {
        button.dataset.origin = area.dataset.area;
        button.dataset.action = 'show';
        var placeholder = document.createElement('div');
        placeholder.classList.add('topbar-placeholder');
        placeholder.dataset.action = 'show';
        button.insertAdjacentElement('afterend', placeholder);
      });
      var placeholder = document.createElement('div');
      area.insertAdjacentElement('beforeend', placeholder);
      var hidden = document.createElement('div');
      hidden.classList.add('topbar-hidden');
      hidden.dataset.area = area.dataset.area;
      var hplaceholder = document.createElement('div');
      hidden.insertAdjacentElement('beforeend', hplaceholder);
      area.insertAdjacentElement('afterend', hidden);
    });
  }
  function moveAreaTopbarButtons(width) {
    topbar.querySelectorAll('.topbar-hidden .topbar-button').forEach(function (button) {
      // move hidden to origins area
      var placeholder = button.parentNode.parentNode.querySelector(':scope > .topbar-area .topbar-placeholder[data-action="hide"]');
      placeholder.dataset.action = 'show';
      button.dataset.action = 'show';
      placeholder.insertAdjacentElement('beforebegin', button);
    });
    topbar.querySelectorAll('.topbar-area .topbar-button').forEach(function (button) {
      var current_area = button.dataset.action;
      var origin_area = button.dataset.origin;
      if (current_area != 'show' && origin_area != current_area) {
        // move moved to origins area
        var placeholder = topbar.querySelector('.topbar-area[data-area="' + origin_area + '"] > .topbar-placeholder[data-action="' + current_area + '"]');
        placeholder.dataset.action = 'show';
        button.dataset.action = 'show';
        placeholder.insertAdjacentElement('beforebegin', button);
      }
    });
    Array.from(topbar.querySelectorAll('.topbar-area .topbar-button'))
      .reverse()
      .forEach(function (button) {
        var parent = button.parentElement;
        var current_area = parent.dataset.area;
        var action = button.dataset['width' + width.toUpperCase()];
        if (action == 'show') {
        } else if (action == 'hide') {
          // move to origins hidden
          var hidden = button.parentNode.parentNode.querySelector(':scope > .topbar-hidden > *');
          var placeholder = button.nextSibling;
          placeholder.dataset.action = action;
          button.dataset.action = action;
          hidden.insertAdjacentElement('beforebegin', button);
        } else if (action != current_area) {
          // move to action area
          var dest = button.parentNode.parentNode.querySelector('.topbar-area[data-area="' + action + '"] > *');
          if (dest) {
            var placeholder = button.nextSibling;
            placeholder.dataset.action = action;
            button.dataset.action = action;
            dest.insertAdjacentElement('beforebegin', button);
          }
        }
      });
  }
  function moveTopbarButtons() {
    var isS = html.classList.contains('menu-s-width');
    var isM = html.classList.contains('menu-m-width');
    var isL = html.classList.contains('menu-l-width');
    // move buttons once, width has a distinct value
    if (isS && !isM && !isL) {
      moveAreaTopbarButtons('s');
    } else if (!isS && isM && !isL) {
      moveAreaTopbarButtons('m');
    } else if (!isS && !isM && isL) {
      moveAreaTopbarButtons('l');
    }
  }
  function adjustEmptyTopbarContents() {
    var buttons = Array.from(document.querySelectorAll('.topbar-button > .topbar-content > .topbar-content-wrapper'));
    // we have to reverse order to make sure to handle innermost areas first
    buttons.reverse().forEach(function (wrapper) {
      var button = getTopbarButtonParent(wrapper);
      if (button) {
        var isEmpty = true;
        var area = wrapper.querySelector(':scope > .topbar-area');
        if (area) {
          // if it's an area, we have to check each contained button
          // manually for its display property
          var areabuttons = area.querySelectorAll(':scope > .topbar-button');
          isEmpty = true;
          areabuttons.forEach(function (ab) {
            if (ab.style.display != 'none') {
              isEmpty = false;
            }
          });
        } else {
          isEmpty = !wrapper.innerHTML.trim();
        }
        button.querySelector('button').disabled = isEmpty;
        button.querySelector('.btn').classList.toggle('interactive', !isEmpty);
        button.style.display = isEmpty && button.dataset.contentEmpty == 'hide' ? 'none' : 'inline-block';
      }
    });
  }
  function adjustBreadcrumbTabstops() {
    // the small layout puts the linked entries out of sight, where they must
    // not be a stop for the tab key but stay for screen readers; an entry
    // that is always out of sight is written that way and left alone
    var isS = html.classList.contains('menu-s-width');
    topbar.querySelectorAll('.topbar-breadcrumbs li:not(.a11y-only) > a').forEach(function (a) {
      if (isS) {
        a.setAttribute('tabindex', '-1');
      } else {
        a.removeAttribute('tabindex');
      }
    });
  }
  function onWidthChange() {
    moveTopbarButtons();
    adjustEmptyTopbarContents();
    adjustBreadcrumbTabstops();
    adjustNavInert();
  }
  if (topbar) {
    // theme-boot keeps the width classes up to date
    document.addEventListener('themeWidthChanged', onWidthChange);

    addTopbarButtonInfos();
    moveTopbarButtons();
    adjustEmptyTopbarContents();
    adjustBreadcrumbTabstops();
  }
}
