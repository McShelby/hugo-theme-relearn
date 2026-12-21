// drawing Mermaid graphs, and enlarging them

import { COLORS_CHANGED, CONTENT_CHANGED, CONTENT_CHANGING, CONTENT_SHOWN, LINE_SCROLL, T, bus, getColorValue, isPrint, isRtl, loadYaml, notify } from './core.js';
import { showToast } from './toast.js';
import { setLightboxInert } from './overlay.js';

function mermaidLightbox(box, show) {
  // the graph itself is enlarged instead of a copy of it, so it stays the
  // one graph the reader pans and zooms; returns the button that toggles it
  box.classList.toggle('lightbox', show);
  if (show) {
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
  } else {
    box.removeAttribute('role');
    box.removeAttribute('aria-modal');
  }
  setLightboxInert('graph', show ? box : null);
  var button = box.querySelector('.svg-lightbox-button button');
  if (button) {
    var label = show ? T.Close_graph : T.Enlarge_graph;
    button.setAttribute('title', label);
    button.setAttribute('aria-label', label);
    button.querySelector('i').className = 'fa-fw fas ' + (show ? 'fa-compress' : 'fa-expand');
  }
  return button;
}

// whether the enlarged graph was opened from this page, which leaves a history
// entry to return to; a page loaded with the graph already enlarged has none
var mermaidLightboxOpenedHere = false;

function openMermaidLightbox(box) {
  mermaidLightbox(box, true);
  if (box.id) {
    // the enlarged graph has its own URL, so it can be linked to and is left by going back
    mermaidLightboxOpenedHere = true;
    window.history.pushState(window.history.state, '', '#' + box.id);
  }
}

