/*

# Adapter Interface

The search adapter needs to provide the following functions that are called from search.js

## init()

Initialize the search engine and the search index; called once, not before a
search is about to happen

### Parameters

none

### Returns

none

### Remarks

Once successfully completed, needs to call

	````
    window.relearn.isSearchEngineReady = true;
    window.relearn.executeInitialSearch();
	````

## search()

Performs the search and returs found results.

### Parameters

term: string // the search term that was typed in by the user

### Returns

Must return an array of found pages, sorted with the most relevant page first.

Each array item needs the following layout:

````
{
    index: string, // optional, id of the page in the search index
    score: number, // optional, how well the page matches; higher is better, and only comparable between results of the same search
    matches: string[], // optional, array of found terms; will be used to show an excerpt of the content positioned at the term
    page: {
        breadcrumb: string,
        title: string,
        uri: string,
        content: string,
        tags: string[]
    }
}
````
*/

(function () {
  let lunrIndex, pagesIndex;

  function init() {
    var contentLangs = window.relearn.search.config.contentLangs;

    function initIndex(index) {
      if (!window.lunr) {
        return;
      }
      pagesIndex = index;
      // Set up Lunr by declaring the fields we use
      // Also provide their boost level for the ranking
      lunrIndex = lunr(function () {
        this.use(lunr.multiLanguage.apply(null, contentLangs));
        this.ref('index');
        this.field('title', {
          boost: 15,
        });
        this.field('tags', {
          boost: 10,
        });
        this.field('content', {
          boost: 5,
        });

        this.pipeline.remove(lunr.stemmer);
        this.searchPipeline.remove(lunr.stemmer);

        // Feed Lunr with each file and let index them
        pagesIndex.forEach(function (page, idx) {
          page.index = idx;
          this.add(page);
        }, this);
      });

      window.relearn.isSearchEngineReady = true;
      window.relearn.executeInitialSearch();
    }

    if (window.relearn.index_js_url) {
      var js = document.createElement('script');
      js.src = window.relearn.index_js_url;
      if (window.relearn.index_js_integrity) {
        js.integrity = window.relearn.index_js_integrity;
      }
      js.setAttribute('async', '');
      js.addEventListener('load', function () {
        initIndex(relearn_searchindex);
      });
      js.addEventListener('error', function (e) {
        console.error('Error getting Hugo index file');
      });
      document.head.appendChild(js);
    }
  }

  function search(term) {
    function searchPatterns(word) {
      // for short words high amounts of typos doesn't make sense
      // for long words we allow less typos because this largely increases search time
      var typos = [
        { len: -1, typos: 1 },
        { len: 60, typos: 2 },
        { len: 40, typos: 3 },
        { len: 20, typos: 4 },
        { len: 16, typos: 3 },
        { len: 12, typos: 2 },
        { len: 8, typos: 1 },
        { len: 4, typos: 0 },
      ];
      var patterns = [word + '^100', word + '*^10', '*' + word + '^10'];
      // typos are only of interest for a word that isn't found as written;
      // otherwise similar words bury the hits that were asked for
      if (!lunrIndex.search(patterns.join(' ')).length) {
        patterns.push(
          word +
            '~' +
            typos.reduce(function (a, c, i) {
              return word.length < c.len ? c : a;
            }).typos +
            '^1'
        );
      }
      return patterns;
    }

    // Find the item in our index corresponding to the Lunr one to have more info
    // Remove Lunr special search characters: https://lunrjs.com/guides/searching.html
    if (!window.lunr || !lunrIndex) {
      return [];
    }
    term = term.replace(/[*:^~+-]/g, ' ');
    var searchTerm = lunr
      .tokenizer(term)
      .reduce(function (a, token) {
        return a.concat(searchPatterns(token.str));
      }, [])
      .join(' ');
    return !searchTerm || !lunrIndex
      ? []
      : lunrIndex.search(searchTerm).map(function (result) {
          return { index: result.ref, score: result.score, matches: [term, ...Object.keys(result.matchData.metadata)], page: pagesIndex[result.ref] };
        });
  }

  window.relearn = window.relearn ?? {};
  window.relearn.search = window.relearn.search ?? {};
  window.relearn.search.adapter = { init, search };
})();
