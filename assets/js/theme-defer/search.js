// marking the terms searched for on the page

import { CONTENT_CHANGED, CONTENT_CHANGING, NO_SCROLL_POSITION, SEARCH_MARKED, T, bus, elc, isPrint, notify, storeInSession } from './core.js';
import { showToast } from './toast.js';
import { closeNav, openNav } from './overlay.js';
import { pluralForm } from './plural.js';

function searchShortcutHandler(event) {
  if (!event.shiftKey && event.altKey && event.ctrlKey && !event.metaKey && event.which == 70 /* f */) {
    showSearch();
  }
}

function showSearch() {
  var s = document.querySelector('.searchbox input.search-by');
  if (!s) {
    return;
  }
  var b = document.querySelector('body');
  if (s == document.activeElement) {
    if (b.classList.contains('sidebar-flyout')) {
      closeNav();
    }
    s.blur();
  } else {
    if (!b.classList.contains('sidebar-flyout')) {
      openNav();
    }
    s.focus();
  }
}

function searchValue() {
  return (window.sessionStorage.getItem(window.relearn.absBaseUri + '/search-value') ?? '').trim();
}

// the words the search found on the pages, for each of the terms searched for
// last; the suggestions answer a term typed again from what they kept, without
// a new search, so its words have to be kept as well
function searchMarks() {
  try {
    var terms = JSON.parse(window.sessionStorage.getItem(window.relearn.absBaseUri + '/search-marks'));
    return Array.isArray(terms) ? terms.filter((term) => Array.isArray(term) && typeof term[0] == 'string' && Array.isArray(term[1]) && term[1].every((mark) => typeof mark == 'string')) : [];
  } catch (e) {
    return [];
  }
}

// what to mark: the words of the term typed, wherever they are, and the words
// the search found for it, as the search engine may find a word by another
// form than the one typed; null if nothing is searched for
function searchRegex(flags) {
  var search = searchValue();
  var typed = search.split(' ').filter((word) => word.trim() != '');
  if (!typed.length) {
    return null;
  }
  var marks = (searchMarks().find((term) => term[0] == search) ?? [])[1] ?? [];
  // the escapes a regex with the u flag accepts
  var escape = (word) => word.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  // of two words starting alike, a regex takes the one it is given first
  var longestFirst = (a, b) => b.length - a.length;
  var pattern = typed.sort(longestFirst).map(escape).join('|');
  if (marks.length) {
    // a word the search found is marked as a word of its own, as a short one
    // would be found inside of many others; \b only knows the letters of
    // English, so the letters of all scripts are looked at instead
    pattern = '(?<![\\p{L}\\p{M}\\p{N}])(?:' + marks.slice().sort(longestFirst).map(escape).join('|') + ')(?![\\p{L}\\p{M}\\p{N}])|' + pattern;
  }
  return new RegExp(pattern, 'iu' + (flags ?? ''));
}

// the search tells the words it found; it answers after the page was marked
// with the term typed, so new words mark it again; returns if it did
window.relearn.setSearchMarks = function (value, marks) {
  value = value.trim();
  // the same words in another order are no change
  marks = marks.slice().sort();
  var terms = searchMarks();
  var known = (terms.find((term) => term[0] == value) ?? [])[1] ?? [];
  if (JSON.stringify(known) == JSON.stringify(marks)) {
    return false;
  }
  var others = terms.filter((term) => term[0] != value);
  terms = others.concat(marks.length ? [[value, marks]] : []);
  var key = window.relearn.absBaseUri + '/search-marks';
  // with a full storage, the words of the oldest terms make room
  terms = terms.slice(-20);
  for (;;) {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(terms));
      break;
    } catch (e) {
      if (terms.length <= 1) {
        // too many words for the storage even alone; the term typed is marked
        // by itself, without the words it had before
        try {
          window.sessionStorage.setItem(key, JSON.stringify(others));
        } catch (e) {
          try {
            window.sessionStorage.removeItem(key);
          } catch (e) {}
        }
        break;
      }
      terms = terms.slice(1);
    }
  }
  // the answer to an earlier term may come in late
  if (searchValue() != value) {
    return false;
  }
  unmark();
  mark();
  scrollMarkedIntoView();
  announceMarked(value);
  return true;
};

