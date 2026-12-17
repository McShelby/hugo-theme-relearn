// the position of the menu
// shows the active entry in the middle of the menu; we move the menu ourselves:
// `scrollIntoView` also makes the entry the point the tab key starts from, which
// would lead past the skip link
export function centerActiveMenuEntry() {
  var e = document.querySelector('#R-content-wrapper li.active a');
  if (e) {
    var wrapper = document.querySelector('#R-content-wrapper');
    var port = wrapper.getBoundingClientRect();
    var box = e.getBoundingClientRect();
    wrapper.scrollTop += box.top - port.top - (port.height - box.height) / 2;
  }
}

export function init() {
  // read by theme-defer
  window.relearn.centerActiveMenuEntry = centerActiveMenuEntry;
}