function closeMermaidLightbox() {
  var shown = document.querySelector('.mermaid.lightbox');
  if (!shown) {
    return;
  }
  // return to the button it was opened from
  var button = mermaidLightbox(shown, false);
  button && button.focus();
  if (!shown.id || window.location.hash != '#' + shown.id) {
    return;
  }
  if (mermaidLightboxOpenedHere) {
    // leave the lightbox the way we came instead of adding another history entry
    window.history.back();
  } else {
    // going back would leave the page, so its entry is replaced instead
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
}

function syncMermaidLightbox() {
  // the graph named by the URL is the enlarged one; a graph that is not shown in
  // the page, like in a collapsed expander, would cover it with nothing to see
  var id = window.location.hash.slice(1);
  var target = !isPrint && id ? document.getElementById(id) : null;
  if (target && !target.matches('.mermaid-container > .mermaid.mermaid-render')) {
    target = null;
  }
  var shown = document.querySelector('.mermaid.lightbox');
  if (shown == target) {
    return;
  }
  var button = shown && mermaidLightbox(shown, false);
  if (target) {
    // a graph not drawn yet takes the focus once it has its button
    button = mermaidLightbox(target, true);
  }
  button && button.focus();
}

function mermaidLightboxKeyHandler(event) {
  // an enlarged graph lies above everything else, so no key reaches the page below it
  var shown = document.querySelector('.mermaid.lightbox');
  if (!shown) {
    return;
  }
  if (event.key == 'Escape') {
    event.stopPropagation();
    closeMermaidLightbox();
  } else if (event.key == 'Tab') {
    // the focus stays inside
    event.preventDefault();
    event.stopPropagation();
    var stops = Array.from(shown.querySelectorAll(':scope > svg[tabindex], .actionbar button')).filter(function (e) {
      return e.getClientRects().length;
    });
    var index = stops.indexOf(document.activeElement);
    if (index == -1) {
      index = event.shiftKey ? 0 : -1;
    }
    var next = stops[(index + (event.shiftKey ? -1 : 1) + stops.length) % stops.length];
    next && next.focus();
  } else if (!shown.contains(event.target)) {
    event.stopPropagation();
  }
}

function mermaidLightboxClickHandler(event) {
  // the backdrop is drawn by the box, so a click on it has the box as its target
  var shown = document.querySelector('.mermaid.lightbox');
  if (!shown || (event.target != shown && shown.contains(event.target))) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  closeMermaidLightbox();
}

function mermaidPostRender(id) {
  var svgs = d3.selectAll('body:not(.print) .mermaid-container > .mermaid > #' + id);
  svgs.each(function () {
    var parent = this.parentElement;
    var reset = '<span class="btn cstyle svg-reset-button action noborder notitle interactive"><button type="button" title="' + T.Reset_view + '" aria-label="' + T.Reset_view + '"><i class="fa-fw fas fa-undo-alt" aria-hidden="true"></i></button></span>';
    var enlarge = '<span class="btn cstyle svg-lightbox-button action noborder notitle interactive"><button type="button" title="' + T.Enlarge_graph + '" aria-label="' + T.Enlarge_graph + '"><i class="fa-fw fas fa-expand" aria-hidden="true"></i></button></span>';
    parent.insertAdjacentHTML('beforeend', '<div class="actionbar">' + reset + enlarge + '</div>');
    var enlargeButton = parent.querySelector('.svg-lightbox-button button');
    enlargeButton.addEventListener('click', function () {
      if (parent.classList.contains('lightbox')) {
        closeMermaidLightbox();
      } else {
        openMermaidLightbox(parent);
      }
    });
    if (parent.classList.contains('lightbox')) {
      // enlarged by its URL before it was drawn
      mermaidLightbox(parent, true);
      enlargeButton.focus();
    }
    // the keys the enlarged graph has no use for must not reach the page below it
    var keepKey = function (event) {
      if (parent.classList.contains('lightbox')) {
        event.stopPropagation();
      }
    };
    this.addEventListener('keydown', keepKey);
    parent.querySelector('.actionbar').addEventListener('keydown', keepKey);
  });

  // zoom for Mermaid
  // https://github.com/mermaid-js/mermaid/issues/1860#issuecomment-1345440607
  svgs = d3.selectAll('body:not(.print) .mermaid-container.zoomable > .mermaid > #' + id);
  svgs.each(function () {
    var parent = this.parentElement;
    var svg = d3.select(this);
    // the graph is panned across the whole box instead of vanishing at its own edges;
    // so it spans the box and is kept from growing by its natural height instead
    var viewBox = this.viewBox.baseVal;
    var naturalWidth = this.style.maxWidth || this.getAttribute('width') || '';
    if (viewBox && viewBox.width && parseFloat(naturalWidth) && !naturalWidth.endsWith('%')) {
      this.style.maxHeight = (parseFloat(naturalWidth) * viewBox.height) / viewBox.width + 'px';
      this.style.maxWidth = 'none';
      this.style.width = '100%';
      var container = parent.parentElement;
      var align = container.classList.contains('align-left') ? 'xMin' : container.classList.contains('align-right') ? 'xMax' : 'xMid';
      this.setAttribute('preserveAspectRatio', align + 'YMid meet');
    }
    svg.html('<g>' + svg.html() + '</g>');
    var inner = svg.select('*:scope > g');
    var wrapper = parent.querySelector('.svg-reset-button');
    var button = wrapper.querySelector('button');
    var zoom = d3.zoom().on('zoom', function (e) {
      inner.attr('transform', e.transform);
      if (e.transform.k == 1 && e.transform.x == 0 && e.transform.y == 0) {
        // the button is about to vanish, so the focus it holds goes back to the graph
        if (document.activeElement == button) {
          svg.node().focus();
        }
        wrapper.classList.remove('zoomed');
      } else {
        wrapper.classList.add('zoomed');
      }
    });
    button.addEventListener('click', function () {
      svg.transition().duration(350).call(zoom.transform, d3.zoomIdentity);
      showToast(T.View_reset);
    });
    svg.call(zoom);
    // the keyboard has neither a wheel nor can it drag, so the graph is a stop
    // for the tab key and takes the keys a browser scrolls and zooms with
    this.setAttribute('tabindex', '0');
    var panZoomKey = function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      // a step is as far on the screen no matter how far we are zoomed in
      var step = LINE_SCROLL / d3.zoomTransform(svg.node()).k;
      if (event.key == 'ArrowLeft') {
        svg.call(zoom.translateBy, step, 0);
      } else if (event.key == 'ArrowRight') {
        svg.call(zoom.translateBy, -step, 0);
      } else if (event.key == 'ArrowUp') {
        svg.call(zoom.translateBy, 0, step);
      } else if (event.key == 'ArrowDown') {
        svg.call(zoom.translateBy, 0, -step);
      } else if (event.key == '+' || event.key == '=') {
        svg.call(zoom.scaleBy, 1.25);
      } else if (event.key == '-') {
        svg.call(zoom.scaleBy, 0.8);
      } else {
        return;
      }
      // the key is used up; otherwise the page would scroll or be left for its neighbour
      event.preventDefault();
      event.stopPropagation();
    };
    this.addEventListener('keydown', panZoomKey);
    // the buttons belong to the graph, so its keys work from them as well
    parent.querySelector('.actionbar').addEventListener('keydown', panZoomKey);
  });
  // the graph is new content, where the terms searched for are not marked yet
  notify(CONTENT_CHANGED);
}