function mark() {
  notify(SEARCH_MARKED, { regex: searchRegex('g') });
  var re = searchRegex();
  if (!re) {
    return;
  }

  // mark some additional stuff as searchable
  var bodyInnerLinks = document.querySelectorAll('#R-main a:not(.lightbox-link):not(.btn):not(.lightbox-close)');
  for (var i = 0; i < bodyInnerLinks.length; i++) {
    bodyInnerLinks[i].classList.add('highlight');
  }

  var highlightableElements = document.querySelectorAll('.highlightable');
  highlight(highlightableElements, re, { element: 'mark', className: 'search' });

  var markedElements = document.querySelectorAll('mark.search');
  for (var i = 0; i < markedElements.length; i++) {
    var parent = markedElements[i].parentNode;
    while (parent && parent.classList) {
      if (parent.classList.contains('expand')) {
        if (!parent.classList.contains('expand-marked')) {
          parent.classList.add('expand-marked');
          parent.dataset.open = parent.open ? 'true' : 'false';
          parent.open = true;
        }
      }
      if (parent.tagName.toLowerCase() === 'li' && parent.parentNode && parent.parentNode.tagName.toLowerCase() === 'ul' && parent.parentNode.classList.contains('collapsible-menu')) {
        var toggleInputs = parent.querySelectorAll('input:not(.menu-marked)');
        if (toggleInputs.length) {
          toggleInputs[0].classList.add('menu-marked');
          toggleInputs[0].dataset.checked = toggleInputs[0].checked ? 'true' : 'false';
          toggleInputs[0].checked = true;
        }
      }
      parent = parent.parentNode;
    }
  }
}
window.relearn.markSearch = mark;

function highlight(es, re, options) {
  var settings = {
    className: 'highlight',
    element: 'span',
  };
  Object.assign(settings, options);

  for (var i = 0; i < es.length; i++) {
    highlightNode(es[i], re, settings.element, settings.className);
  }
}

function highlightNode(node, re, nodeName, className) {
  if (node.nodeType === 3 && node.parentElement && node.parentElement.namespaceURI == 'http://www.w3.org/1999/xhtml') {
    // text nodes
    var match = node.data.match(re);
    if (match) {
      var highlight = document.createElement(nodeName || 'span');
      highlight.className = className || 'highlight';
      var wordNode = node.splitText(match.index);
      wordNode.splitText(match[0].length);
      var wordClone = wordNode.cloneNode(true);
      highlight.appendChild(wordClone);
      wordNode.parentNode.replaceChild(highlight, wordNode);
      return 1; //skip added node in parent
    }
  } else if (
    node.nodeType === 1 &&
    node.childNodes && // only element nodes that have children
    !/(script|style)/i.test(node.tagName) && // ignore script and style nodes
    !(node.tagName === nodeName.toUpperCase() && node.className === className)
  ) {
    // skip if already highlighted
    for (var i = 0; i < node.childNodes.length; i++) {
      i += highlightNode(node.childNodes[i], re, nodeName, className);
    }
  }
  return 0;
}

function unmark() {
  var markedElements = document.querySelectorAll('mark.search');
  for (var i = 0; i < markedElements.length; i++) {
    var parent = markedElements[i].parentNode;
    while (parent && parent.classList) {
      if (parent.tagName.toLowerCase() === 'li' && parent.parentNode && parent.parentNode.tagName.toLowerCase() === 'ul' && parent.parentNode.classList.contains('collapsible-menu')) {
        var toggleInputs = parent.querySelectorAll('input.menu-marked');
        if (toggleInputs.length) {
          toggleInputs[0].checked = toggleInputs[0].dataset.checked === 'true';
          toggleInputs[0].dataset.checked = null;
          toggleInputs[0].classList.remove('menu-marked');
        }
      }
      if (parent.classList.contains('expand')) {
        if (parent.classList.contains('expand-marked')) {
          parent.open = parent.dataset.open === 'true';
          parent.dataset.open = null;
          parent.classList.remove('expand-marked');
        }
      }
      parent = parent.parentNode;
    }
  }

  var highlighted = document.querySelectorAll('.highlightable');
  unhighlight(highlighted, { element: 'mark', className: 'search' });
  notify(SEARCH_MARKED, { regex: searchRegex('g') });
}

function unhighlight(es, options) {
  var settings = {
    className: 'highlight',
    element: 'span',
  };
  Object.assign(settings, options);

  for (var i = 0; i < es.length; i++) {
    var highlightedElements = es[i].querySelectorAll(settings.element + '.' + settings.className);
    for (var j = 0; j < highlightedElements.length; j++) {
      var parent = highlightedElements[j].parentNode;
      parent.replaceChild(highlightedElements[j].firstChild, highlightedElements[j]);
      parent.normalize();
    }
  }
}

// replace jQuery.createPseudo with https://stackoverflow.com/a/66318392
function elementContains(regex, e) {
  if (!e) {
    return [];
  }
  var nodes = [];

  var tree = document.createTreeWalker(
    e,
    4, // NodeFilter.SHOW_TEXT
    function (node) {
      return regex.test(node.data);
    },
    false
  );
  var node = null;
  while ((node = tree.nextNode())) {
    nodes.push(node.parentElement);
  }

  return nodes;
}

function searchInputHandler(value) {
  window.sessionStorage.removeItem(window.relearn.absBaseUri + '/search-value');
  unmark();
  if (value.length) {
    storeInSession(window.relearn.absBaseUri + '/search-value', value);
    mark();
    scrollMarkedIntoView();
  }
  announceMarked(value);
}

