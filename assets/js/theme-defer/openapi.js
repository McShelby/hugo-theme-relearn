// rendering OpenAPI specs

import { COLORS_CHANGED, SEARCH_MARKED, bus, getColorValue, isPrint, isPrintPreview, isRtl } from './core.js';

// the Swagger UI instance of each spec on the page, by the element it is rendered into
var openapiStates = new WeakMap();

var openapiInitialized = false;

export function initOpenapi(update, attrs) {
  // the element is only written by the openapi dependency, so without it the page has
  // nothing to render
  var config = document.querySelector('#R-openapi-page-config');
  if (!config) {
    return;
  }
  if (update && !openapiInitialized) {
    return;
  }

  if (!openapiInitialized) {
    openapiInitialized = true;
    bus.addEventListener(COLORS_CHANGED, function () {
      initOpenapi(true);
    });
    bus.addEventListener(SEARCH_MARKED, function (event) {
      openapiSearchRegex = event.detail.regex;
      markOpenapi();
    });
    window.addEventListener('beforeprint', function () {
      // the print version already shows its specs as they are printed; building
      // them anew empties them, and Firefox and Safari print them empty
      if (!isPrint) {
        initOpenapi(true);
      }
    });
    window.addEventListener('afterprint', function () {
      if (isPrint) {
        return;
      }
      // Firefox is still in print media during this event, so the colors of the
      // screen are only there one task later
      setTimeout(function () {
        initOpenapi(true);
      }, 0);
    });
  }

  attrs = attrs || {};

  function loadStylesheet(root, url, integrity) {
    return new Promise(function (resolve) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      // a stylesheet from a custom URL is none of ours, so there is no hash to check against
      if (integrity) {
        link.integrity = integrity;
      }
      // a stylesheet that can not be loaded must not keep the spec from being shown
      link.addEventListener('load', function () {
        resolve(link);
      });
      link.addEventListener('error', function () {
        resolve(link);
      });
      root.appendChild(link);
    });
  }
  function renderOpenAPI(oc) {
    var print = isPrint || isPrintPreview;
    var swagger_theme = getColorValue(print ? 'PRINT-OPENAPI-theme' : 'OPENAPI-theme');
    var swagger_code_theme = getColorValue(print ? 'PRINT-OPENAPI-CODE-theme' : 'OPENAPI-CODE-theme');

    const openapiId = 'relearn-swagger-ui';
    const openapiErrorClass = 'sc-openapi-error';
    const openapiError = oc.previousElementSibling;
    if (openapiError && openapiError.classList.contains(openapiErrorClass)) {
      openapiError.remove();
    }
    // the spec is rendered into a shadow tree, so the styles of the page and the
    // ones of the library don't get into each other's way; the variables of the
    // theme are inherited by the tree and follow the variant of the page
    var root = oc.shadowRoot;
    if (!root) {
      root = oc.attachShadow({ mode: 'open' });
      root.addEventListener('click', function (event) {
        var expander = event.target.closest('.relearn-expander');
        if (!expander) {
          return;
        }
        event.preventDefault();
        expandOpenAPI(root, expander.dataset.expand == 'true');
      });
      new MutationObserver(scheduleMarkOpenapi).observe(root, { childList: true, subtree: true, characterData: true });
    }
    // the spec shown so far stays until the new one can be built, as Firefox and
    // Safari print the page as it is when printing starts and would put nothing on
    // paper instead
    var view = document.createElement('div');
    view.hidden = true;
    root.appendChild(view);
    // what the reader has opened is known by the instance we are about to replace
    // and is handed on to the new one; printing opens everything by itself and
    // keeps what was there before for the run after it
    var previous = openapiStates.get(oc) || {};
    var shown = previous.shown;
    if (previous.ui && !previous.print) {
      shown = previous.ui.getState().getIn(['layout', 'shown']);
    }
    var current = { ui: null, print: print, shown: shown };
    openapiStates.set(oc, current);
    // the shortcode may ask for another language than the one of the page
    oc.dir = (oc.dataset.openapiDir ? oc.dataset.openapiDir == 'rtl' : isRtl) ? 'rtl' : 'ltr';
    oc.classList.toggle('dark-mode', swagger_theme == 'dark');
    Promise.all([loadStylesheet(view, config.dataset.openapiCssUrl, config.dataset.openapiCssIntegrity), loadStylesheet(view, config.dataset.swaggerCssUrl, config.dataset.swaggerCssIntegrity)])
      .then(function () {
        if (openapiStates.get(oc) !== current) {
          // a later run has taken over the tree while the stylesheets were loading
          view.remove();
          return;
        }
        Array.from(root.children).forEach(function (child) {
          if (child !== view) {
            child.remove();
          }
        });
        view.hidden = false;
        // the texts of the expanders are translated by the shortcode and set as
        // text, so they need no escaping
        [false, true].forEach(function (expand) {
          var expander = document.createElement('a');
          expander.classList.add('relearn-expander');
          expander.href = '';
          expander.dataset.expand = expand;
          expander.textContent = expand ? oc.dataset.openapiExpandAll || 'Expand all' : oc.dataset.openapiCollapseAll || 'Collapse all';
          view.appendChild(expander);
        });
        var mount = document.createElement('div');
        mount.id = openapiId;
        view.appendChild(mount);
        var options = {
          defaultModelsExpandDepth: 2,
          defaultModelExpandDepth: 2,
          docExpansion: isPrint || isPrintPreview ? 'full' : 'list',
          domNode: mount,
          filter: !(isPrint || isPrintPreview),
          layout: 'BaseLayout',
          onComplete: function () {
            if (isPrint || isPrintPreview) {
              root.querySelectorAll('.model-container > .model-box > button[aria-expanded=false]').forEach(function (btn) {
                btn.click();
              });
            }
          },
          plugins: [SwaggerUIBundle.plugins.DownloadUrl],
          presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
          syntaxHighlight: {
            activated: true,
            theme: swagger_code_theme,
          },
          validatorUrl: 'none',
        };
        if (!oc.dataset.openapiSpec) {
          Object.assign(options, { url: oc.dataset.openapiUrl });
        }
        current.ui = SwaggerUIBundle(options);
        if (oc.dataset.openapiSpec) {
          // the library reads a spec given as text, JSON or YAML, by the same rules
          // as one it loads from a URL; it is handed over the way the library does
          // with a spec given as an object
          current.ui.specActions.updateUrl('');
          current.ui.specActions.updateLoadingStatus('success');
          current.ui.specActions.updateSpec(oc.dataset.openapiSpec);
        }
        if (!print && shown) {
          shown.forEach(function (isShown, thing) {
            current.ui.layoutActions.show(thing && thing.toJS ? thing.toJS() : thing, isShown);
          });
        }
      })
      .catch(function (error) {
        const ed = document.createElement('div');
        ed.classList.add('sc-alert', 'sc-alert-error', openapiErrorClass);
        ed.textContent = error;
        root.replaceChildren();
        oc.insertAdjacentElement('beforebegin', ed);
      });
  }
  function expandOpenAPI(doc, expand) {
    // only what is not yet in the wanted state gets clicked
    var current = expand ? 'false' : 'true';
    var clickAll = function (selector) {
      doc.querySelectorAll(selector).forEach(function (btn) {
        btn.click();
      });
    };
    clickAll('.expand-operation[aria-expanded=' + current + ']');
    clickAll('.models-control[aria-expanded=' + current + ']');
    clickAll('.opblock-summary-control[aria-expanded=' + current + ']');
    if (expand) {
      clickAll('.model-container > .model-box > button[aria-expanded=false]');
    } else {
      clickAll('.model-container > .model-box > .model-box > .model > span > button[aria-expanded=true]');
    }
  }
  // the shortcode writes a spec as the text of a hidden `pre`, which gives way to
  // the element the spec is rendered into
  document.querySelectorAll('pre.sc-openapi-spec').forEach(function (pre) {
    var oc = document.createElement('div');
    oc.classList.add('sc-openapi-container');
    for (var key in pre.dataset) {
      oc.dataset[key] = pre.dataset[key];
    }
    oc.dataset.openapiSpec = pre.textContent;
    pre.replaceWith(oc);
  });
  let divo = document.querySelectorAll('.sc-openapi-container');
  for (let i = 0; i < divo.length; i++) {
    renderOpenAPI(divo[i]);
  }
}

