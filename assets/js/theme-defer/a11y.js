// what assistive technology needs beyond what the HTML tells it

import { T } from './core.js';

export function initOverflowTitle() {
  // truncation depends on the current width, so decide on each hover whether the tooltip is needed
  document.addEventListener('pointerover', function (event) {
    var e = event.target.closest('[data-overflow-title]');
    if (!e) {
      return;
    }
    if (e.scrollWidth > e.clientWidth) {
      e.setAttribute('title', e.dataset.overflowTitle);
    } else {
      e.removeAttribute('title');
    }
  });
}

// an icon written by the author, like the one of a menu entry, comes as it is;
// it is decoration unless it says otherwise, so assistive technology skips it
export function initIcons() {
  document.querySelectorAll('i[class*="fa-"]:not([aria-hidden]):not([aria-label]):not([role]):not([title])').forEach(function (e) {
    e.setAttribute('aria-hidden', 'true');
  });
}

export function initEdits() {
  // a screen reader doesn't tell where inserted or deleted text starts and
  // ends, so the stylesheet writes it around the text; being the same for
  // all languages, it gets the texts from here
  var texts = {
    '--ins-start-text': T.Inserted_text_start,
    '--ins-end-text': T.Inserted_text_end,
    '--del-start-text': T.Deleted_text_start,
    '--del-end-text': T.Deleted_text_end,
  };
  Object.keys(texts).forEach(function (name) {
    document.documentElement.style.setProperty(name, JSON.stringify(' ' + texts[name] + ' '));
  });
}