function scrollMarkedIntoView() {
  // marking expands the sections on the way to a match, so the match itself can
  // end up below the menus fold without anything telling the reader about it
  var wrapper = document.querySelector('#R-content-wrapper');
  var marked = wrapper && wrapper.querySelector('mark.search');
  if (!marked) {
    return;
  }
  var port = wrapper.getBoundingClientRect();
  var box = marked.getBoundingClientRect();
  if (box.top >= port.top && box.bottom <= port.bottom) {
    // it can be seen already, so don't move the menu under the readers eyes
    return;
  }
  // center it like we do for the active entry; a section can be taller than the
  // menu, so we go for the match itself and not for the section containing it
  wrapper.scrollTop += box.top - port.top - (port.height - box.height) / 2;
}

var announceMarkedTimer;
function announceMarked(search, delay = 1000) {
  clearTimeout(announceMarkedTimer);
  if (!search.length || document.querySelector('#R-searchresults')) {
    // the search page tells how many pages were found, which is all that
    // matters there
    return;
  }
  // told a moment after the last change of the term, so not with every key
  // typed; a loaded page needs less of a wait, just enough for a screen reader
  // to be done announcing it, as it drops what changes meanwhile
  announceMarkedTimer = setTimeout(function () {
    var count = document.querySelectorAll('#R-main mark.search').length;
    if (count) {
      showToast(
        pluralForm(T.N_matches_on_page, count)
          .replace('{1}', count)
          .replace('{0}', function () {
            return search;
          })
      );
    }
  }, delay);
}

// outside the search page the search is only loaded once a reader is about to
// use it; its script waits without a source until then
function loadSearch() {
  var script = document.querySelector('#R-search-page-config');
  if (!script || script.hasAttribute('src') || !script.dataset.src) {
    return;
  }
  if (script.dataset.integrity) {
    script.integrity = script.dataset.integrity;
  }
  script.src = script.dataset.src;
}

export function initSearch() {
  if (!isPrint) {
    document.addEventListener('keydown', searchShortcutHandler);
  }
  document.querySelectorAll('.searchbox input.search-by').forEach(function (box) {
    if (box == document.activeElement) {
      loadSearch();
    }
    box.addEventListener('focus', loadSearch, { once: true });
  });
  // content about to be rewritten is read without the marks, and once it is
  // there it is marked anew
  bus.addEventListener(CONTENT_CHANGING, unmark);
  bus.addEventListener(CONTENT_CHANGED, mark);
  // a page without a place to return to starts at the first term searched for
  bus.addEventListener(NO_SCROLL_POSITION, function () {
    // the search page names the term above its results, so it starts at its top
    var re = document.querySelector('#R-searchresults') ? null : searchRegex();
    if (!re) {
      return;
    }
    var found = elementContains(re, elc);
    var searchedElem = found.length && found[0];
    if (searchedElem) {
      searchedElem.scrollIntoView();
      var scrolledY = window.scrollY;
      if (scrolledY) {
        window.scroll(0, scrolledY - 125);
      }
    }
  });

  // sync input/escape between searchbox and searchinput
  var inputs = document.querySelectorAll('input.search-by');
  inputs.forEach(function (e) {
    e.addEventListener('keydown', function (event) {
      if (event.key == 'Escape') {
        var input = event.target;
        if (!searchValue()) {
          input.blur();
        }
        searchInputHandler('');
        inputs.forEach(function (e) {
          e.value = '';
        });
      }
    });
    e.addEventListener('input', function (event) {
      var input = event.target;
      var value = input.value;
      searchInputHandler(value);
      inputs.forEach(function (e) {
        if (e != input) {
          e.value = value;
        }
      });
    });
  });

  document.querySelectorAll('[data-search-clear]').forEach(function (e) {
    e.addEventListener('click', function () {
      inputs.forEach(function (e) {
        e.value = '';
        e.dispatchEvent(new Event('input'));
      });
      window.sessionStorage.removeItem(window.relearn.absBaseUri + '/search-value');
      unmark();
    });
  });

  var urlParams = new URLSearchParams(window.location.search);
  var value = urlParams.get('search-by');
  if (value) {
    storeInSession(window.relearn.absBaseUri + '/search-value', value);
    mark();
  }

  // set initial search value for inputs on page load
  var search = value || window.sessionStorage.getItem(window.relearn.absBaseUri + '/search-value');
  if (search) {
    inputs.forEach(function (e) {
      e.value = search;
      e.dispatchEvent(new Event('input'));
    });
    // nobody is typing, so this takes the place of the wait set by the inputs
    announceMarked(search, 500);
  }

  window.relearn.isSearchInterfaceReady = true;
  window.relearn.executeInitialSearch && window.relearn.executeInitialSearch();
}
