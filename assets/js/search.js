(function () {
  var elc = document.querySelector('#R-main');
  // the page's way up to the root of the site and of the server
  var pageConfig = document.querySelector('#R-search-page-config').dataset;
  var relBasePath = pageConfig.relBasePath;
  var relBaseUri = pageConfig.relBaseUri;

  function ready(fn) {
    if (document.readyState == 'complete') {
      fn();
    } else {
      document.addEventListener('DOMContentLoaded', fn);
    }
  }

  function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // of two words starting alike, a regex takes the one it is given first
  function longestFirst(words) {
    return words.slice().sort(function (a, b) {
      return b.length - a.length;
    });
  }

  // the words all results were found at, for marking them on the pages; the
  // engine may have found a word by another form than the one typed; a word
  // holding one of the words typed is marked by that already
  function rememberMarks(value, results) {
    if (!window.relearn.setSearchMarks) {
      return false;
    }
    // split like the page splits them for marking
    var typed = value
      .toLowerCase()
      .split(' ')
      .filter(function (word) {
        return word.trim() != '';
      });
    // once each, but as written, as lowercasing may change a letter into ones
    // a match ignoring case doesn't take for it, like the Turkish "İ"
    // without a prototype, as a word may be named like one of its members
    var marks = Object.create(null);
    results.forEach(function (item) {
      (item.marks || []).forEach(function (mark) {
        var key = mark.toLowerCase();
        if (
          !(key in marks) &&
          !typed.some(function (word) {
            return key.indexOf(word) >= 0;
          })
        ) {
          marks[key] = mark;
        }
      });
    });
    return window.relearn.setSearchMarks(value, Object.values(marks));
  }

  // the searchinput of the dedicated search page; its form may be copied into
  // the content, but only the search page lists results
  function getSearchinput() {
    return document.querySelector('#R-searchresults') && document.querySelector('.searchform input.search-by');
  }

  window.relearn = window.relearn || {};

  // the adapter tells it is ready by calling executeInitialSearch; until then a
  // search waits instead of answering, as the suggestions keep what they got
  var resolveSearchEngine;
  var searchEngineReady = new Promise(function (resolve) {
    resolveSearchEngine = resolve;
  });

  // the index may be large, so it is only loaded once a search is about to happen
  var isSearchEngineRequested = false;
  function requestSearchEngine() {
    if (isSearchEngineRequested || !window.relearn.search || !window.relearn.search.adapter) {
      return;
    }
    isSearchEngineRequested = true;
    // the adapters expect the index URL and its integrity as globals; our data block
    // is the same for every page, so it knows the index's path from the site's root
    // and we put the page's own way up there in front of it
    var config = JSON.parse(document.querySelector('#R-search-site-config').textContent);
    window.relearn.index_js_url = relBasePath + '/' + config.indexFile;
    window.relearn.index_js_integrity = config.indexIntegrity;
    window.relearn.search.adapter.init();
  }

  window.relearn.executeInitialSearch = function executeInitialSearch() {
    if (window.relearn.isSearchEngineReady) {
      resolveSearchEngine();
    }
    if (window.relearn.isSearchInterfaceReady && window.relearn.isSearchEngineReady) {
      var input = getSearchinput();
      if (!input) {
        return;
      }
      var value = input.value;
      executeSearch(value);
    }
  };

  window.relearn.executeTriggeredSearch = function executeTriggeredSearch() {
    var input = getSearchinput();
    if (!input) {
      return;
    }
    var value = input.value;

    // add a new entry to the history after the user
    // changed the term; this does not reload the page
    // but will add to the history and update the address bar URL
    var url = new URL(window.location);
    var oldValue = url.searchParams.get('search-by');
    if (value != oldValue) {
      var state = window.history.state || {};
      state = Object.assign({}, typeof state === 'object' ? state : {});
      url.searchParams.set('search-by', value);
      // with normal pages, this is handled by the 'pagehide' event, but this
      // doesn't fire in case of pushState, so we have to do the same thing
      // here, too; we only need a simplified version of transferScrollToHistory
      // as the scroll position can be directly taken from the content element;
      // it belongs to the entry we leave, not to the new one
      state.contentScrollTop = +elc.scrollTop;
      window.history.replaceState(state, '');
      delete state.contentScrollTop;
      state.search = url.toString();
      var scrollPositionKey = window.relearn.absBaseUri + '/scroll-position/' + document.querySelector('body').dataset.origin;
      window.history.pushState(state, '', url);
      window.sessionStorage.removeItem(scrollPositionKey);
    }

    executeSearch(value);
  };

  function executeHistorySearch(event) {
    // restart search if browsed through history
    if (event.state) {
      var state = window.history.state || {};
      state = Object.assign({}, typeof state === 'object' ? state : {});
      if (state.search) {
        var url = new URL(state.search);
        // the search page may have been opened without a term
        var search = url.searchParams.get('search-by') || '';

        // we have to insert the old search term into the inputs
        var inputs = document.querySelectorAll('input.search-by');
        inputs.forEach(function (e) {
          e.value = search;
          e.dispatchEvent(new Event('input'));
        });

        // recreate the last search results and eventually
        // restore the previous scrolling position
        executeSearch(search);
      }
    }
  }

  // the section of a page that matches best, as `id` and `text`; without an
  // `id`, it is the page itself, with the content before its first section
  function bestSection(item) {
    var page = item.page;
    var content = page.content || '';
    var words = ((item.matches || [])[0] || '').split(/\s+/).filter(Boolean);
    if (!page.sections || !page.sections.length || !words.length) {
      return null;
    }
    var starting = function (words) {
      return new RegExp('(?<![\\p{L}\\p{M}\\p{N}])(?:' + longestFirst(words).map(escapeRegex).join('|') + ')', 'giu');
    };
    // one regex per word typed; the ones the page doesn't hold as typed were
    // found by another form, so the words found stand in for them
    var missing = false;
    var res = words.reduce(function (res, word) {
      var re = starting([word]);
      var held = (page.title + ' ' + content).search(re) >= 0;
      missing = missing || !held;
      return held ? res.concat(re) : res;
    }, []);
    if (missing && item.marks && item.marks.length) {
      res.push(starting(item.marks));
    }
    if (!res.length) {
      return null;
    }
    // the index counts characters, a string of JavaScript counts those beyond
    // the basic plane, like emojis, twice
    var chars = /[\uD800-\uDFFF]/.test(content) ? Array.from(content) : null;
    var text = function (start, end) {
      return chars ? chars.slice(start, end).join('') : content.slice(start, end);
    };
    var count = function (re, s) {
      return (s.match(re) || []).length;
    };
    var best = null;
    [{ title: page.title, start: 0 }].concat(page.sections).forEach(function (section, i, all) {
      var body = text(section.start, i + 1 < all.length ? all[i + 1].start : undefined);
      var inTitle = 0;
      var score = res.reduce(function (score, re) {
        var titled = count(re, section.title);
        inTitle += titled;
        // a section doesn't need to repeat what the title of its page says
        return score + (titled ? 10 : count(re, page.title) ? 8 : 0) + Math.min(count(re, body), 5) / 2;
      }, 0);
      // a title of nothing but the words is what was asked for
      score += (5 * Math.min(inTitle, res.length)) / Math.max(section.title.split(/\s+/).length, res.length);
      if (!best || score > best.score) {
        best = { id: section.id, text: body, score: score };
      }
    });
    return best;
  }

  // splits a text into its words, also in languages without spaces between them
  var segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });

  // the content around the words found, or nothing if none of them is in there
  function excerpt(item, content) {
    // the index template of a site may leave it out
    content = content || '';
    var matches = item.matches || [];
    var marks = item.marks || [];
    var find = function (words, bordered) {
      words = words.filter(Boolean);
      if (!words.length) {
        return null;
      }
      var pattern = '(?:' + longestFirst(words).map(escapeRegex).join('|') + ')';
      if (bordered) {
        // each as a word of its own; \b only knows the letters of English, so the
        // letters of all scripts are looked at instead
        pattern = '(?<![\\p{L}\\p{M}\\p{N}])' + pattern + '(?![\\p{L}\\p{M}\\p{N}])';
      }
      return content.match(new RegExp(pattern, 'iu'));
    };
    // the term as typed first, so a term of several words is shown where they
    // stand together, then the words as they are written in the content; languages
    // without spaces between their words have no border to a word; the further
    // matches come last, as they may be forms of a word only the engine knows, or
    // a whole paragraph without spaces
    var typed = matches.slice(0, 1);
    var match = find(typed, true) || find(marks, true) || find(marks, false) || find(matches.slice(1), true) || find(typed, false);
    if (!match) {
      return '';
    }
    // two words to each side of it; only the text nearby is split into words
    var numContextWords = 2;
    var reach = 100;
    var start = match.index;
    var end = start + match[0].length;
    var from = Math.max(start - reach, 0);
    Array.from(segmenter.segment(content.slice(from, start)))
      .filter(function (segment) {
        return segment.isWordLike;
      })
      .slice(-numContextWords)
      .slice(0, 1)
      .forEach(function (segment) {
        start = from + segment.index;
      });
    Array.from(segmenter.segment(content.slice(end, end + reach)))
      .filter(function (segment) {
        return segment.isWordLike;
      })
      .slice(0, numContextWords)
      .slice(-1)
      .forEach(function (segment) {
        end += segment.index + segment.segment.length;
      });
    return content.slice(start, end).replace(/\s+/g, ' ');
  }

  function renderItem(item) {
    var page = item.page;
    var section = bestSection(item);
    // the excerpt is taken from where the result leads to, if the words are there
    var contents = section ? [section.text, page.content] : [page.content];
    var context = contents.reduce(function (context, content) {
      return context || excerpt(item, content);
    }, '');
    var divsuggestion = document.createElement('a');
    divsuggestion.className = 'autocomplete-suggestion';
    divsuggestion.setAttribute('href', relBaseUri + page.uri + (section && section.id ? '#' + section.id : ''));
    var divlink = document.createElement('span');
    divlink.className = 'link';
    divlink.innerText = page.title;
    var divtitle = document.createElement('div');
    divtitle.className = 'title';
    // the mark in front of the title is decoration
    var spanmark = document.createElement('span');
    spanmark.setAttribute('aria-hidden', 'true');
    spanmark.innerText = '» ';
    divtitle.appendChild(spanmark);
    divtitle.appendChild(divlink);
    divsuggestion.appendChild(divtitle);
    var divbreadcrumb = document.createElement('div');
    divbreadcrumb.className = 'breadcrumbs';
    divbreadcrumb.innerText = page.breadcrumb || '';
    divsuggestion.appendChild(divbreadcrumb);
    if (context) {
      var divcontext = document.createElement('div');
      divcontext.className = 'context';
      divcontext.innerText = context;
      divsuggestion.appendChild(divcontext);
    }
    return divsuggestion;
  }

  function resolvePlaceholders(s, args) {
    var args = args || [];
    // use replace to iterate over the string
    // select the match and check if the related argument is present
    // if yes, replace the match with the argument
    return s.replace(/{([0-9]+)}/g, function (match, index) {
      // check if the argument is present
      return typeof args[index] == 'undefined' ? match : args[index];
    });
  }

  // what a search found
  function resultHint(value, results) {
    if (!results.length) {
      return resolvePlaceholders(window.T_No_results_found, [value]);
    }
    return resolvePlaceholders(window.T_N_results_found, [value, results.length]);
  }

  // the term a typo was most likely meant as, if the adapter knows; it is only
  // offered, as the reader may have meant what was typed
  function suggestionFor(value) {
    var adapter = window.relearn.search.adapter;
    return (adapter.suggest && adapter.suggest(value)) || null;
  }

  function renderSuggestion(suggestion, url) {
    var link = document.createElement('a');
    if (url) {
      url = new URL(url);
      url.searchParams.set('search-by', suggestion);
      link.setAttribute('href', url.toString());
    }
    link.innerText = resolvePlaceholders(window.T_Did_you_mean, [suggestion]);
    return link;
  }

  // a search box suggests the best pages only, and leads to the search page
  // for all of them
  var maxSuggestions = 10;

  // Chinese, Japanese and Korean write many words with two characters, other
  // scripts need a third letter before suggestions make sense
  var shortWords = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
  function tooShort(term) {
    return term.trim().length < (shortWords.test(term) ? 2 : 3);
  }

  function renderMore(item) {
    var more = document.createElement('a');
    more.className = 'autocomplete-suggestion autocomplete-more';
    more.setAttribute('href', item.href);
    more.innerText = item.text;
    return more;
  }

  // chosen, it is searched for in the box
  function renderMeant(item) {
    var meant = renderSuggestion(item.meant, item.page);
    meant.className = 'autocomplete-suggestion autocomplete-meant';
    meant.setAttribute('data-search-by', item.meant);
    return meant;
  }

  // how many suggestions there are is told without having to look at them
  function initStatus(list) {
    var status = document.createElement('div');
    status.className = 'a11y-only';
    status.setAttribute('role', 'status');
    list.insertAdjacentElement('afterend', status);
    return status;
  }

  // how many searches were started on the search page
  var searches = 0;

  function executeSearch(value) {
    var current = ++searches;
    var input = getSearchinput();

    var results = document.querySelector('#R-searchresults');
    var hint = document.querySelector('.searchhint');
    hint.innerText = '';
    results.textContent = '';
    // the print version searches for the term it is given with its URL
    var print = document.querySelector('.topbar-button-print a');
    if (print) {
      var printUrl = new URL(print.href);
      printUrl.searchParams.delete('search-by');
      if (value.length) {
        printUrl.searchParams.set('search-by', value);
      }
      print.href = printUrl;
    }
    (async function () {
      requestSearchEngine();
      await searchEngineReady;
      var a = await window.relearn.search.adapter.search(value);
      if (current != searches) {
        // a newer search lists its own results
        return;
      }
      if (value.length) {
        hint.innerText = resultHint(value, a);
        var suggestion = suggestionFor(value);
        if (suggestion) {
          hint.innerText += ' – ';
          hint.appendChild(renderSuggestion(suggestion, window.location));
        }
      }
      if (a.length) {
        a.forEach(function (item) {
          results.appendChild(renderItem(item));
        });
        // new marks mark the page again, the results included
        if (!rememberMarks(value, a)) {
          window.relearn.markSearch();
        }
      }
      // the index may take a while, and the reader may be typing elsewhere by
      // now, like in the search box of the menu
      var active = document.activeElement;
      if (!active || active.form == input.form || !active.matches('input, textarea, select')) {
        input.focus();
      }

      // if we are initiating search because of a browser history
      // operation, we have to restore the scrolling postion the
      // user previously has used; if this search isn't initiated
      // by a browser history operation, it simply does nothing
      var state = window.history.state || {};
      state = Object.assign({}, typeof state === 'object' ? state : {});
      if (Object.hasOwn(state, 'contentScrollTop')) {
        window.setTimeout(function () {
          elc.scrollTop = +state.contentScrollTop;
        }, 10);
        return;
      }
    })();
  }

  function initSearchAfterLoad() {
    if (!window.relearn.search || !window.relearn.search.adapter) {
      return;
    }

    var input = getSearchinput();
    if (input) {
      // the search page is there to show results, so it needs the index right away
      requestSearchEngine();
      var state = window.history.state || {};
      state = Object.assign({}, typeof state === 'object' ? state : {});
      state.search = window.location.toString();
      window.history.replaceState(state, '');
    }

    // each search box gets its own suggestions and its own status
    document.querySelectorAll('.searchbox input.search-by').forEach(function (box) {
      // a reader putting the focus into the box is about to search, so the index
      // has its head start while the term is still typed
      box.addEventListener('focus', requestSearchEngine, { once: true });
      var status = null;
      // what was found for each term, as the box keeps the suggestions of a term
      // typed before; without a prototype, as a term may be named like one of
      // its members
      var hints = Object.create(null);
      // the search page the box leads to, if there is one
      var page = box.form && box.form.getAttribute('action') ? box.form.action : null;
      new autoComplete({
        /* selector for the search box element */
        selectorToInsert: 'search:has(.searchbox)',
        selector: box,
        minChars: 2,
        /* source is the callback to perform the search */
        source: async function (term, response) {
          if (tooShort(term)) {
            response([]);
            return;
          }
          requestSearchEngine();
          await searchEngineReady;
          let a = await window.relearn.search.adapter.search(term);
          hints[term] = resultHint(term, a);
          var shown = a;
          if (page && a.length > maxSuggestions) {
            var url = new URL(page);
            url.searchParams.set('search-by', term);
            shown = a.slice(0, maxSuggestions).concat({ more: true, href: url.toString(), text: hints[term] });
          }
          var suggestion = suggestionFor(term);
          if (suggestion) {
            shown = [{ meant: suggestion, page: page }].concat(shown);
            hints[term] += ' ' + resolvePlaceholders(window.T_Did_you_mean, [suggestion]);
          }
          response(shown);
          rememberMarks(term, a);
        },
        /* onUpdate callback fires when the suggestions of the term in the box are shown, or there are none */
        onUpdate: function (term) {
          if (status) {
            status.innerText = hints[term] || '';
          }
        },
        /* renderItem displays individual search results */
        renderItem: function (item, _term) {
          return (item.meant ? renderMeant(item) : item.more ? renderMore(item) : renderItem(item)).outerHTML;
        },
        /* onSelect callback fires when a search suggestion is chosen */
        onSelect: function (e, term, item) {
          e.preventDefault();
          var meant = item.getAttribute('data-search-by');
          if (meant) {
            box.value = meant;
            box.dispatchEvent(new Event('input'));
            // once the list of the term typed is closed
            setTimeout(box.focusHandler, 50, {});
            return;
          }
          location.href = item.getAttribute('href');
        },
      });
      if (box.sc) {
        status = initStatus(box.sc);
      }
    });
  }

  function initSearch() {
    window.addEventListener('popstate', executeHistorySearch);

    var input = getSearchinput();
    if (input) {
      // search in place instead of reloading the page with the term in its URL
      input.form.addEventListener('submit', function (event) {
        event.preventDefault();
        window.relearn.executeTriggeredSearch();
      });
      input.addEventListener('keydown', function (event) {
        // if we are pressing ESC in the searchinput our focus will
        // be stolen by the other event handlers, so we have to refocus
        // here after a short while
        if (event.key == 'Escape') {
          setTimeout(function () {
            input.focus();
          }, 0);
        }
      });
    }
    ready(initSearchAfterLoad);
  }

  initSearch();
})();