// drawing a graph is by far the most expensive thing we do - a page full of them
// freezes the browser for seconds if we draw them in one go - so we draw what the
// reader is about to see first and hand the thread back between two of them
var mermaidObserver = null;
var mermaidQueue = [];
var mermaidIsDrawing = false;
// hands the thread back between two graphs; unlike a timer, a message is not
// throttled while the tab is hidden
var mermaidChannel = null;
var mermaidIds = 0;

// draws a graph from the source kept beside it; what the graph shows stays until
// the new drawing is done, as Firefox and Safari print the page as it is when
// printing starts and would put a gap on paper instead
function drawMermaidGraph(element) {
  var code = element.parentElement.querySelector(':scope > .mermaid-code');
  var source = code.textContent;
  element.dataset.processed = 'true';
  var id = 'mermaid-' + Date.now() + '-' + ++mermaidIds;
  // some diagrams, like GANTT, take their width from the box they are drawn in;
  // left to Mermaid, that box is put into the body, where it gets no width
  var box = document.createElement('div');
  box.style.cssText = 'position: absolute; top: 0; inset-inline-start: 0; visibility: hidden; width: ' + element.offsetWidth + 'px;';
  document.body.appendChild(box);
  return Promise.resolve()
    .then(function () {
      if (mermaid.mermaidAPI) {
        // the site brings an older Mermaid of its own
        return mermaid.render(id, source, box);
      }
      // since Mermaid 13, the width is told instead of taken from the box; it would
      // squeeze any other diagram
      return mermaid.render(id, source, mermaid.detectType(source) == 'gantt' ? { availableWidth: element.offsetWidth } : {});
    })
    .then(function (result) {
      // the source was changed while we were drawing, e.g. as printing began or
      // ended; its own drawing takes care of it and must not be overwritten
      if (code.textContent != source) {
        return;
      }
      element.innerHTML = result.svg;
      mermaidPostRender(id);
      if (result.bindFunctions) {
        result.bindFunctions(element);
      }
    })
    .finally(function () {
      box.remove();
    });
}

// draws the next graph and calls `then` once it is done; false if there is
// nothing left to draw
function drawMermaidNext(then) {
  var element = mermaidQueue.shift();
  while (element && element.dataset.processed) {
    // somebody queued us twice, e.g. by printing while we came into view
    element = mermaidQueue.shift();
  }
  if (!element) {
    // the rest follows once what the reader sees is drawn; Firefox and Safari
    // print only what is drawn by the time printing starts
    element = document.querySelector('.mermaid.mermaid-render:not([data-processed])');
  }
  if (!element) {
    return false;
  }
  drawMermaidGraph(element)
    // a graph we can not draw must not stop the ones behind it
    .catch(function () {})
    .then(then);
  return true;
}

function drawMermaidQueue() {
  if (mermaidIsDrawing) {
    return;
  }
  mermaidIsDrawing = true;
  if (!mermaidChannel) {
    mermaidChannel = new MessageChannel();
  }
  var next = function () {
    mermaidIsDrawing = drawMermaidNext(function () {
      // hand the thread back, so the page stays usable while we work through the rest
      mermaidChannel.port2.postMessage(null);
    });
  };
  mermaidChannel.port1.onmessage = next;
  next();
}

function drawMermaidRest() {
  // everything not drawn yet, as we are about to be printed; the browser lays out
  // the printout right after us, so we draw it in one go instead of handing back
  // the thread in between
  mermaidObserver && mermaidObserver.disconnect();
  mermaidQueue.length = 0;
  (function next() {
    drawMermaidNext(next);
  })();
}

