// the variant the page shows, and how the reader changes it
import { absBaseUri, forceDefaultThemeVariant, themeVariants, themevariants } from './config.js';
import { finishTransitions } from './transitions.js';

// a page the browser keeps in its back/forward cache comes back showing the colors it
// was left with, before we are asked to bring it in line with the storage. a browser
// that gets a message on this channel for one of its cached pages drops that page, so
// going back loads it anew with what the storage holds by then; nobody listens to the
// channel, the message itself does the job
var variantChannel;

var cookieStorage;

// session cookies behind the interface of a `Storage`. only cookies of our own are
// seen, so `clear` leaves those of the site alone. they are filed below the root of
// the site and are not `Secure`, as that would refuse them outside of https
function createCookieStorage() {
  var prefix = 'relearn-';
  var path = new URL(absBaseUri + '/').pathname;
  var own = prefix + encodeURIComponent(absBaseUri);
  var name = function (key) {
    return prefix + encodeURIComponent(key);
  };
  var entries = function () {
    return document.cookie
      .split('; ')
      .filter(function (cookie) {
        return cookie.startsWith(own);
      })
      .map(function (cookie) {
        var index = cookie.indexOf('=');
        return [decodeURIComponent(cookie.slice(prefix.length, index)), decodeURIComponent(cookie.slice(index + 1))];
      });
  };
  return {
    get length() {
      return entries().length;
    },
    key: function (index) {
      var entry = entries()[index];
      return entry ? entry[0] : null;
    },
    getItem: function (key) {
      var entry = entries().find(function (entry) {
        return entry[0] === String(key);
      });
      return entry ? entry[1] : null;
    },
    setItem: function (key, value) {
      document.cookie = name(key) + '=' + encodeURIComponent(value) + '; path=' + path + '; SameSite=Lax';
    },
    removeItem: function (key) {
      document.cookie = name(key) + '=; path=' + path + '; SameSite=Lax; max-age=0';
    },
    clear: function () {
      entries().forEach(function (entry) {
        this.removeItem(entry[0]);
      }, this);
    },
  };
}

var variantStorage;

// with `forceDefaultThemeVariant` a selection is kept in the session storage; a
// selection of an earlier visit stays untouched in the local storage, in case the
// option is turned off again. the option does not apply to the file system: a browser
// may treat each file as an origin of its own, so its local storage doesn't reach the
// next page; there we prefer cookies if they can be read back, as not every browser
// keeps them for files. those that do drop them with a restart, whatever their lifetime
function createVariantStorage() {
  if (window.location.protocol != 'file:') {
    return forceDefaultThemeVariant ? window.sessionStorage : window.localStorage;
  }
  var cookies = cookieStorage;
  var probe = absBaseUri + '/probe';
  cookies.setItem(probe, '1');
  var isSupported = cookies.getItem(probe) === '1';
  cookies.removeItem(probe);
  return isSupported ? cookies : window.localStorage;
}

function storeVariant(variant) {
  variantStorage.setItem(absBaseUri + '/variant', variant);
  variantChannel.postMessage(variant);
}

// a variant of a script is what the reader selects and what we store, but the page
// shows the variant its script chooses, asked anew on every page load. the script
// gets the configuration of all variants and of the variant asked for, which it must
// not change, and returns the identifier of a configured variant; is that one of a
// script again, its script is asked in turn. if a script fails, chooses something
// else or a variant already asked for, the page shows the first variant without a
// script the reader could have selected
function scriptVariant(variant) {
  return themeVariants.find(function (config) {
    return config.identifier == variant && config.script;
  });
}

function resolveVariant(variant) {
  var identifiers = themeVariants.map(function (config) {
    return config.identifier;
  });
  var asked = new Set();
  var config;
  while ((config = scriptVariant(variant))) {
    var script = config.script;
    asked.add(variant);
    try {
      var target = window.relearn.variantScripts[script](themeVariants, config);
      if (!identifiers.includes(target)) {
        console.warn('variant script "' + script + '" chose "' + target + '" for variant "' + variant + '", which is none of the configured variants');
        break;
      }
      if (asked.has(target)) {
        console.warn('variant script "' + script + '" chose "' + target + '" for variant "' + variant + '", which was already asked for');
        break;
      }
      variant = target;
    } catch (error) {
      console.warn('variant script "' + script + '" failed for variant "' + variant + '"', error);
      break;
    }
  }
  if (!config) {
    return variant;
  }
  var targets = themeVariants
    .filter(function (target) {
      return !target.script;
    })
    .map(function (target) {
      return target.identifier;
    });
  return (
    themevariants.find(function (identifier) {
      return targets.includes(identifier);
    }) ?? targets[0]
  );
}

// the cached pages are dropped even if the variant stays the same, as the stylesheet
// of a custom variant may have changed with it
function changeVariant(selection) {
  var oldVariant = document.documentElement.dataset.rThemeVariant;
  storeVariant(selection);
  var variant = resolveVariant(selection);
  document.documentElement.dataset.rThemeVariant = variant;
  if (oldVariant != variant) {
    document.dispatchEvent(new CustomEvent('themeVariantLoaded', { detail: { variant, oldVariant } }));
    markVariant();
  }
}

// a custom variant is not built by Hugo but made in the browser, which keeps it in its
// storage by its identifier: a `name` like any other variant has and a `stylesheet`
// that applies as it is. we replay what we find there and leave the rest to its author
function customVariants() {
  return JSON.parse(window.localStorage.getItem(absBaseUri + '/customvariants') || '{}');
}

