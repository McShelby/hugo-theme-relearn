// the stylesheets that must not hold the first paint
export function init() {
  // stylesheets marked `R-async-style` are fetched for print media so they do not hold
  // the first paint; once one is there we apply it everywhere. it may have arrived
  // before we run - its `sheet` is set then and no `load` event will follow - and as we
  // check and listen in the same task, it can not slip in between
  document.querySelectorAll('link.R-async-style').forEach(function (link) {
    var apply = function () {
      link.media = 'all';
    };
    if (link.sheet) {
      apply();
    } else {
      link.addEventListener('load', apply, { once: true });
    }
  });
}
