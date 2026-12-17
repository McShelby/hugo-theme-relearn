// copying code and links to sections

import { reducedmotion } from './core.js';
import { showToast } from './toast.js';

// what the page asks of the copy buttons; the script runs this once, while it is
// the current one
var disableInlineCopyToClipboard = 'disableInlineCopyToClipboard' in document.currentScript.dataset;
var enableBlockCodeWrap = 'enableBlockCodeWrap' in document.currentScript.dataset;

// set while we copy with our own textarea, so the global copy event handler
// in initCodeClipboard() doesn't hijack the clipboard data with a possibly
// still active page selection
let isFakeClipboardCopy = false;

// the async clipboard API is only available in secure contexts, so for http
// connections we have to fall back to the deprecated execCommand; see #1222
function writeTextToClipboardFallback(text) {
  const fake = document.createElement('textarea');
  fake.className = 'copy-to-clipboard-fake';
  // keep the element in the current viewport vertically, so focussing it
  // doesn't scroll the page
  fake.style.top = window.scrollY + 'px';
  fake.setAttribute('readonly', '');
  fake.value = text;
  document.body.appendChild(fake);
  fake.select();
  fake.setSelectionRange(0, fake.value.length);
  let copied = false;
  isFakeClipboardCopy = true;
  try {
    copied = document.execCommand('copy');
  } catch (e) {
    copied = false;
  }
  isFakeClipboardCopy = false;
  fake.remove();
  return copied ? Promise.resolve() : Promise.reject();
}

function writeTextToClipboard(text, message) {
  let copy;
  if (navigator.clipboard?.writeText) {
    copy = navigator.clipboard.writeText(text).catch(function () {
      // writing may still be rejected, eg. if the document isn't focused,
      // so give the fallback a chance in that case, too
      return writeTextToClipboardFallback(text);
    });
  } else {
    copy = writeTextToClipboardFallback(text);
  }
  copy.then(
    function () {
      showToast(message);
    },
    function () {
      showToast(window.T_Browser_unsupported_feature);
    }
  );
}

export function initAnchorClipboard() {
  const url = document.location.origin == 'null' ? `${document.location.protocol}//${document.location.host}${document.location.pathname}` : `${document.location.origin}${document.location.pathname}`;

  const anchors = Array.from(document.querySelectorAll('.anchor'));
  for (const anchor of anchors) {
    const id = encodeURIComponent(anchor.parentElement.id);
    anchor.setAttribute('data-clipboard-text', `${url}#${id}`);

    if (anchor.classList.contains('copyanchor')) {
      anchor.addEventListener('click', function () {
        this.blur();
        const text = this.getAttribute('data-clipboard-text');
        writeTextToClipboard(text, window.T_Link_copied_to_clipboard);
      });
    }
    if (anchor.classList.contains('scrollanchor')) {
      anchor.addEventListener('click', function () {
        this.parentElement.scrollIntoView({ behavior: reducedmotion.matches ? 'auto' : 'smooth' });
        let state = window.history.state || {};
        state = Object.assign({}, typeof state === 'object' ? state : {});
        history.pushState({}, '', this.dataset.clipboardText);
      });
    }
  }
}