// what the search marks, as it last told us
var openapiSearchRegex = null;

// the nodes inside the shadow tree of a spec belong to the library rendering
// them, which stumbles over an element of ours wrapped around its text; so the
// terms in there are painted by ranges, which leave the tree as it is
function markOpenapi() {
  if (!window.Highlight || !CSS.highlights) {
    return;
  }
  var re = openapiSearchRegex;
  var ranges = [];
  if (re) {
    document.querySelectorAll('.sc-openapi-container').forEach(function (oc) {
      if (!oc.shadowRoot) {
        return;
      }
      var walker = document.createTreeWalker(oc.shadowRoot, NodeFilter.SHOW_TEXT);
      for (var node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement || /^(script|style)$/i.test(node.parentElement.tagName)) {
          continue;
        }
        re.lastIndex = 0;
        for (var match = re.exec(node.data); match; match = re.exec(node.data)) {
          var range = new Range();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          ranges.push(range);
        }
      }
    });
  }
  if (ranges.length) {
    CSS.highlights.set('relearn-search', new Highlight(...ranges));
  } else {
    CSS.highlights.delete('relearn-search');
  }
}

// the library renders a part of a spec once it is opened, so the terms have to
// be marked again whenever its tree changes
function scheduleMarkOpenapi() {
  if (scheduleMarkOpenapi.pending) {
    return;
  }
  scheduleMarkOpenapi.pending = true;
  requestAnimationFrame(function () {
    scheduleMarkOpenapi.pending = false;
    markOpenapi();
  });
}
