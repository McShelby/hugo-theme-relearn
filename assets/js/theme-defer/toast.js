// the short notes telling what was just done, like a copied text

// Toast notification system
export function showToast(message) {
  if (!message) return;

  var container = document.querySelector('#toast-container');
  if (!container) return;

  var toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;

  container.appendChild(toast);

  setTimeout(function () {
    toast.classList.add('toast-hiding');
    setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300); // Match the fade-out animation duration
  }, 2000);
}

export function initToast() {
  // in the top layer the toasts show above an enlarged graph or image too; the
  // container is shown for good, as a live region only tells of what changes
  // once it is in the page. showing it waits for the first frame to be drawn, as
  // until then it would force the layout of the whole page
  var container = document.querySelector('#toast-container');
  container &&
    requestAnimationFrame(function () {
      setTimeout(function () {
        container.showPopover();
      });
    });
}
