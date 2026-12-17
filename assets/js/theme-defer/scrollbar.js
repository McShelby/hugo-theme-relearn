// scrolling the menu, the content and the flyouts by keys, and the scrollbar
// of the menu

import { LINE_SCROLL, SCROLL_KEYS, elc, formelements, hovernone, isPrint, reducedmotion } from './core.js';
import { toggleTopbarFlyoutEvent } from './overlay.js';

// === classic scrollbar quirks ===============================================
// the only JavaScript part of what the `classic scrollbar quirks` block in
// theme.css describes; it goes away together with that block and the
// `#R-scrollbar` markup in menu.html once no supported browser reports a space
// taking scrollbar anymore
function initMenuThumb(elm) {
  // a space taking scrollbar would clip away the menu border and the active entry
  // bleeding into the content area; if the browser gives us overlay scrollbars it
  // draws them itself, otherwise we draw our own and leave the scrolling to it
  if (!document.documentElement.classList.contains('classic-scrollbars')) {
    return;
  }

  var rail = document.querySelector('#R-scrollbar');
  var thumb = document.querySelector('#R-scrollbar-thumb');
  if (!elm || !rail || !thumb) {
    return;
  }

  var scrolling;
  var ticking = false;
  // the menus geometry only changes when something is resized, so remember it
  // instead of forcing a layout on every scroll event
  var scrollport = 0;
  var scrollable = 0;
  var size = 0;

  function measure() {
    scrollport = elm.clientHeight;
    scrollable = elm.scrollHeight - scrollport;
    rail.classList.toggle('scrollable', scrollable > 0);
    if (scrollable <= 0) {
      return;
    }
    // the rail covers the menus scrollport
    rail.style.setProperty('--INTERNAL-SCROLLBAR-height', '' + scrollport + 'px');
    // enforce a minimum size, so the thumb stays grabbable in long menus, but
    // never the whole rail, as that would leave it nothing to travel
    size = Math.max(scrollport / elm.scrollHeight, Math.min(0.9, 20 / scrollport));
    thumb.style.setProperty('--INTERNAL-SCROLLBAR-THUMB-size', size);
  }

  function position() {
    if (scrollable <= 0) {
      return;
    }
    thumb.style.setProperty('--INTERNAL-SCROLLBAR-THUMB-position', (elm.scrollTop / scrollable) * (1 - size));
  }

  elm.addEventListener(
    'scroll',
    function () {
      // however many scroll events the browser fires, the thumb only has to be
      // drawn once per frame
      if (ticking) {
        return;
      }
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        position();
        if (!hovernone.matches) {
          // only where there is no mouse does scrolling reveal us; with one, hover
          // and focus do it and the stylesheet has no rule for the class at all
          return;
        }
        rail.classList.add('scrolling');
        clearTimeout(scrolling);
        scrolling = setTimeout(function () {
          rail.classList.remove('scrolling');
        }, 1000);
      });
    },
    { passive: true }
  );
  // the menu changes its height if sections are expanded/collapsed or if the
  // window is resized; a resize observer already runs after layout, so we can
  // measure right away
  var observer = new ResizeObserver(function () {
    measure();
    position();
  });
  observer.observe(elm);
  Array.from(elm.children).forEach(function (e) {
    if (e != rail) {
      observer.observe(e);
    }
  });

  // a browsers scrollbar only reacts to the primary button, so a right click
  // reaches the context menu instead of scrolling us away; a second finger must
  // not take over a gesture the first one is already doing
  function isPrimaryButton(event) {
    return event.button == 0 && event.isPrimary;
  }

  rail.addEventListener('pointerdown', function (event) {
    if (event.target != rail) {
      // the thumb drags itself
      return;
    }
    if (!isPrimaryButton(event)) {
      return;
    }
    // scroll by a page towards the click, like a browsers scrollbar does
    var rect = thumb.getBoundingClientRect();
    var reduced = reducedmotion.matches;
    elm.scrollBy({ top: event.clientY < rect.top ? -elm.clientHeight : elm.clientHeight, behavior: reduced ? 'auto' : 'smooth' });
    event.preventDefault();
  });

  thumb.addEventListener('pointerdown', function (event) {
    if (!isPrimaryButton(event)) {
      return;
    }
    var pointerId = event.pointerId;
    var startY = event.clientY;
    var startTop = elm.scrollTop;
    // none of this changes while we are being dragged, so don't make the
    // browser lay out the menu again for every pointer move
    var track = elm.clientHeight - thumb.offsetHeight;
    var range = elm.scrollHeight - elm.clientHeight;
    function move(e) {
      if (e.pointerId != pointerId) {
        return;
      }
      if (track > 0) {
        elm.scrollTop = startTop + ((e.clientY - startY) * range) / track;
      }
    }
    function end(e) {
      if (e.pointerId != pointerId) {
        return;
      }
      thumb.classList.remove('dragging');
      thumb.removeEventListener('pointermove', move);
      thumb.removeEventListener('pointerup', end);
      thumb.removeEventListener('pointercancel', end);
      // our capture can also be lost without a pointerup reaching us; without
      // this the drag would stay alive and hovering the thumb would scroll us
      thumb.removeEventListener('lostpointercapture', end);
    }
    thumb.classList.add('dragging');
    thumb.setPointerCapture(pointerId);
    thumb.addEventListener('pointermove', move);
    thumb.addEventListener('pointerup', end);
    thumb.addEventListener('pointercancel', end);
    thumb.addEventListener('lostpointercapture', end);
    // don't start a text selection while dragging
    event.preventDefault();
  });

  // not redundant to the observer above: it only reports while we are rendered
  measure();
  position();
}
// === end of classic scrollbar quirks ========================================