function drawMermaid() {
  if (document.readyState != 'complete') {
    // the graphs are the last thing the reader needs, so let the page load first
    window.addEventListener('load', drawMermaid, { once: true });
    return;
  }
  if (isPrint || !window.IntersectionObserver) {
    // a page made for the printer is drawn from top to bottom, not as it comes into
    // view; still one graph at a time, so the page stays usable while it is drawn
    drawMermaidQueue();
    return;
  }
  mermaidObserver && mermaidObserver.disconnect();
  mermaidObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }
        mermaidObserver.unobserve(entry.target);
        mermaidQueue.push(entry.target);
      });
      drawMermaidQueue();
    },
    // a viewport ahead of time, so scrolling and jumps to an anchor usually find
    // the graph drawn instead of having it grow into place under the reader
    { rootMargin: '100% 0px' }
  );
  document.querySelectorAll('.mermaid.mermaid-render:not([data-processed])').forEach(function (element) {
    mermaidObserver.observe(element);
  });
}

var mermaidInitialized = false;
// the configuration of the mermaid dependency, without a theme of its own; none if
// the page has no graphs
var mermaidConfig = null;

export function initMermaid(update, attrs) {
  if (!update) {
    // the element is only written by the mermaid dependency
    var config = document.querySelector('#R-mermaid-page-config');
    if (config) {
      useMermaid(JSON.parse(config.dataset.mermaidInitialize));
    }
  }
  if (!mermaidConfig) {
    return;
  }
  var doBeside = true;
  var isImageRtl = isRtl;

  // we are either in update or initialization mode;
  // during initialization, we want to edit the DOM;
  // during update we only want to execute if something changed
  var decodeHTML = function (html) {
    var txt = document.createElement('textarea');
    txt.innerHTML = html;
    return txt.value;
  };
  var encodeHTML = function (text) {
    var html = document.createElement('textarea');
    html.textContent = text;
    return html.innerHTML;
  };

  var parseGraph = function (graph) {
    // See https://github.com/mermaid-js/mermaid/blob/9a080bb975b03b2b1d4ef6b7927d09e6b6b62760/packages/mermaid/src/diagram-api/frontmatter.ts#L10
    // for reference on the regex originally taken from jekyll
    var YAML = 1;
    var INIT = 2;
    var GRAPH = 3;
    var d = /^(?:\s*[\n\r])*(?:-{3}(\s*[\n\r](?:.*?)[\n\r])-{3}(?:\s*[\n\r]+)+)?(?:\s*(?:%%\s*\{\s*\w+\s*:([^%]*?)%%\s*[\n\r]?))?(.*)$/s;
    var m = d.exec(graph);
    var yaml = {};
    var dir = {};
    var content = graph;
    if (m && m.length == 4) {
      yaml = m[YAML] ? loadYaml(m[YAML]) : yaml;
      dir = m[INIT] ? JSON.parse('{ "init": ' + m[INIT]).init : dir;
      content = m[GRAPH] ? m[GRAPH] : content;
    }
    var ret = { yaml: yaml, dir: dir, content: content.trim() };
    return ret;
  };

  var serializeGraph = function (graph) {
    var yamlPart = '';
    if (Object.keys(graph.yaml).length) {
      yamlPart = '---\n' + jsyaml.dump(graph.yaml) + '---\n';
    }
    var dirPart = '';
    if (Object.keys(graph.dir).length) {
      dirPart = '%%{init: ' + JSON.stringify(graph.dir) + '}%%\n';
    }
    return yamlPart + dirPart + graph.content;
  };

  // asked for all graphs before the first of them is changed, as the browser would have
  // to lay out the whole page anew for each answer otherwise
  var visibleGraphs = function (elements) {
    return new Set(Array.from(elements).filter((element) => element.offsetParent !== null));
  };

  var init_func = function (attrs) {
    var is_initialized = false;
    var theme = attrs.theme;
    var elements = document.querySelectorAll('.mermaid:not(svg)');
    var visible = visibleGraphs(elements);
    elements.forEach(function (element) {
      var parse = parseGraph(decodeHTML(element.innerHTML));

      if (parse.yaml.theme) {
        parse.yaml.relearn_user_theme = true;
      }
      if (parse.dir.theme) {
        parse.dir.relearn_user_theme = true;
      }
      if (!parse.yaml.relearn_user_theme && !parse.dir.relearn_user_theme) {
        parse.yaml.theme = theme;
      }
      is_initialized = true;

      var graph = encodeHTML(serializeGraph(parse));
      var new_element = document.createElement('div');
      var hasActionbarWrapper = element.classList.contains('actionbar-wrapper');
      Array.from(element.attributes).forEach(function (attr) {
        new_element.setAttribute(attr.name, attr.value);
        element.removeAttribute(attr.name);
      });
      new_element.classList.add('mermaid-container');
      new_element.classList.remove('mermaid');
      new_element.classList.remove('actionbar-wrapper');
      if (new_element.dataset.lightboxId) {
        // the box is what is enlarged, so the URL of the enlarged graph names it
        element.id = new_element.dataset.lightboxId;
        delete new_element.dataset.lightboxId;
      }
      element.classList.add('mermaid');
      if (hasActionbarWrapper) {
        element.classList.add('actionbar-wrapper');
      }

      element.innerHTML = graph;
      if (visible.has(element)) {
        element.classList.add('mermaid-render');
      }
      new_element.innerHTML = '<div class="mermaid-code">' + graph + '</div>' + element.outerHTML;
      element.parentNode.replaceChild(new_element, element);
    });
    return is_initialized;
  };

  var update_func = function (attrs) {
    var is_initialized = false;
    var theme = attrs.theme;
    var visible = visibleGraphs(document.querySelectorAll('.mermaid-container .mermaid:not(svg)'));
    document.querySelectorAll('.mermaid-container').forEach(function (e) {
      var element = e.querySelector('.mermaid');
      var code = e.querySelector('.mermaid-code');
      var parse = parseGraph(decodeHTML(code.innerHTML));

      if (element.classList.contains('mermaid-render')) {
        if (parse.yaml.relearn_user_theme || parse.dir.relearn_user_theme) {
          return;
        }
        if (parse.yaml.theme == theme || parse.dir.theme == theme) {
          return;
        }
      }
      if (visible.has(element)) {
        element.classList.add('mermaid-render');
      } else {
        element.classList.remove('mermaid-render');
        return;
      }
      is_initialized = true;

      parse.yaml.theme = theme;
      var graph = encodeHTML(serializeGraph(parse));
      // the graph keeps showing what it shows until it is drawn anew
      element.removeAttribute('data-processed');
      code.innerHTML = graph;
    });
    return is_initialized;
  };

  if (update && !mermaidInitialized) {
    return;
  }
  if (typeof mermaid == 'undefined' || typeof mermaid.render == 'undefined') {
    return;
  }

  if (!mermaidInitialized) {
    mermaidInitialized = true;
    // a graph in content that was hidden is left undrawn, so it is drawn once shown
    bus.addEventListener(CONTENT_SHOWN, function () {
      initMermaid(true);
    });
    bus.addEventListener(COLORS_CHANGED, function () {
      initMermaid(true);
    });
    // capturing, to be asked before anyone else
    document.addEventListener('keydown', mermaidLightboxKeyHandler, true);
    document.addEventListener('click', mermaidLightboxClickHandler, true);
    window.addEventListener('hashchange', function () {
      syncMermaidLightbox();
      mermaidLightboxOpenedHere = !!document.querySelector('.mermaid.lightbox');
    });
    window.addEventListener('beforeprint', function () {
      // the print version already shows its graphs as they are printed
      if (!isPrint) {
        // the print variant only applies once the browser lays out the printout
        initMermaid(true, {
          theme: getColorValue('PRINT-MERMAID-theme'),
        });
      }
      // the print dialog will not wait for us, but a graph that never came into
      // view must at least be on its way instead of being left out entirely
      drawMermaidRest();
    });
    window.addEventListener('afterprint', function () {
      if (isPrint) {
        return;
      }
      // Firefox is still in print media during this event, so the colors of the
      // screen are only there one task later
      setTimeout(function () {
        initMermaid(true);
      }, 0);
    });
  }

  attrs = attrs || {
    theme: getColorValue('MERMAID-theme'),
  };

  if (update) {
    // an enlarged graph is taken out of the page, where it can neither be
    // printed nor tell whether it is visible
    closeMermaidLightbox();
    // the graphs are read from their source, which must not hold the marks of a search
    notify(CONTENT_CHANGING);
  }
  var is_initialized = update ? update_func(attrs) : init_func(attrs);
  if (!update) {
    // the page may have been loaded with the URL of an enlarged graph
    syncMermaidLightbox();
  }
  if (is_initialized) {
    mermaid.initialize(Object.assign({ securityLevel: 'antiscript', startOnLoad: false }, mermaidConfig, { theme: attrs.theme }));
    drawMermaid();
  }
  if (update) {
    // a page without graphs to draw has nothing that tells of the changed
    // content once it is drawn, so we do it here
    notify(CONTENT_CHANGED);
  }
}

// an icon in the text of a graph, like `fa:fa-book`
var MERMAID_ICON = /(fa[bdklrs]?):fa-([\w-]+)/;

// the icon as Font Awesome draws it by its font, for an em of the given size; nothing
// if its stylesheet doesn't know the icon
function mermaidIcon(style, name, size, attrs) {
  var element = document.createElement('i');
  element.className = style + ' fa-' + name;
  document.body.appendChild(element);
  // the character, which may be followed by a slash and its alternative text
  var glyph = /^"([^"]+)"/.exec(getComputedStyle(element, '::before').content);
  var font = getComputedStyle(element);
  var family = font.fontFamily;
  var weight = font.fontWeight;
  element.remove();
  return glyph && { tag: 'text', attrs: Object.assign({ 'font-family': family, 'font-weight': weight, 'font-size': size, 'text-anchor': 'middle' }, attrs), children: [glyph[1]] };
}

