// expanders

import { CONTENT_SHOWN, holdInPlace, notify } from './core.js';

export function handleExpanders() {
  // opening an expander closes the open one of its group; if that sits above, the
  // pressed label moves with every step it rolls in. the expander only changes
  // after the click is through, so we look at it with the next frame
  document.addEventListener('click', function (event) {
    var label = event.target.closest('details.expand[name] > summary');
    if (!label) {
      return;
    }
    // the browser does not tell of the transition of the disclosed content, so we
    // take the time it is given by the stylesheet; without one the label is put
    // back just once
    var duration = getComputedStyle(label.parentNode, '::details-content')
      .transitionDuration.split(',')
      .reduce(function (max, duration) {
        return Math.max(max, parseFloat(duration) * 1000 || 0);
      }, 0);
    var end = 0;
    var holdLabel = holdInPlace(label, function () {
      // a frame may be late, so there is some time to spare
      end = end || performance.now() + duration + 50;
      return performance.now() < end;
    });
    requestAnimationFrame(holdLabel);
  });
}

export function initDetails() {
  // the content of a closed expander is shown once it opens; the event does not
  // bubble, so it is caught on its way down
  document.addEventListener(
    'toggle',
    function (event) {
      event.target.matches('details[open]') && notify(CONTENT_SHOWN);
    },
    true
  );
}