export function initCodeClipboard() {
  function getCodeText(node) {
    // if highlight shortcode is used in inline lineno mode, remove lineno nodes before generating text, otherwise it doesn't hurt
    var code = node.cloneNode(true);
    Array.from(code.querySelectorAll('*:scope > span > span:first-child:not(:last-child)')).forEach(function (lineno) {
      lineno.remove();
    });
    var text = code.textContent;
    // remove a trailing line break, this may most likely
    // come from the browser / Hugo transformation
    text = text.replace(/\n$/, '');
    return text;
  }

  document.addEventListener('copy', function (ev) {
    if (isFakeClipboardCopy) {
      return;
    }

    // shabby FF generates empty lines on cursor selection that we need to filter out; see #925
    var selection = document.getSelection();
    var node = selection.anchorNode;

    // in case of GC, it works without this handler;
    // instead GC fails if this handler is active, because it still contains
    // the line number nodes with class 'ln' in the selection, although
    // they are flagged with 'user-select: none;' see https://issues.chromium.org/issues/41393366;
    // so in case of GC we don't want to do anything and bail out early in below code
    function selectionContainsLnClass(selection) {
      for (var i = 0; i < selection.rangeCount; i++) {
        var range = selection.getRangeAt(i);
        var fragment = range.cloneContents();
        if (fragment.querySelector('.ln') || fragment.querySelector('[id]')) {
          return true;
        }
      }
      return false;
    }

    if (!selectionContainsLnClass(selection)) {
      while (node) {
        // selection could start in a text node, so account for this as it
        // obviously does not support `classList`
        if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('highlight')) {
          // only do this if we are inside of a code highlight node;
          // now fix FFs selection by calculating the text ourself
          var text = selection.toString();
          ev.clipboardData.setData('text/plain', text);
          ev.preventDefault();
          break;
        }
        node = node.parentNode;
      }
    }
  });

  var preOnlyElements = document.querySelectorAll('pre:not(.mermaid) > :not(code), pre:not(.mermaid):not(:has(>*))');
  for (var i = 0; i < preOnlyElements.length; i++) {
    // move everything down one level so that it fits to the next selector
    // and we also get copy-to-clipboard for pre-only elements
    var pre = preOnlyElements[i];
    var div = document.createElement('div');
    div.classList.add('pre-only');
    while (pre.firstChild) {
      div.appendChild(pre.firstChild);
    }
    pre.appendChild(div, pre);
  }

  var codeElements = document.querySelectorAll('code, .pre-only');
  for (var i = 0; i < codeElements.length; i++) {
    var code = codeElements[i];
    var text = getCodeText(code);
    var inPre = code.parentNode.tagName.toLowerCase() == 'pre';
    var inTable = inPre && code.parentNode.parentNode.tagName.toLowerCase() == 'td' && code.parentNode.parentNode.classList.contains('lntd');
    // avoid copy-to-clipboard for highlight shortcode in table lineno mode
    var isFirstLineCell = inTable && code.parentNode.parentNode.parentNode.querySelector('td:first-child > pre > code') == code;
    var isBlock = inTable || inPre;
    var inHeading = false;
    var parent = code.parentNode;
    while (parent && parent !== document) {
      if (/^h[1-6]$/i.test(parent.tagName)) {
        inHeading = true;
        break;
      }
      parent = parent.parentNode;
    }

    if (!isFirstLineCell && (inPre || text.length > 5)) {
      code.classList.add('copy-to-clipboard-code');
      if (inPre) {
        code.classList.add('copy-to-clipboard');
        code.parentNode.classList.add('pre-code');
      } else {
        var clone = code.cloneNode(true);
        var span = document.createElement('span');
        span.classList.add('copy-to-clipboard');
        span.setAttribute('dir', 'auto');
        span.appendChild(clone);
        code.parentNode.replaceChild(span, code);
        code = clone;
      }
      var button = null;
      var insertElement = null;
      var wrapper = null;
      var actionbar = null;
      if (isBlock || (!disableInlineCopyToClipboard && !inHeading)) {
        button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('title', window.T_Copy_to_clipboard);
        button.setAttribute('aria-label', window.T_Copy_to_clipboard);

        if (isBlock) {
          // Wrap in actionbar structure for block buttons
          button.innerHTML = '<i class="fa-fw far fa-copy" aria-hidden="true"></i>';
          wrapper = document.createElement('span');
          wrapper.classList.add('btn', 'cstyle', 'block-copy-to-clipboard-button', 'action', 'noborder', 'notitle', 'interactive');
          wrapper.appendChild(button);
          actionbar = document.createElement('div');
          actionbar.className = 'actionbar';
          actionbar.appendChild(wrapper);
          insertElement = actionbar;
        } else {
          // Wrap in btn structure for inline buttons
          button.innerHTML = '<i class="fa-fw far fa-copy" aria-hidden="true"></i>';
          wrapper = document.createElement('span');
          wrapper.classList.add('btn', 'cstyle', 'inline-copy-to-clipboard-button', 'inline', 'notitle', 'interactive');
          wrapper.appendChild(button);
          insertElement = wrapper;
        }
      }
      if (inTable) {
        var table = code.parentNode.parentNode.parentNode.parentNode.parentNode;
        table.dataset.code = text;
        table.parentNode.insertBefore(insertElement, table.nextSibling);
      } else if (inPre) {
        var pre = code.parentNode;
        pre.dataset.code = text;
        var p = pre.parentNode;
        // html <pre><code> constructs and indented code blocks are missing the div
        while (p != document && (p.tagName.toLowerCase() != 'div' || !p.classList.contains('highlight'))) {
          p = p.parentNode;
        }
        if (p == document) {
          var clone = pre.cloneNode(true);
          var div = document.createElement('div');
          div.classList.add('highlight', 'actionbar-wrapper');
          if (enableBlockCodeWrap) {
            div.classList.add('wrap-code');
          }
          div.setAttribute('dir', 'auto');
          div.appendChild(clone);
          pre.parentNode.replaceChild(div, pre);
          pre = clone;
        }
        pre.parentNode.insertBefore(insertElement, pre.nextSibling);
      } else {
        code.classList.add('highlight');
        code.dataset.code = text;
        if (insertElement) {
          code.parentNode.insertBefore(insertElement, code.nextSibling);
        }
      }
    }
  }

  var buttons = document.querySelectorAll('.block-copy-to-clipboard-button button, .inline-copy-to-clipboard-button button');
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      // For block buttons, get the actionbar's previous sibling; for inline, use wrapper's previous sibling
      var codeElement = this.closest('.actionbar') ? this.closest('.actionbar').previousElementSibling : this.parentElement.previousElementSibling;
      if (!codeElement) {
        return;
      }
      var text = codeElement.dataset.code || '';
      writeTextToClipboard(text, window.T_Copied_to_clipboard);
    });
  });
}
