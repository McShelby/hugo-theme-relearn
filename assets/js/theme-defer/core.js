// what all parts of the theme share: the environment of the page, and the few
// helpers the parts call directly. a part calls directly only on the parts
// loaded before it, see `index.js`; everything else it learns of by the events
// they send on `document`
import * as params from '@params';

window.relearn = window.relearn || {};

// the texts of the theme in the language of the page; the bundle carries those of
// every language of the site, so all of them share it
export var T = params.translations[document.querySelector('#R-theme-page-config').dataset.languageName];

export var isPrint = document.querySelector('body').classList.contains('print');
// whether the browser is laying out a printout of this page right now
export var isPrintPreview = false;
window.addEventListener('beforeprint', function () {
  isPrintPreview = true;
});
window.addEventListener('afterprint', function () {
  isPrintPreview = false;
});

export var isRtl = document.querySelector('html').getAttribute('dir') == 'rtl';
export var dir_key_start = 'ArrowLeft';
export var dir_key_end = 'ArrowRight';
export var dir_scroll = 1;
if (isRtl) {
  dir_key_start = 'ArrowRight';
  dir_key_end = 'ArrowLeft';
  dir_scroll = -1;
}

export var touchsupport = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
export var reducedmotion = window.matchMedia('(prefers-reduced-motion: reduce)');
export var hovernone = window.matchMedia('(hover: none)');

export var formelements = 'button, datalist, fieldset, input, label, legend, meter, optgroup, option, output, progress, select, textarea';

// how far a cursor key scrolls one of our scroll containers; the browsers
// default for this is neither exposed to us nor the same in all of them
export var LINE_SCROLL = 40;
// the keys a browser scrolls with
export var SCROLL_KEYS = [' ', 'PageUp', 'PageDown', 'End', 'Home', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'];

export var elc = document.querySelector('#R-main');

// the latest hold is the one that keeps its element in place
var holds = 0;

// keeps `element` where it is in the viewport by scrolling the content against
// whatever moves it. `isMoving` is asked once the caller is done with its changes
// and from then on with every step of what it has set off, until it denies; the
// element is put back each time, so once more after the last step
export function holdInPlace(element, isMoving) {
  var ypos = element.getBoundingClientRect().top;
  var hold = ++holds;
  var step = function () {
    if (hold != holds) {
      return;
    }
    var yposDiff = element.getBoundingClientRect().top - ypos;
    if (yposDiff && elc) {
      elc.scrollTop += yposDiff;
    }
    isMoving() && requestAnimationFrame(step);
  };
  return step;
}

// YAML of graphs and specs is read by the rules of YAML 1.2, plus the merge keys
// of YAML 1.1 that authors use to share parts of a document; text of nothing but
// comments holds no document, which reads as an empty one
export function loadYaml(text) {
  var docs = jsyaml.loadAll(text, { schema: jsyaml.CORE_SCHEMA.withTags(jsyaml.mergeTag) });
  if (docs.length > 1) {
    throw new jsyaml.YAMLException('expected a single document in the stream, but found more');
  }
  return docs[0] ?? {};
}

// with a full storage, the page has to work without the value; the old one would
// be wrong by now, so it goes
export function storeInSession(key, value) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch (e) {
    window.sessionStorage.removeItem(key);
  }
}

// the parts tell each other of what they may want to react to on a bus of their
// own, out of reach of anyone else on the page; `detail` goes with the event
export var bus = new EventTarget();
export var COLORS_CHANGED = 'colors-changed'; // the page shows other colors
export var CONTENT_SHOWN = 'content-shown'; // content that was hidden is shown, as by a tab
export var CONTENT_CHANGING = 'content-changing'; // content is about to be rewritten
export var CONTENT_CHANGED = 'content-changed'; // content was rewritten, as a graph that was drawn
export var SEARCH_MARKED = 'search-marked'; // the search marked the page; `regex` tells what
export var NO_SCROLL_POSITION = 'no-scroll-position'; // the page has no place to return to

export function notify(name, detail) {
  bus.dispatchEvent(new CustomEvent(name, { detail: detail }));
}

// the colors of the page changed, by another variant or by the color scheme of
// the system an `auto` variant follows
var lastVariant;
document.addEventListener('themeVariantLoaded', function (event) {
  if (lastVariant == event.detail.variant) {
    return;
  }
  lastVariant = event.detail.variant;
  notify(COLORS_CHANGED);
});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
  notify(COLORS_CHANGED);
});

export function ready(fn) {
  if (document.readyState == 'complete') {
    fn();
  } else {
    document.addEventListener('DOMContentLoaded', fn);
  }
}

export function getColorValue(c) {
  return normalizeColor(getComputedStyle(document.documentElement).getPropertyValue('--INTERNAL-' + c));
}

function normalizeColor(c) {
  if (!c || !c.trim) {
    return c;
  }
  c = c.trim();
  c = c.replace(/\s*\(\s*/g, '( ');
  c = c.replace(/\s*\)\s*/g, ' )');
  c = c.replace(/\s*,\s*/g, ', ');
  c = c.replace(/0*\./g, '.');
  c = c.replace(/ +/g, ' ');
  return c;
}
