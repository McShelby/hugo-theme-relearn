// what a printout needs

import { isPrint } from './core.js';

// the print version puts several pages into one document, so a link from one to
// another leads to its place in there instead of the site; that way, it also
// works in a PDF. pages may use the same identifier, and a link goes to the first
// element having it, so what is linked but isn't the first gets another anchor
export function initPrintLinks() {
  if (!isPrint) {
    return;
  }
  // a link may leave out the file name of a page
  var getKey = function (url) {
    return url.replace(/\/index\.html$/, '/');
  };
  var articles = document.querySelectorAll('article[data-r-url]');
  var pages = new Map();
  articles.forEach(function (article) {
    pages.set(getKey(new URL(article.dataset.rUrl, document.baseURI).href), article);
  });
  var anchors = new Map();
  var getAnchor = function (e) {
    if (e.id && document.getElementById(e.id) == e) {
      return e.id;
    }
    if (!anchors.has(e)) {
      var id = 'R-print-' + anchors.size;
      anchors.set(e, id);
      if (e.id) {
        // others may refer to its identifier, so it is kept
        var anchor = document.createElement('span');
        anchor.id = id;
        e.prepend(anchor);
      } else {
        e.id = id;
      }
    }
    return anchors.get(e);
  };
  articles.forEach(function (article) {
    article.querySelectorAll('a[href]:not(svg *)').forEach(function (link) {
      var isLocal = link.getAttribute('href').startsWith('#');
      var parts = link.href.split('#');
      var page = isLocal ? article : pages.get(getKey(parts[0]));
      var id = parts[1];
      if (!page || (isLocal && !id)) {
        return;
      }
      try {
        id = id && decodeURIComponent(id);
      } catch (e) {
        // not encoded, so it is taken as it is
      }
      var target = id ? page.querySelector('#' + CSS.escape(id)) : page;
      if (target) {
        link.setAttribute('href', '#' + encodeURIComponent(getAnchor(target)));
        link.removeAttribute('target');
      }
    });
  });
}

// the menu is not printed, so on paper its logo leads the topbar instead, like
// in the print version; for the time of printing, the topbar gets a copy of it.
// the copy keeps the identifier, as all the styles of the logo go by it, and the
// screen never shows it, so nothing moves behind the print dialog
export function initPrintLogo() {
  var logo = document.querySelector('#R-logo');
  if (!logo) {
    return;
  }
  // the browser prints right after `beforeprint` without waiting for an image,
  // and the logo of the print variant may never have been shown, so that one is
  // loaded ahead of time; the logos of the other variants are never printed
  logo.querySelectorAll('img[loading="lazy"]:not([data-r-logo-variant]:not([data-r-logo-print]) img)').forEach(function (img) {
    img.loading = 'eager';
  });
  // the print version already has the logo in its topbar
  var topbar = document.querySelector('#R-topbar');
  if (!topbar || !logo.closest('#R-sidebar')) {
    return;
  }
  var copyLogo = function () {
    var copy = logo.cloneNode(true);
    // an inlined SVG refers to its parts by their identifiers, and a reference
    // goes to the first element of one, the original in the menu, which is not
    // printed and paints nothing; so the parts of the copy get their own
    var suffix = '-R-print';
    var parts = copy.querySelectorAll('svg[id], svg [id]');
    if (!parts.length) {
      return copy;
    }
    var ids = Array.from(parts).map(function (e) {
      var id = e.id;
      e.id = id + suffix;
      return id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });
    var reference = new RegExp('#(' + ids.join('|') + ')(?![\\w-])', 'g');
    copy.querySelectorAll('svg, svg *').forEach(function (e) {
      Array.from(e.attributes).forEach(function (a) {
        var value = a.value.replace(reference, '#$1' + suffix);
        if (value != a.value) {
          a.value = value;
        }
      });
      if (e.localName == 'style') {
        e.textContent = e.textContent.replace(reference, '#$1' + suffix);
      }
    });
    return copy;
  };
  var copy = null;
  window.addEventListener('beforeprint', function () {
    copy = copy || topbar.insertBefore(copyLogo(), topbar.firstChild);
  });
  window.addEventListener('afterprint', function () {
    copy && copy.remove();
    copy = null;
  });
}
