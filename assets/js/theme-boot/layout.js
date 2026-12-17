// the layout of the page by the scrollbars and the width of the browser
export function init() {
  // the browsers scrollbar style has to be known before the first paint; measuring it
  // in theme-defer would leave the menu with a space taking scrollbar - clipping its
  // border and the active entry - for as long as the scripts loaded before it take to run
  var scrollbarSize = (function () {
    // https://davidwalsh.name/detect-scrollbar-width; we run in the head, so there is no body yet
    var scrollDiv = document.createElement('div');
    scrollDiv.className = 'scrollbar-measure';
    var parent = document.body || document.documentElement;
    parent.appendChild(scrollDiv);
    var size = scrollDiv.offsetWidth - scrollDiv.clientWidth;
    parent.removeChild(scrollDiv);
    return size;
  })();
  if (scrollbarSize) {
    // classic scrollbars take away space, overlay scrollbars - measuring zero - don't;
    // only in the first case the menu has to draw its scrollbar itself
    document.documentElement.classList.add('classic-scrollbars');
  }

  // the layout switches at the widths of the sidebar; stylesheets and scripts take
  // these classes instead of media queries of their own, so all agree on the width
  // and the layout is right with the first paint. once the classes are up to date, a
  // change is announced; it carries no data, as anyone who missed it reads the classes
  // the print version of a page behaves like paper, which only gets narrower and
  // has no layouts of its own for that
  if (document.documentElement.dataset.rOutputFormat == 'print') {
    return;
  }
  var widths = {
    s: '(width < 48rem)',
    m: '(48rem <= width < 60rem)',
    l: '(60rem <= width)',
  };
  Object.keys(widths).forEach(function (width) {
    var mq = window.matchMedia(widths[width]);
    var setWidth = function () {
      document.documentElement.classList.toggle('menu-' + width + '-width', mq.matches);
    };
    setWidth();
    mq.addEventListener('change', function () {
      setWidth();
      document.dispatchEvent(new CustomEvent('themeWidthChanged'));
    });
  });
}
