// what the reader has visited and where they were on a page

import { NO_SCROLL_POSITION, elc, isPrintPreview, notify, storeInSession } from './core.js';
import { showToast } from './toast.js';

function clearHistory() {
  var visitedItem = window.relearn.absBaseUri + '/visited-url';
  for (var item in window.sessionStorage) {
    if (item.substring(0, visitedItem.length) === visitedItem) {
      window.sessionStorage.removeItem(item);
      var url = item.substring(visitedItem.length);
      document.querySelectorAll('[data-nav-id="' + url + '"]').forEach(function (e) {
        e.classList.remove('visited');
      });
    }
  }
}

export function initHistory() {
  var visitedItem = window.relearn.absBaseUri + '/visited-url';
  storeInSession(visitedItem + document.querySelector('body').dataset.origin, 1);

  // loop through the sessionStorage and see if something should be marked as visited
  for (var item in window.sessionStorage) {
    if (item.substring(0, visitedItem.length) === visitedItem && window.sessionStorage.getItem(item) == 1) {
      var url = item.substring(visitedItem.length);
      // in case we have `relativeURLs=true` we have to strip the
      // relative path to root
      document.querySelectorAll('[data-nav-id="' + url + '"]').forEach(function (e) {
        e.classList.add('visited');
      });
    }
  }
}

export function initScrollPositionSaver() {
  var scrollPositionKey = window.relearn.absBaseUri + '/scroll-position/' + document.querySelector('body').dataset.origin;

  function savePosition(event) {
    // #959 if we fiddle around with the history during print preview
    // GC will close the preview immediatley
    if (isPrintPreview) {
      return;
    }
    storeInSession(scrollPositionKey, +elc.scrollTop);
  }

  // #996 only where the scrolling has come to rest, as saving on every step is
  // too slow for GC
  elc.addEventListener('scrollend', savePosition);

  document.addEventListener('click', transferScrollToHistory);
  window.addEventListener('pagehide', transferScrollToHistory);
  // #1014 on reload, `pagehide` is too late, as browsers drop what we write to
  // the history there; so this is not redundant
  window.addEventListener('beforeunload', transferScrollToHistory);

  window.addEventListener('popstate', function (event) {
    scrollToPositions();
  });
  new PerformanceObserver(function () {
    scrollToPositions();
  }).observe({ type: 'navigation' });
}

function transferScrollToHistory(event) {
  // #959 Don't modify history during print preview
  if (isPrintPreview) {
    return;
  }

  var scrollPositionKey = window.relearn.absBaseUri + '/scroll-position/' + document.querySelector('body').dataset.origin;
  var scrollTop = window.sessionStorage.getItem(scrollPositionKey);
  if (scrollTop != null) {
    var state = window.history.state || {};
    state = Object.assign({}, typeof state === 'object' ? state : {});
    state.contentScrollTop = +scrollTop;
    window.history.replaceState(state, '');
    window.sessionStorage.removeItem(scrollPositionKey);
  }
}

function scrollToPositions() {
  window.relearn.centerActiveMenuEntry();

  // scroll the content to point of interest;
  // if we have a scroll position saved, the user was here
  // before in his history stack and we want to reposition
  // to the position he was when he left the page;
  // otherwise if he used page search before, we want to position
  // to its last outcome;
  // otherwise he may want to see a specific fragment

  var state = window.history.state || {};
  state = typeof state === 'object' ? state : {};
  if (Object.hasOwn(state, 'contentScrollTop')) {
    window.setTimeout(function () {
      elc.scrollTop = +state.contentScrollTop;
    }, 10);
    return;
  }

  // a link to a section, for example from a search result, is more precise than
  // the first occurrence of a searched term
  if (window.location.hash && window.location.hash.length > 1) {
    window.setTimeout(function () {
      try {
        var e = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
        if (e && e.scrollIntoView) {
          e.scrollIntoView();
        }
      } catch (e) {}
    }, 10);
    return;
  }

  notify(NO_SCROLL_POSITION);
}

export function handleHistoryClearer() {
  document.querySelectorAll('.R-historyclearer button').forEach(function (select) {
    select.addEventListener('click', function (event) {
      clearHistory();
      showToast(window.T_History_cleared);
    });
  });
}