export function initMenuScrollbar() {
  if (isPrint) {
    return;
  }

  var elm = document.querySelector('#R-content-wrapper');

  document.addEventListener('keydown', function (event) {
    // a browser only scrolls the container that holds the focus; the page
    // itself never scrolls, so without our help these keys do nothing as long
    // as the focus is anywhere else, namely right after the page was loaded
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || !SCROLL_KEYS.includes(event.key)) {
      return;
    }
    if (event.target.matches('select, option, textarea, input:not([type="checkbox"])')) {
      // these need the keys for themselves; the list of a select drawn by us
      // gives the focus to its options
      return;
    }
    if (event.target.matches('[role="tab"]') && (event.key == 'Home' || event.key == 'End')) {
      // in a list of tabs these lead to its first and last tab
      return;
    }

    var elt = document.querySelector('.topbar-button.topbar-flyout .topbar-content-wrapper');
    var scroller = (elm && elm.contains(event.target) && elm) || (elt && elt.contains(event.target) && elt) || (elc && elc.contains(event.target) && elc);
    var focused = !!scroller;
    if (!scroller) {
      if (event.target.matches(formelements)) {
        return;
      }
      // the focus is in none of our scroll containers, so we scroll the one
      // the user expects: the hovered one, else the one of an open flyout,
      // else the content
      var b = document.querySelector('body');
      scroller = (elt && elt.matches(':hover') && elt) || (elm && elm.matches(':hover') && elm) || (elc && elc.matches(':hover') && elc) || (b.matches('.topbar-flyout') && elt) || (b.matches('.sidebar-flyout') && elm) || elc;
    }

    // browsers disagree on whether they scroll the focused container
    // themselves, so we always do it ourselves
    var by = 0;
    if (event.key == 'ArrowUp') {
      by = -LINE_SCROLL;
    } else if (event.key == 'ArrowDown') {
      by = LINE_SCROLL;
    } else if (event.key == 'PageUp') {
      by = -scroller.clientHeight;
    } else if (event.key == 'PageDown' || (event.key == ' ' && !focused)) {
      // inside of a container the space key belongs to the focused element
      by = scroller.clientHeight;
    } else if (event.key == 'Home') {
      by = -scroller.scrollHeight;
    } else if (event.key == 'End') {
      by = scroller.scrollHeight;
    }
    if (by) {
      // left/right stay untouched, they page to the prev/next article
      scroller.scrollBy({ top: by });
      event.preventDefault();
    }
  });
  document.querySelectorAll('.topbar-button .topbar-content-wrapper').forEach(function (e) {
    e.addEventListener('click', toggleTopbarFlyoutEvent);
  });

  initMenuThumb(elm);
}