// Mermaid leaves icons and click callbacks to its plugins; this one covers what the theme
// needs of them without shipping theirs
var mermaidPlugin = {
  kind: 'extension',
  id: 'relearn',
  claims: ['icons', 'callbacks'],
  // the icons in the text of a graph; one we don't know stays as it is written
  inline: [
    {
      pattern: MERMAID_ICON,
      box: function (source, request) {
        var match = MERMAID_ICON.exec(source);
        var size = request.font.size;
        // as wide as Font Awesome makes its icons
        var width = 1.25 * size;
        var baseline = 0.875 * size;
        var node = mermaidIcon(match[1], match[2], size, { x: width / 2, y: baseline });
        return node ? { width: width, height: size, baseline: baseline, node: node } : undefined;
      },
    },
  ],
  // the icons that are a shape of their own, like in a mindmap, drawn into a square
  glyphs: {
    glyph: function (name, request) {
      var match = /^(fa[bdklrs]?):(?:fa-)?([\w-]+)$/.exec(name);
      var size = request.size;
      return match ? mermaidIcon(match[1], match[2], 0.8 * size, { x: size / 2, y: 0.8 * size, fill: request.paint || 'currentColor' }) : null;
    },
  },
  postParse: function (ast, context) {
    var callbacks = [];
    var collect = function (node) {
      if (node.callback) {
        callbacks.push(node.callback);
      }
      (node.children || []).forEach(collect);
    };
    if (context.securityLevel == 'loose') {
      collect(ast);
    }
    context.state.callbacks = callbacks;
    return ast;
  },
  // called by the `bindFunctions` of a drawn graph
  afterMount: function (element, result, state) {
    (state.callbacks || []).forEach(function (callback) {
      callback.targets.forEach(function (id) {
        // the arguments are separated by commas, those holding one are quoted
        var args = callback.args === undefined ? [id] : (callback.args.match(/"[^"]*"|[^,\s][^,]*/g) || []).map((arg) => arg.trim().replace(/^"(.*)"$/, '$1'));
        element.querySelectorAll('.node[data-id="' + CSS.escape(id) + '"]').forEach(function (node) {
          node.addEventListener('click', function () {
            // the name may lead through objects, like `variants.changeColor`
            var path = callback.name.split('.');
            var name = path.pop();
            var owner = path.reduce((object, key) => object?.[key], window);
            if (typeof owner?.[name] == 'function') {
              owner[name](...args);
            }
          });
        });
      });
    });
  },
};

function useMermaid(config) {
  delete config.theme;
  mermaidConfig = config;
  if (typeof mermaid != 'undefined' && typeof mermaid.render != 'undefined') {
    // a Mermaid older than 13 has no plugins and does all of this itself
    mermaid.registerPlugins && mermaid.registerPlugins([mermaidPlugin]);
    mermaid.initialize(Object.assign({ securityLevel: 'antiscript', startOnLoad: false }, config));
  }
}
