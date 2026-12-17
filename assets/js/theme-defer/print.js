// what a printout of the screen version needs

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
