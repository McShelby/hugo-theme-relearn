// the index of the theme's own adapters; it is a script instead of data, as only that
// loads for a page opened from the file system

export function loadIndex() {
  // the block is the same for every page, so it knows the path of the index from the
  // site's root and we put the page's own way up there in front of it
  var config = JSON.parse(document.querySelector('#R-search-site-config').textContent);
  var relBasePath = document.querySelector('#R-search-page-config').dataset.relBasePath;
  return new Promise(function (resolve, reject) {
    var js = document.createElement('script');
    js.src = relBasePath + '/' + config.indexFile;
    if (config.indexIntegrity) {
      js.integrity = config.indexIntegrity;
    }
    js.setAttribute('async', '');
    js.addEventListener('load', function () {
      resolve(relearn_searchindex);
    });
    js.addEventListener('error', function () {
      reject(new Error('the index could not be loaded'));
    });
    document.head.appendChild(js);
  });
}
