// transitions that would play long after what caused them

// ends every running transition at once, so the page shows its final state right away;
// asking for the animations brings the styles up to date first, so the transitions a
// change just started are among them
export function finishTransitions() {
  document.getAnimations().forEach(function (animation) {
    if (animation instanceof CSSTransition) {
      animation.finish();
    }
  });
}

export function init() {
  // a hidden page is not drawn, so what changed meanwhile - the window resized, say -
  // only starts its transitions once the page is shown again, long after the reader
  // caused it. the resize event and what it sets off are part of that first drawing,
  // before the frame callbacks run, so that is where we finish the transitions
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState != 'visible') {
      return;
    }
    window.requestAnimationFrame(finishTransitions);
  });
}
