window.relearn = window.relearn || {};

// the generator makes and changes custom variants and keeps them in the storage of the
// browser, ready to use: by their identifier, with a name and a stylesheet that applies
// as it is. on loading a page, the theme replays what it finds there - the styles and
// the entries in the variant switcher - without knowing what it means; keeping the page
// we are on in line with a change is up to us

function ready(fn) {
  if (document.readyState == 'complete') {
    fn();
  } else {
    document.addEventListener('DOMContentLoaded', fn);
  }
}

var variants = {
  variants: window.relearn.themevariants,
  isstylesheetloaded: true,
  // also known to the theme's stylesheet, which gives such a variant the styles of its base
  customvariantprefix: 'my-custom-',

  getCustomVariant: function (customvariantbase) {
    return this.customvariantprefix + customvariantbase;
  },

  hasCustomVariant: function (customvariant) {
    return Object.hasOwn(window.relearn.customVariants(), customvariant);
  },

  getCustomVariantBase: function (customvariant) {
    // Derive source variant from custom variant name
    if (customvariant && customvariant.startsWith(this.customvariantprefix)) {
      return customvariant.substring(this.customvariantprefix.length);
    }
    return '';
  },

  setup: function () {
    this.variantvariables = [];
    var extractVariables = function (node) {
      if (node.variables) {
        var group = node.title || '';
        node.variables.forEach((v) => (v.group = group));
        this.variantvariables.push(...node.variables);
      }
      if (node.children) {
        node.children.forEach((child) => extractVariables.call(this, child));
      }
    }.bind(this);
    extractVariables(this.structure);

    // we are loaded in the head, so our listener comes before the one of theme-defer
    // and the graph definition is in place before Mermaid draws it
    ready(
      function () {
        if (document.querySelector('#R-vargenerator')) {
          this.generator('#R-vargenerator');
        }
      }.bind(this)
    );
    document.addEventListener(
      'click',
      function (event) {
        var button = event.target.closest('button[data-button-action^="variant-"]');
        var actions = {
          'variant-download': this.getStylesheet,
          'variant-reset': this.resetVariant,
          'variant-reset-all': this.resetAllVariants,
        };
        if (button && actions[button.dataset.buttonAction]) {
          actions[button.dataset.buttonAction].call(this);
          button.blur();
        }
      }.bind(this)
    );
  },

  // stores the custom variants and the variant to show from now on, and brings this page in line with them
  storeCustomVariants: function (customVariants, variant) {
    window.localStorage.setItem(window.relearn.absBaseUri + '/customvariants', JSON.stringify(customVariants));
    window.relearn.variantStorage.setItem(window.relearn.absBaseUri + '/variant', variant);

    // the theme replays the storage: the stylesheets and the entries in the variant switcher
    window.relearn.applyCustomVariants();
    window.relearn.markVariant();
    window.relearn.changeVariant(variant);
  },

  saveCustomVariant: function (customvariant, changes) {
    var customVariants = window.relearn.customVariants();
    customVariants[customvariant] = {
      name: customvariant.replace(/-/g, ' ').replace(/\w\S*/g, function (w) {
        return w.replace(/^\w/g, function (c) {
          return c.toUpperCase();
        });
      }),
      stylesheet: ":root:not([data-r-output-format='print'])[data-r-theme-variant='" + customvariant + "'] {" + '\n&' + this.generateRule(customvariant, changes) + '\n}',
    };
    this.storeCustomVariants(customVariants, customvariant);
  },

  normalizeColor: function (c) {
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
  },

  getColorValue: function (c) {
    return this.normalizeColor(getComputedStyle(document.documentElement).getPropertyValue('--INTERNAL-' + c));
  },

  // a variant has a block for each variant it imports and one of its own, the last one wins
  getColorProperty: function (c, styles) {
    var values = styles.map((style) => this.normalizeColor(style.getPropertyValue('--' + c)).replace('--INTERNAL-', '--'));
    return values.findLast((value) => value) ?? '';
  },

  findRootStyles: function (rules, selector) {
    for (let rule of rules ?? []) {
      if ((rule.conditionText && rule.conditionText != 'screen') || (rule.selectorText && !rule.selectorText.startsWith(':root:not'))) {
        return [];
      }
      // the first variant shares its rule with the fallback selector in front of it
      if (rule.selectorText === selector || rule.selectorText?.endsWith(', ' + selector)) {
        return Array.from(rule.cssRules)
          .filter((nestedRule) => nestedRule.selectorText === '&:root')
          .map((nestedRule) => nestedRule.style);
      }
      let styles = this.findRootStyles(rule.cssRules, selector);
      if (styles.length) {
        return styles;
      }
    }
    return [];
  },

  // a variant that is not made of colors, like one of auto mode, has none
  findBuiltStyles: function (variant) {
    var selector = ':root:not([data-r-output-format="print"]):is([data-r-theme-variant="' + variant + '"], [data-r-theme-variant="' + this.getCustomVariant(variant) + '"])';
    return this.findRootStyles(document.querySelector('#R-format-style').sheet.cssRules, selector);
  },

  // a custom variant has no element to be found by, its stylesheet is one of those made in script
  findCustomStyles: function (customvariant) {
    var selector = ':root:not([data-r-output-format="print"])[data-r-theme-variant="' + customvariant + '"]';
    for (let sheet of document.adoptedStyleSheets) {
      var styles = this.findRootStyles(sheet.cssRules, selector);
      if (styles.length) {
        return styles;
      }
    }
    return [];
  },

  // a custom variant gets the styles of its base and only holds what differs from them
  getChanges: function (customvariant) {
    var built_styles = this.findBuiltStyles(this.getCustomVariantBase(customvariant));
    var custom_styles = this.findCustomStyles(customvariant);
    var changes = {};
    this.variantvariables.forEach((e) => {
      var value = this.getColorProperty(e.name, custom_styles);
      if (value && value != this.getColorProperty(e.name, built_styles)) {
        changes[e.name] = value;
      }
    });
    return changes;
  },

  findColor: function (name) {
    var f = this.variantvariables.find(function (x) {
      return x.name == name;
    });
    return f;
  },

  generateRule: function (variant, changes) {
    var lines = this.variantvariables
      .filter((e) => Object.hasOwn(changes, e.name))
      .map((e) => '  --' + e.name + ': ' + changes[e.name] + '; /* ' + e.tooltip + ' */\n')
      .join('');
    return ':root {\n  /* ' + this.getDownloadIdentifier(variant) + ' */\n' + lines + '}\n';
  },

  // ------------------------------------------------------------------------
  // CSS download
  // ------------------------------------------------------------------------

  // the prefix of a custom variant is reserved for the ones made in the browser, so
  // the downloaded file would fail the build under its name; under the name of its
  // base, it would import itself
  getDownloadIdentifier: function (variant) {
    return 'my-' + (this.getCustomVariantBase(variant) || variant);
  },

  generateStylesheet: function (variant) {
    if (window.relearn.scriptVariant(variant)) {
      alert('There is nothing to be generated as a variant chosen by a script has no colors of its own. Please select the variant it shows directly.');
      return;
    }
    var base = this.getCustomVariantBase(variant) || variant;
    if (!this.findBuiltStyles(base).length) {
      alert('There is nothing to be generated as auto mode variants will be generated by Hugo.');
      return;
    }
    var style = '@import "theme-' + base + '.css";\n\n' + this.generateRule(variant, this.getChanges(variant));
    return style;
  },

  download: function (data, mimetype, filename) {
    var blob = new Blob([data], { type: mimetype });
    var url = window.URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', filename);
    a.click();
  },

  // ------------------------------------------------------------------------
  // external API
  // ------------------------------------------------------------------------

  changeColor: function (c) {
    var variant = window.relearn.variantStorage.getItem(window.relearn.absBaseUri + '/variant') ?? '';
    if (window.relearn.scriptVariant(variant)) {
      alert('A variant chosen by a script can not be changed. Please select the variant it shows directly to make changes.');
      return;
    }
    var customvariantbase = variant;
    var customvariant = variant;
    if (!variant.startsWith(this.customvariantprefix)) {
      customvariant = this.getCustomVariant(customvariantbase);
      if (this.hasCustomVariant(customvariant)) {
        alert('You already have changes based on the "' + customvariantbase + '" variant. Please proceed editing the custom variant, reset your changes or ignore this message.');
        return;
      }
    } else {
      customvariantbase = this.getCustomVariantBase(customvariant);
    }

    var built_styles = this.findBuiltStyles(customvariantbase);
    if (!built_styles.length) {
      alert('An auto mode variant can not be changed. Please select its light/dark variant directly to make changes.');
      return;
    }

    var e = this.findColor(c);
    var built = this.getColorProperty(c, built_styles);
    var changes = this.getChanges(customvariant);
    var v = changes[c] ?? built;
    if (v == 'initial') {
      // the same as not being set
      v = '';
    }
    var t = c + '\n\n' + e.tooltip + '\n';
    if (e.fallback) {
      t += '\nInherits value "' + this.getColorValue(e.fallback) + '" from ' + e.fallback + ' if not set\n';
    } else if (e.default) {
      t += '\nDefaults to value "' + this.normalizeColor(e.default) + '" if not set\n';
    }
    var n = prompt(t, v);
    if (n === null) {
      // user canceld operation
      return;
    }

    n = this.normalizeColor(n).replace('--INTERNAL-', '--');
    if (n == v) {
      // a value that was only looked at leaves the variant as it is
      return;
    }

    if (n) {
      // a value the browser refuses would break the stylesheet it is written to
      var probe = document.createElement('div').style;
      probe.setProperty('--' + c, n);
      if (!probe.getPropertyValue('--' + c)) {
        return;
      }
    } else if (c == 'CODE-theme') {
      // value emptied; Hugo reads this one as the name of a file
      n = e.default;
    } else {
      // value emptied, so the one of the base must not come through
      n = 'initial';
    }

    if (n == built || (n == 'initial' && !built)) {
      delete changes[c];
    } else {
      changes[c] = n;
    }
    this.saveCustomVariant(customvariant, changes);
  },

  resetVariant: function () {
    var customvariant = window.relearn.variantStorage.getItem(window.relearn.absBaseUri + '/variant');
    if (!customvariant.startsWith(this.customvariantprefix)) {
      alert('There is nothing to be reset here as built-in variants can not be changed.');
      return;
    }

    if (confirm('You have made changes to your custom variant "' + customvariant + '". Are you sure you want to reset all changes?')) {
      var customvariantbase = this.getCustomVariantBase(customvariant);
      if (!customvariantbase || !window.relearn.themevariants.includes(customvariantbase)) {
        customvariantbase = window.relearn.themevariants[0];
      }

      var customVariants = window.relearn.customVariants();
      delete customVariants[customvariant];
      this.storeCustomVariants(customVariants, customvariantbase);
    }
  },

  resetAllVariants: function () {
    var customVariants = Object.keys(window.relearn.customVariants());
    if (!customVariants.length) {
      return;
    }

    var variantList = customVariants.map((v) => '"' + v + '"').join(', ');
    if (confirm('Are you sure you want to reset all ' + customVariants.length + ' custom variant(s): ' + variantList + '?')) {
      // a built variant stays, a custom one makes way for the one it was made from
      var variant = window.relearn.variantStorage.getItem(window.relearn.absBaseUri + '/variant');
      if (variant.startsWith(this.customvariantprefix)) {
        variant = this.getCustomVariantBase(variant);
        if (!variant || !window.relearn.themevariants.includes(variant)) {
          variant = window.relearn.themevariants[0];
        }
      }

      this.storeCustomVariants({}, variant);
    }
  },

  getStylesheet: function () {
    var variant = window.relearn.variantStorage.getItem(window.relearn.absBaseUri + '/variant');
    var style = this.generateStylesheet(variant);
    if (style) {
      console.log(style);
      this.download(style, 'text/css', 'theme-' + this.getDownloadIdentifier(variant) + '.css');
    }
  },

  generator: function (vargenerator) {
    var graphDefinition = this.generateGraph();
    var graphs = document.querySelectorAll(vargenerator);
    graphs.forEach(function (e) {
      e.innerHTML = graphDefinition;
    });

    var interval_id = setInterval(
      function () {
        if (document.querySelectorAll(vargenerator + ' .mermaid > svg').length) {
          clearInterval(interval_id);
          this.styleGraph();
        }
      }.bind(this),
      25
    );
  },

  // ------------------------------------------------------------------------
  // Mermaid graph stuff
  // ------------------------------------------------------------------------

  adjustCSSRules: function (selector, props, sheets) {
    // get stylesheet(s)
    if (!sheets) sheets = [...document.styleSheets];
    else if (sheets.sup) {
      // sheets is a string
      let absoluteURL = new URL(sheets, document.baseURI).href;
      sheets = [...document.styleSheets].filter((i) => i.href == absoluteURL);
    } else sheets = [sheets]; // sheets is a stylesheet

    // CSS (& HTML) reduce spaces in selector to one.
    selector = selector.replace(/\s+/g, ' ');
    const findRule = (s) => [...s.cssRules].reverse().find((i) => i.selectorText == selector);
    let rule = sheets
      .map(findRule)
      .filter((i) => i)
      .pop();

    const propsArr = props.sup
      ? props.split(/\s*;\s*/).map((i) => i.split(/\s*:\s*/)) // from string
      : Object.entries(props); // from Object

    if (rule)
      for (let [prop, val] of propsArr) {
        // rule.style[prop] = val; is against the spec, and does not support !important.
        rule.style.setProperty(prop, ...val.split(/ *!(?=important)/));
      }
    else {
      sheet = sheets.pop();
      if (!props.sup) props = propsArr.reduce((str, [k, v]) => `${str}; ${k}: ${v}`, '');
      sheet.insertRule(`${selector} { ${props} }`, sheet.cssRules.length);
    }
  },

  // the rules of the graph are kept in a stylesheet of our own: Mermaid draws the graph
  // anew for every variant, and takes along whatever was put into the styles of its SVG
  graphSheet: function () {
    if (!this.graphsheet) {
      this.graphsheet = new CSSStyleSheet();
      document.adoptedStyleSheets.push(this.graphsheet);
    }
    return this.graphsheet;
  },

  styleGraphGroup: function (selector, colorvar) {
    var sheet = this.graphSheet();
    var color = 'var(--INTERNAL-' + colorvar + ')';
    // the text is black or white, whatever is further away from the lightness of the color it is
    // written on; the halo is the other one and shows the more of what is behind shines through
    // the color; a value that is no color leaves all of this to the fallback
    var text = 'oklch(from ' + color + ' clamp(0, (0.6 - l) * 1000, 1) 0 0 / 1)';
    var halo = 'oklch(from ' + color + ' clamp(0, (l - 0.6) * 1000, 1) 0 0 / calc(1 - alpha))';
    var label = 'color: ' + text + '; -webkit-text-stroke-color: ' + halo + ';';
    this.adjustCSSRules('#R-body svg ' + selector + ' > rect', 'fill: ' + color + ';', sheet);
    this.adjustCSSRules('#R-body svg ' + selector + ' > .label .nodeLabel', label, sheet);
    this.adjustCSSRules('#R-body svg ' + selector + ' > .cluster-label .nodeLabel', label, sheet);
  },

  // whatever is drawn in the graph may end up on any color, so it comes in a light and
  // a dark color at once, of which at least one is set apart from what is behind it
  styleGraphContrast: function () {
    var sheet = this.graphSheet();
    var graph = '#R-vargenerator svg';
    sheet.insertRule(graph + ' :is(.node, .cluster) > rect { stroke: #fff; stroke-width: 2px; outline: 2px solid #000; }', sheet.cssRules.length);
    // the fallback for a value that is no color: its box inherits the fill, its text the color
    sheet.insertRule(graph + ' :is(.node, .cluster) { fill: #fff; }', sheet.cssRules.length);
    sheet.insertRule(graph + ' :is(.label, .cluster-label) { color: #000; -webkit-text-stroke: 3px transparent; paint-order: stroke fill; }', sheet.cssRules.length);
    sheet.insertRule(graph + ' path.flowchart-link { stroke: #fff !important; stroke-width: 4px !important; }', sheet.cssRules.length);
    sheet.insertRule(graph + ' .edgePaths { filter: drop-shadow(0 0 2px #000) drop-shadow(0 0 2px #000); }', sheet.cssRules.length);
  },

  styleGraph: function () {
    this.variantvariables.forEach(
      function (e) {
        this.styleGraphGroup('.' + e.name, e.name);
      }.bind(this)
    );

    var styleSubgraphs = function (node) {
      if (!node) return;
      if (node.id && node.color) {
        // Mermaid puts the id of its SVG in front of the one we gave the subgraph
        this.styleGraphGroup('[id$="-' + node.id + '"]', node.color);
      }
      if (node.children) {
        node.children.forEach((child) => styleSubgraphs.call(this, child));
      }
    }.bind(this);

    styleSubgraphs(this.structure);

    this.styleGraphContrast();

    var sheet = this.graphSheet();
    // the arrow ends grow from their tip, so they still end at the box and not inside of it
    sheet.insertRule('#R-vargenerator svg marker.flowchart-v2 { overflow: visible; }', sheet.cssRules.length);
    sheet.insertRule('#R-vargenerator svg marker.flowchart-v2 .arrowMarkerPath { transform: scale(3); transform-origin: 10px 5px; }', sheet.cssRules.length);
    // an arrow end is shared by all edges, so it takes its color from the edge it is drawn for
    sheet.insertRule('#R-vargenerator svg marker.flowchart-v2 .arrowMarkerPath { fill: context-stroke !important; stroke: context-stroke !important; }', sheet.cssRules.length);
    sheet.insertRule('#R-vargenerator svg .node:hover > rect { ' + this.graphhighlight + ' }', sheet.cssRules.length);
    this.variantvariables.forEach(
      function (e) {
        if (e.fallback) {
          this.styleGraphEdge(e.fallback, e.name);
        }
      }.bind(this)
    );
  },

  graphhighlight: 'stroke: var(--INTERNAL-ACCENT-color) !important; stroke-width: 8px !important;',

  // hovering a box highlights the edges it is connected by, hovering an edge the boxes it connects
  styleGraphEdge: function (from, to) {
    var sheet = this.graphSheet();
    var highlight = this.graphhighlight;
    var graph = '#R-vargenerator svg';
    // Mermaid makes the id of an edge from the names of the boxes it connects, followed by a counter
    var edge = 'path[data-id*="L_' + from + '_' + to + '_"]';
    var boxes = ':is(.node.' + from + ', .node.' + to + ')';
    sheet.insertRule(graph + ' ' + edge + ':hover, ' + graph + ':has(' + boxes + ':hover) ' + edge + ' { ' + highlight + ' }', sheet.cssRules.length);
    sheet.insertRule(graph + ':has(' + edge + ':hover) ' + boxes + ' > rect { ' + highlight + ' }', sheet.cssRules.length);
  },

  generateGraphGroupedEdge: function (e) {
    var edge = '';
    if (e.fallback && e.group == this.findColor(e.fallback).group) {
      edge += e.fallback + ':::' + e.fallback + ' --> ' + e.name + ':::' + e.name;
    } else {
      edge += e.name + ':::' + e.name;
    }
    return edge;
  },

  generateGraphVarGroupedEdge: function (e) {
    var edge = '';
    if (e.fallback && e.group != this.findColor(e.fallback).group) {
      edge += '  ' + e.fallback + ':::' + e.fallback + ' --> ' + e.name + ':::' + e.name + '\n';
    }
    return edge;
  },

  generateGraph: function () {
    var g_handler = this.variantvariables.reduce((h, e) => h + '  click ' + e.name + ' variants.changeColor\n', '');

    var generateSubgraph = function (node, indent) {
      if (!node) return '';
      var content = '';
      if (node.title) {
        content += indent + 'subgraph ' + node.id + '["' + node.title + '"]\n';
        content += indent + '  direction ' + (node.direction || 'LR') + '\n';
      }
      if (node.variables) {
        content += node.variables.reduce((a, e) => a + indent + (node.title ? '  ' : '') + this.generateGraphGroupedEdge(e) + '\n', '');
      }
      if (node.children) {
        content += node.children.reduce((a, child) => a + generateSubgraph.call(this, child, indent + (node.title ? '  ' : '')), '');
      }
      if (node.title) {
        content += indent + 'end\n';
      }
      return content;
    }.bind(this);

    // ELK packs the nested subgraphs into a block too dense to read
    var graph = '---\nconfig:\n  layout: dagre\n---\nflowchart LR\n' + generateSubgraph(this.structure, '  ') + this.variantvariables.reduce((a, e) => a + this.generateGraphVarGroupedEdge(e), '') + g_handler;

    console.log(graph);
    return graph;
  },

  structure: {
    children: [
      {
        id: 'branding',
        title: 'brand colors',
        direction: 'LR',
        color: 'TOPBAR-BG-color',
        children: [
          {
            id: 'logo',
            title: 'logo formatting',
            direction: 'LR',
            color: 'TOPBAR-BG-color',
            variables: [
              { name: 'LOGO-font-size', default: '1em', tooltip: 'font-size of the text beside the logo' },
              { name: 'LOGO-LINK-color', fallback: 'MENU-HEADER-color', tooltip: 'color of the logo SVG and text beside' },
              { name: 'LOGO-LINK-HOVER-color', fallback: 'LOGO-LINK-color', tooltip: 'hovered color of the logo SVG and text beside' },
              { name: 'LOGO-IMAGE-width', default: '4em', tooltip: 'width of the logo image' },
              { name: 'LOGO-IMAGE-color', fallback: 'LOGO-LINK-color', tooltip: 'color of the logo SVG' },
              { name: 'LOGO-IMAGE-HOVER-color', fallback: 'LOGO-LINK-HOVER-color', tooltip: 'hovered color of the logo SVG' },
            ],
          },
        ],
        variables: [
          { name: 'PRIMARY-color', fallback: 'MENU-HEADER-BG-color', tooltip: 'brand primary color' },
          { name: 'PRIMARY-HOVER-color', fallback: 'MENU-HEADER-BORDER-color', tooltip: 'brand primary hover color' },
          { name: 'SECONDARY-color', fallback: 'MAIN-LINK-color', tooltip: 'brand secondary color' },
          { name: 'SECONDARY-HOVER-color', fallback: 'MAIN-LINK-HOVER-color', tooltip: 'brand secondary hover color' },
          { name: 'ACCENT-color', default: '#ffd700', tooltip: 'brand accent color, used for search highlights' },
          { name: 'ACCENT-HOVER-color', default: '#ffeb78', tooltip: 'brand accent hover color' },
        ],
      },
      {
        id: 'menu',
        title: 'menu',
        direction: 'TB',
        color: 'MENU-SECTIONS-BG-color',
        children: [
          {
            id: 'menuheader',
            title: 'header',
            direction: 'LR',
            color: 'MENU-HEADER-BG-color',
            variables: [
              { name: 'MENU-BORDER-color', default: 'transparent', tooltip: 'border color between menu and content' },
              { name: 'MENU-TOPBAR-BORDER-color', fallback: 'MENU-HEADER-BG-color', tooltip: 'border color of vertical line between menu and topbar' },
              { name: 'MENU-TOPBAR-SEPARATOR-color', default: 'transparent', tooltip: 'separator color of vertical line between menu and topbar' },
              { name: 'MENU-HEADER-color', fallback: 'MENU-SECTIONS-LINK-color', tooltip: 'color of menu header' },
              { name: 'MENU-HEADER-BG-color', fallback: 'PRIMARY-color', tooltip: 'background color of menu header' },
              { name: 'MENU-HEADER-BORDER-color', fallback: 'MENU-HEADER-BG-color', tooltip: 'border color between menu header and menu' },
              { name: 'MENU-HEADER-FADE-height', default: '0rem', tooltip: 'height of the fade of the menu where it scrolls under the menu header' },
              { name: 'MENU-SEARCH-color', default: '#e0e0e0', tooltip: 'text and icon color of search box' },
              { name: 'MENU-SEARCH-HOVER-color', fallback: 'MENU-SEARCH-color', tooltip: 'hovered icon color of search box' },
              { name: 'MENU-SEARCH-BG-color', default: '#323232', tooltip: 'background color of search box' },
              { name: 'MENU-SEARCH-BORDER-color', fallback: 'MENU-SEARCH-BG-color', tooltip: 'border color of search box' },
            ],
          },
          {
            id: 'menuhome',
            title: 'home',
            direction: 'LR',
            color: 'MENU-HEADER-BORDER-color',
            variables: [
              { name: 'MENU-HOME-LINK-color', default: '#323232', tooltip: 'home button color if configured' },
              { name: 'MENU-HOME-LINK-HOVER-color', default: '#808080', tooltip: 'hovered home button color if configured' },
              { name: 'MENU-HOME-TOP-SEPARATOR-color', fallback: 'MENU-HOME-LINK-color', tooltip: 'separator color between menu search box and home menu' },
              { name: 'MENU-HOME-SEPARATOR-color', fallback: 'MENU-HOME-LINK-color', tooltip: 'separator color between home menus' },
              { name: 'MENU-HOME-BOTTOM-SEPARATOR-color', fallback: 'MENU-HEADER-BORDER-color', tooltip: 'separator color between home menu and menu' },
            ],
          },
          {
            id: 'menusections',
            title: 'sections',
            direction: 'LR',
            color: 'MENU-SECTIONS-ACTIVE-BG-color',
            variables: [
              { name: 'MENU-SECTIONS-BG-color', default: '#282828', tooltip: 'background of the menu; this is NOT just a color value but can be a complete CSS background definition including gradients, etc.' },
              { name: 'MENU-SECTIONS-ACTIVE-BG-color', default: 'rgba(0, 0, 0, .166)', tooltip: 'background color of the active menu section' },
              { name: 'MENU-SECTIONS-LINK-color', default: '#bababa', tooltip: 'link color of menu topics' },
              { name: 'MENU-SECTIONS-LINK-HOVER-color', fallback: 'MENU-SECTIONS-LINK-color', tooltip: 'hovered link color of menu topics' },
              { name: 'MENU-SECTION-ACTIVE-CATEGORY-color', default: '#444444', tooltip: 'text color of the displayed menu topic' },
              { name: 'MENU-SECTION-ACTIVE-CATEGORY-BG-color', fallback: 'MAIN-BG-color', tooltip: 'background color of the displayed menu topic' },
              { name: 'MENU-SECTION-ACTIVE-CATEGORY-BORDER-color', default: 'transparent', tooltip: 'border color between the displayed menu topic and the content' },
              { name: 'MENU-SECTION-SEPARATOR-color', default: '#606060', tooltip: 'separator color between menus' },
              { name: 'MENU-VISITED-color', fallback: 'SECONDARY-color', tooltip: 'icon color of visited menu topics if configured' },
            ],
          },
        ],
        variables: [
          { name: 'MENU-SCROLLBAR-THUMB-color', default: 'color-mix(in srgb, var(--INTERNAL-MENU-SECTIONS-LINK-color) 45%, transparent)', tooltip: 'thumb color of the scrollbar of the menu' },
          { name: 'MENU-SCROLLBAR-THUMB-HOVER-color', default: 'color-mix(in srgb, var(--INTERNAL-MENU-SECTIONS-LINK-color) 66%, transparent)', tooltip: 'hovered thumb color of the scrollbar of the menu' },
          { name: 'MENU-SCROLLBAR-TRACK-color', default: 'color-mix(in srgb, var(--INTERNAL-MENU-SECTIONS-LINK-color) 10%, transparent)', tooltip: 'track color of the scrollbar of the menu' },
          { name: 'MENU-SCROLLBAR-TRACK-HOVER-color', default: 'color-mix(in srgb, var(--INTERNAL-MENU-SECTIONS-LINK-color) 15%, transparent)', tooltip: 'hovered track color of the scrollbar of the menu' },
          { name: 'MENU-S-width', default: '14.375rem', tooltip: 'menu width of the mobile layout' },
          { name: 'MENU-M-width', default: '14.375rem', tooltip: 'menu width of the desktop layout for smaller screens' },
          { name: 'MENU-L-width', default: '18.75rem', tooltip: 'menu width of the desktop layout' },
        ],
      },
      {
        id: 'maintopbar',
        title: 'topbar',
        direction: 'LR',
        color: 'TOPBAR-BG-color',
        variables: [
          { name: 'TOPBAR-LINK-color', fallback: 'MAIN-LINK-color', tooltip: 'link color of topbar' },
          { name: 'TOPBAR-LINK-HOVER-color', fallback: 'MAIN-LINK-HOVER-color', tooltip: 'hovered link color of topbar' },
          { name: 'TOPBAR-BUTTON-color', fallback: 'TOPBAR-LINK-color', tooltip: 'button color of topbar' },
          { name: 'TOPBAR-BUTTON-HOVER-color', fallback: 'TOPBAR-LINK-HOVER-color', tooltip: 'hovered button color of topbar' },
          { name: 'TOPBAR-BG-color', default: 'color-mix(in srgb, var(--INTERNAL-MAIN-BG-color), rgba(134, 134, 134, 0.133))', tooltip: 'background color of topbar' },
          { name: 'TOPBAR-TEXT-color', fallback: 'MAIN-TEXT-color', tooltip: 'text color of topbar' },
          { name: 'TOPBAR-SEPARATOR-color', default: 'color-mix(in srgb, var(--INTERNAL-TOPBAR-BG-color), rgba(134, 134, 134, 0.666))', tooltip: 'separator color of vertical lines topbar buttons' },
          { name: 'TOPBAR-OVERLAY-BG-color', default: 'color-mix(in srgb, var(--INTERNAL-BOX-NEUTRAL-color) 16%, var(--INTERNAL-MAIN-BG-color))', tooltip: 'background color of topbar popover areas' },
          { name: 'TOPBAR-SCROLLBAR-THUMB-color', default: 'color-mix(in srgb, var(--INTERNAL-TOPBAR-TEXT-color) 45%, transparent)', tooltip: 'thumb color of the scrollbar of topbar popover areas' },
          { name: 'TOPBAR-SCROLLBAR-THUMB-HOVER-color', default: 'color-mix(in srgb, var(--INTERNAL-TOPBAR-TEXT-color) 66%, transparent)', tooltip: 'hovered thumb color of the scrollbar of topbar popover areas' },
          { name: 'TOPBAR-SCROLLBAR-TRACK-color', default: 'color-mix(in srgb, var(--INTERNAL-TOPBAR-TEXT-color) 10%, transparent)', tooltip: 'track color of the scrollbar of topbar popover areas' },
          { name: 'TOPBAR-SCROLLBAR-TRACK-HOVER-color', default: 'color-mix(in srgb, var(--INTERNAL-TOPBAR-TEXT-color) 15%, transparent)', tooltip: 'hovered track color of the scrollbar of topbar popover areas' },
          { name: 'MAIN-TOPBAR-BORDER-color', default: 'transparent', tooltip: 'border color between topbar and content' },
        ],
      },
      {
        id: 'maincontent',
        title: 'content',
        direction: 'TB',
        color: 'MAIN-BG-color',
        variables: [
          { name: 'MAIN-LINK-color', fallback: 'SECONDARY-color', tooltip: 'link color of content' },
          { name: 'MAIN-LINK-HOVER-color', fallback: 'SECONDARY-HOVER-color', tooltip: 'hovered link color of content' },
          { name: 'MAIN-BUTTON-color', fallback: 'MAIN-LINK-color', tooltip: 'button color of content' },
          { name: 'MAIN-BUTTON-HOVER-color', fallback: 'MAIN-LINK-HOVER-color', tooltip: 'hovered button color of content' },
          { name: 'MAIN-BG-color', default: '#ffffff', tooltip: 'background color of content' },
          { name: 'MAIN-SCROLLBAR-THUMB-color', default: 'color-mix(in srgb, var(--INTERNAL-MAIN-TEXT-color) 45%, transparent)', tooltip: 'thumb color of the scrollbar of the content' },
          { name: 'MAIN-SCROLLBAR-THUMB-HOVER-color', default: 'color-mix(in srgb, var(--INTERNAL-MAIN-TEXT-color) 66%, transparent)', tooltip: 'hovered thumb color of the scrollbar of the content' },
          { name: 'MAIN-SCROLLBAR-TRACK-color', default: 'color-mix(in srgb, var(--INTERNAL-MAIN-TEXT-color) 10%, transparent)', tooltip: 'track color of the scrollbar of the content' },
          { name: 'MAIN-SCROLLBAR-TRACK-HOVER-color', default: 'color-mix(in srgb, var(--INTERNAL-MAIN-TEXT-color) 15%, transparent)', tooltip: 'hovered track color of the scrollbar of the content' },
          { name: 'TAG-BG-color', fallback: 'PRIMARY-color', tooltip: 'tag color' },
          { name: 'MAIN-TEXT-color', default: '#101010', tooltip: 'text color of content and titles' },
          { name: 'MAIN-font', default: '"Roboto Flex", "Helvetica", "Tahoma", "Geneva", "Arial", sans-serif', tooltip: 'text font of content and titles' },
          { name: 'MAIN-MAX-width', default: '81.25rem', tooltip: 'maximum width of the content' },
        ],
        children: [
          {
            id: 'mainheadings',
            title: 'headings',
            direction: 'LR',
            color: 'MAIN-BG-color',
            variables: [
              { name: 'MAIN-TITLES-TEXT-color', fallback: 'MAIN-TEXT-color', tooltip: 'text color of titles and transparent box titles' },
              { name: 'MAIN-TITLES-H1-TEXT-color', fallback: 'MAIN-TITLES-TEXT-color', tooltip: 'text color of h1 titles' },
              { name: 'MAIN-TITLES-H2-TEXT-color', fallback: 'MAIN-TITLES-TEXT-color', tooltip: 'text color of h2-h6 titles' },
              { name: 'MAIN-TITLES-H3-TEXT-color', fallback: 'MAIN-TITLES-H2-TEXT-color', tooltip: 'text color of h3-h6 titles' },
              { name: 'MAIN-TITLES-H4-TEXT-color', fallback: 'MAIN-TITLES-H3-TEXT-color', tooltip: 'text color of h4-h6 titles' },
              { name: 'MAIN-TITLES-H5-TEXT-color', fallback: 'MAIN-TITLES-H4-TEXT-color', tooltip: 'text color of h5-h6 titles' },
              { name: 'MAIN-TITLES-H6-TEXT-color', fallback: 'MAIN-TITLES-H5-TEXT-color', tooltip: 'text color of h6 titles' },
              { name: 'MAIN-TITLES-font', fallback: 'MAIN-font', tooltip: 'text font of titles' },
              { name: 'MAIN-TITLES-H1-font', fallback: 'MAIN-TITLES-font', tooltip: 'text font of h1 titles' },
              { name: 'MAIN-TITLES-H2-font', fallback: 'MAIN-TITLES-font', tooltip: 'text font of h2-h6 titles' },
              { name: 'MAIN-TITLES-H3-font', fallback: 'MAIN-TITLES-H2-font', tooltip: 'text font of h3-h6 titles' },
              { name: 'MAIN-TITLES-H4-font', fallback: 'MAIN-TITLES-H3-font', tooltip: 'text font of h4-h6 titles' },
              { name: 'MAIN-TITLES-H5-font', fallback: 'MAIN-TITLES-H4-font', tooltip: 'text font of h5-h6 titles' },
              { name: 'MAIN-TITLES-H6-font', fallback: 'MAIN-TITLES-H5-font', tooltip: 'text font of h6 titles' },
            ],
          },
          {
            id: 'code',
            title: 'code',
            direction: 'TB',
            color: 'CODE-BLOCK-BG-color',
            variables: [
              { name: 'CODE-theme', default: 'relearn-light', tooltip: 'name of the chroma stylesheet file' },
              { name: 'CODE-font', default: '"Consolas", menlo, monospace', tooltip: 'text font of code' },
            ],
            children: [
              {
                id: 'blockcode',
                title: 'code blocks',
                direction: 'LR',
                color: 'CODE-BLOCK-BG-color',
                variables: [
                  { name: 'CODE-BLOCK-color', default: '#000000', tooltip: 'fallback text color of block code; should be adjusted to your selected chroma style' },
                  { name: 'CODE-BLOCK-BG-color', default: '#f8f8f8', tooltip: 'fallback background color of block code; should be adjusted to your selected chroma style' },
                  { name: 'CODE-BLOCK-BORDER-color', fallback: 'BOX-NEUTRAL-color', tooltip: 'border color of block code' },
                  { name: 'CODE-BLOCK-SCROLLBAR-THUMB-color', default: 'color-mix(in srgb, var(--INTERNAL-CODE-BLOCK-color) 45%, transparent)', tooltip: 'thumb color of the scrollbar of block code' },
                  { name: 'CODE-BLOCK-SCROLLBAR-THUMB-HOVER-color', default: 'color-mix(in srgb, var(--INTERNAL-CODE-BLOCK-color) 66%, transparent)', tooltip: 'hovered thumb color of the scrollbar of block code' },
                  { name: 'CODE-BLOCK-SCROLLBAR-TRACK-color', default: 'color-mix(in srgb, var(--INTERNAL-CODE-BLOCK-color) 10%, transparent)', tooltip: 'track color of the scrollbar of block code' },
                  { name: 'CODE-BLOCK-SCROLLBAR-TRACK-HOVER-color', default: 'color-mix(in srgb, var(--INTERNAL-CODE-BLOCK-color) 15%, transparent)', tooltip: 'hovered track color of the scrollbar of block code' },
                ],
              },
              {
                id: 'inlinecode',
                title: 'inline code',
                direction: 'LR',
                color: 'CODE-INLINE-BG-color',
                variables: [
                  { name: 'CODE-INLINE-color', default: '#5e5e5e', tooltip: 'text color of inline code' },
                  { name: 'CODE-INLINE-BG-color', default: '#fffae9', tooltip: 'background color of inline code' },
                  { name: 'CODE-INLINE-BORDER-color', default: '#fbf0cb', tooltip: 'border color of inline code' },
                ],
              },
            ],
          },
          {
            id: 'thirdparty',
            title: '3rd party',
            direction: 'LR',
            color: 'MAIN-BG-color',
            variables: [
              { name: 'BROWSER-theme', default: 'light', tooltip: 'name of the theme for controls drawn by the browser like form fields' },
              { name: 'MERMAID-theme', default: 'redux-color', tooltip: 'name of the default Mermaid theme for this variant, can be overridden in your project configuration' },
              { name: 'OPENAPI-theme', default: 'light', tooltip: 'name of the default OpenAPI theme for this variant, can be overridden in your project configuration' },
              { name: 'OPENAPI-CODE-theme', default: 'obsidian', tooltip: 'name of the default OpenAPI code theme for this variant, can be overridden in your project configuration' },
            ],
          },
          {
            id: 'coloredboxes',
            title: 'colored boxes',
            direction: 'LR',
            color: 'BOX-BG-color',
            variables: [
              { name: 'BOX-CAPTION-color', default: 'rgba(255, 255, 255, 1)', tooltip: 'text color of colored box titles' },
              { name: 'BOX-BG-color', default: 'rgba(255, 255, 255, .833)', tooltip: 'background color of colored boxes' },
              { name: 'BOX-TEXT-color', fallback: 'MAIN-TEXT-color', tooltip: 'text color of colored box content' },
              { name: 'BOX-BLUE-color', default: 'rgba(48, 117, 229, 1)', tooltip: 'background color of blue boxes' },
              { name: 'BOX-INFO-color', fallback: 'BOX-BLUE-color', tooltip: 'background color of info boxes' },
              { name: 'BOX-BLUE-TEXT-color', fallback: 'BOX-TEXT-color', tooltip: 'text color of blue boxes' },
              { name: 'BOX-BLUE-CAPTION-color', fallback: 'BOX-CAPTION-color', tooltip: 'text color of blue box titles' },
              { name: 'BOX-INFO-TEXT-color', fallback: 'BOX-BLUE-TEXT-color', tooltip: 'text color of info boxes' },
              { name: 'BOX-INFO-CAPTION-color', fallback: 'BOX-BLUE-CAPTION-color', tooltip: 'text color of info box titles' },
              { name: 'BOX-CYAN-color', default: 'rgba(45, 190, 200, 1)', tooltip: 'background color of cyan boxes' },
              { name: 'BOX-IMPORTANT-color', fallback: 'BOX-CYAN-color', tooltip: 'background color of info boxes' },
              { name: 'BOX-CYAN-TEXT-color', fallback: 'BOX-TEXT-color', tooltip: 'text color of cyan boxes' },
              { name: 'BOX-CYAN-CAPTION-color', fallback: 'BOX-CAPTION-color', tooltip: 'text color of cyan box titles' },
              { name: 'BOX-IMPORTANT-TEXT-color', fallback: 'BOX-CYAN-TEXT-color', tooltip: 'text color of info boxes' },
              { name: 'BOX-IMPORTANT-CAPTION-color', fallback: 'BOX-CYAN-CAPTION-color', tooltip: 'text color of important box titles' },
              { name: 'BOX-GREEN-color', default: 'rgba(42, 178, 24, 1)', tooltip: 'background color of green boxes' },
              { name: 'BOX-TIP-color', fallback: 'BOX-GREEN-color', tooltip: 'background color of tip boxes' },
              { name: 'BOX-GREEN-TEXT-color', fallback: 'BOX-TEXT-color', tooltip: 'text color of green boxes' },
              { name: 'BOX-GREEN-CAPTION-color', fallback: 'BOX-CAPTION-color', tooltip: 'text color of green box titles' },
              { name: 'BOX-TIP-TEXT-color', fallback: 'BOX-GREEN-TEXT-color', tooltip: 'text color of tip boxes' },
              { name: 'BOX-TIP-CAPTION-color', fallback: 'BOX-GREEN-CAPTION-color', tooltip: 'text color of tip box titles' },
              { name: 'BOX-GREY-color', default: 'rgba(160, 160, 160, 1)', tooltip: 'background color of grey boxes' },
              { name: 'BOX-NEUTRAL-color', fallback: 'BOX-GREY-color', tooltip: 'background color of neutral boxes' },
              { name: 'BOX-GREY-TEXT-color', fallback: 'BOX-TEXT-color', tooltip: 'text color of grey boxes' },
              { name: 'BOX-GREY-CAPTION-color', fallback: 'BOX-CAPTION-color', tooltip: 'text color of grey box titles' },
              { name: 'BOX-NEUTRAL-TEXT-color', fallback: 'BOX-GREY-TEXT-color', tooltip: 'text color of neutral boxes' },
              { name: 'BOX-NEUTRAL-CAPTION-color', fallback: 'BOX-GREY-CAPTION-color', tooltip: 'text color of neutral box titles' },
              { name: 'BOX-MAGENTA-color', default: 'rgba(229, 50, 210, 1)', tooltip: 'background color of magenta boxes' },
              { name: 'BOX-CAUTION-color', fallback: 'BOX-MAGENTA-color', tooltip: 'background color of info boxes' },
              { name: 'BOX-MAGENTA-TEXT-color', fallback: 'BOX-TEXT-color', tooltip: 'text color of magenta boxes' },
              { name: 'BOX-MAGENTA-CAPTION-color', fallback: 'BOX-CAPTION-color', tooltip: 'text color of magenta box titles' },
              { name: 'BOX-CAUTION-TEXT-color', fallback: 'BOX-MAGENTA-TEXT-color', tooltip: 'text color of info boxes' },
              { name: 'BOX-CAUTION-CAPTION-color', fallback: 'BOX-MAGENTA-CAPTION-color', tooltip: 'text color of caution box titles' },
              { name: 'BOX-ORANGE-color', default: 'rgba(207, 110, 0, 1)', tooltip: 'background color of orange boxes' },
              { name: 'BOX-ORANGE-TEXT-color', fallback: 'BOX-TEXT-color', tooltip: 'text color of orange boxes' },
              { name: 'BOX-ORANGE-CAPTION-color', fallback: 'BOX-CAPTION-color', tooltip: 'text color of orange box titles' },
              { name: 'BOX-PURPLE-color', default: 'rgba(150, 91, 248, 1)', tooltip: 'background color of purple boxes' },
              { name: 'BOX-PURPLE-TEXT-color', fallback: 'BOX-TEXT-color', tooltip: 'text color of purple boxes' },
              { name: 'BOX-PURPLE-CAPTION-color', fallback: 'BOX-CAPTION-color', tooltip: 'text color of purple box titles' },
              { name: 'BOX-RED-color', default: 'rgba(224, 62, 62, 1)', tooltip: 'background color of red boxes' },
              { name: 'BOX-WARNING-color', fallback: 'BOX-RED-color', tooltip: 'background color of warning boxes' },
              { name: 'BOX-RED-TEXT-color', fallback: 'BOX-TEXT-color', tooltip: 'text color of red boxes' },
              { name: 'BOX-RED-CAPTION-color', fallback: 'BOX-CAPTION-color', tooltip: 'text color of red box titles' },
              { name: 'BOX-WARNING-TEXT-color', fallback: 'BOX-RED-TEXT-color', tooltip: 'text color of warning boxes' },
              { name: 'BOX-WARNING-CAPTION-color', fallback: 'BOX-RED-CAPTION-color', tooltip: 'text color of warning box titles' },
              { name: 'BOX-YELLOW-color', default: 'rgba(185, 143, 0, 1)', tooltip: 'background color of yellow boxes' },
              { name: 'BOX-NOTE-color', fallback: 'BOX-YELLOW-color', tooltip: 'background color of note boxes' },
              { name: 'BOX-YELLOW-TEXT-color', fallback: 'BOX-TEXT-color', tooltip: 'text color of yellow boxes' },
              { name: 'BOX-YELLOW-CAPTION-color', fallback: 'BOX-CAPTION-color', tooltip: 'text color of yellow box titles' },
              { name: 'BOX-NOTE-TEXT-color', fallback: 'BOX-YELLOW-TEXT-color', tooltip: 'text color of note boxes' },
              { name: 'BOX-NOTE-CAPTION-color', fallback: 'BOX-YELLOW-CAPTION-color', tooltip: 'text color of note box titles' },
            ],
          },
        ],
      },
    ],
  },

  variantvariables: [], // Will be filled from structure in setup()
};

variants.setup();