// the stylesheets of the custom variants are replaced as a whole by what the storage holds
// now; we remember the ones we made, as others adopt stylesheets of their own.
// a stylesheet made in script is none a content security policy has a say in, other than a `<style>` element
var customVariantSheets = [];
function applyCustomVariants() {
  var sheets = Object.values(customVariants()).map(function (customVariant) {
    var sheet = new CSSStyleSheet();
    sheet.replaceSync(customVariant.stylesheet);
    return sheet;
  });
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => !customVariantSheets.includes(sheet)).concat(sheets);
  customVariantSheets = sheets;
}

export function markVariant() {
  var variant = variantStorage.getItem(absBaseUri + '/variant');
  var stored = customVariants();
  document.querySelectorAll('.R-variantswitcher select').forEach((select) => {
    // an entry that is neither of the markup nor in the storage is a custom variant that is gone
    Array.from(select.options).forEach((option) => {
      if (!themevariants.includes(option.value) && !Object.hasOwn(stored, option.value)) {
        option.remove();
      }
    });
    // a custom variant follows the ones of the markup, so it has to wait until the parser is done with those;
    // the custom variants are grouped of their own, a group that goes with the last of them
    var group = select.querySelector('optgroup.R-custom-variants');
    if (select.nextSibling || document.readyState != 'loading') {
      Object.keys(stored).forEach((identifier) => {
        if (!Array.from(select.options).some((option) => option.value == identifier)) {
          if (!group) {
            group = document.createElement('optgroup');
            group.className = 'R-custom-variants';
            group.label = 'Custom';
            select.appendChild(group);
          }
          group.appendChild(new Option(stored[identifier].name, identifier));
        }
      });
    }
    if (group && !group.children.length) {
      group.remove();
    }
    select.value = variant;
  });
}

// a `variant` query parameter selects a variant like the reader does with the variant
// switcher: it goes into the storage, where everything else reads it from. it is a
// one-time request, so it leaves the URL afterwards; if it stayed, a reload would undo
// what the reader has selected since. a variant we don't know leaves the selection alone
function adoptVariantParam() {
  var url = new URL(window.location.href);
  var variant = url.searchParams.get('variant');
  if (variant === null) {
    return;
  }
  if (themevariants.includes(variant) || Object.hasOwn(customVariants(), variant)) {
    storeVariant(variant);
  }
  url.searchParams.delete('variant');
  window.history.replaceState(window.history.state, '', url);
}

function initVariant() {
  var variant = variantStorage.getItem(absBaseUri + '/variant') ?? '';
  if (!themevariants.includes(variant) && !Object.hasOwn(customVariants(), variant)) {
    // nobody selected this, so the cached pages have no reason to be dropped
    variant = themevariants[0];
    variantStorage.setItem(absBaseUri + '/variant', variant);
  }
  document.documentElement.dataset.rThemeVariant = resolveVariant(variant);
}

// a change of the variant recolors the whole page at once, so we let the browser fade
// from what it shows to what `update` makes of it; where it can not, or the reader
// asked for less motion, the change is there at once
function fadeVariant(update) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }
  document.startViewTransition(function () {
    update();
    return backgroundImagesLoaded(1000);
  });
}

// the new variant may draw background images the page did not show before, like the
// scene of an effect; fading to them while they still load would let them pop up in
// the middle of the fade, so the fade waits for them, but not longer than `timeout`
// milliseconds. until then the page keeps showing the old variant
function backgroundImagesLoaded(timeout) {
  var urls = new Set();
  document.querySelectorAll('*').forEach(function (element) {
    [null, '::before', '::after'].forEach(function (pseudo) {
      var image = getComputedStyle(element, pseudo).backgroundImage;
      if (image == 'none') {
        return;
      }
      for (var match of image.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)) {
        urls.add(match[2]);
      }
    });
  });
  var loads = Array.from(urls).map(function (url) {
    var image = new Image();
    image.src = url;
    return image.decode();
  });
  return Promise.race([
    Promise.allSettled(loads),
    new Promise(function (resolve) {
      setTimeout(resolve, timeout);
    }),
  ]);
}

export function init() {
  variantChannel = new BroadcastChannel(absBaseUri + '/variant');
  cookieStorage = createCookieStorage();
  variantStorage = createVariantStorage();

  applyCustomVariants();
  adoptVariantParam();
  initVariant();

  // a page the browser kept alive in its back/forward cache comes back as it was left,
  // without running us again. not every browser drops it on the message of our variant
  // channel; where it is restored nonetheless, what was selected or changed on another
  // page since then is in the storage, and we bring the page in line with it. the reader
  // did not change anything here, so the page has to come back as if freshly loaded: no
  // fade and none of the transitions the new colors start
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) {
      return;
    }
    var oldVariant = document.documentElement.dataset.rThemeVariant;
    applyCustomVariants();
    initVariant();
    markVariant();
    var variant = document.documentElement.dataset.rThemeVariant;
    if (oldVariant != variant) {
      document.dispatchEvent(new CustomEvent('themeVariantLoaded', { detail: { variant, oldVariant } }));
    }
    finishTransitions();
  });

  // read by theme-defer and the variant generator of the docs
  window.relearn.variantStorage = variantStorage;
  window.relearn.scriptVariant = scriptVariant;
  window.relearn.customVariants = customVariants;
  window.relearn.applyCustomVariants = applyCustomVariants;
  window.relearn.markVariant = markVariant;
  window.relearn.changeVariant = changeVariant;
  window.relearn.fadeVariant = fadeVariant;
}
