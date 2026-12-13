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
    marks: string[], // optional, the words found in the page's title and content, as they are written there; used to mark the words on the pages, and for the excerpt where the term itself isn't found as a word
    corrected: string, // optional, the term as it was searched for, if some of its words were found nowhere and replaced by the words they were most likely meant as
    page: {
        breadcrumb: string,
        title: string,
        uri: string,
        content: string,
        tags: string[],
        sections: { id: string, title: string, start: number }[] // optional, the headings of the page and where they start in the content, counted in characters; used to lead to the best matching one
    }
}
````
*/

(function () {
  // searchSetup holds what a search term runs through: the tokenizer of the
  // index, all steps of the search, and those for a wildcard term
  let lunrIndex, pagesIndex, searchSetup;

  // Lunr warns about every function added to a pipeline it doesn't know by a
  // label, and not every language file registers all of its own
  function register(fn, label) {
    if (!fn.label) {
      lunr.Pipeline.registerFunction(fn, label);
    }
    return fn;
  }

  // languages whose readers often type words without their accents, but whose
  // language file doesn't fold them in its pipelines before lunr-languages 2.0;
  // to be removed with that version
  var foldedLangs = ['es', 'hu', 'it', 'pl', 'pt', 'ro', 'tr'];

  // stands in for the folding a language file lacks: adds a copy without
  // accents of every word with accents to the index, so a term typed without
  // them finds the word; the word itself stays, as the stemmer needs its accents
  // to find its stem; composed again, so scripts that decompose without accents,
  // like Hangul, come out as they went in
  function foldAccents(token) {
    var word = token.toString();
    var folded = word
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .normalize('NFC')
      // letters of their own in Unicode, but typed without their mark as well
      .replace(/ł/g, 'l')
      .replace(/ı/g, 'i');
    return folded == word
      ? token
      : [
          token,
          token.clone(function () {
            return folded;
          }),
        ];
  }

  // what the file of a language sets up: its letters, its tokenizer and its
  // steps; lunr.multiLanguage of lunr-languages would only take trimmer,
  // stopword filter and stemmer by name and drop everything else, so we read
  // them from the language's own setup and combine the languages ourselves
  function languageSteps(lang) {
    var steps = { stopwords: [], index: [], search: [], stemmers: [] };
    if (lang == 'en') {
      // English is built into Lunr and has no file of its own
      steps.letters = '\\w';
      steps.stopwords.push(lunr.stopWordFilter);
      steps.stemmers.push(lunr.stemmer);
      return steps;
    }
    var plugin = lunr[lang];
    steps.letters = plugin.wordCharacters;
    // languages without spaces between their words, like Japanese
    steps.tokenizer = typeof plugin.tokenizer == 'function' ? plugin.tokenizer : null;
    // the plugin sets up a stand-in that only collects what it adds, as a
    // pipeline of Lunr warns about every function the language file didn't
    // register, and has no accessor for its functions
    var collector = function () {
      var fns = [];
      return {
        fns: fns,
        reset: function () {
          fns.length = 0;
        },
        add: function () {
          fns.push.apply(fns, arguments);
        },
      };
    };
    var setup = { pipeline: collector(), searchPipeline: collector() };
    plugin.call(setup);
    ['index', 'search'].forEach(function (kind) {
      var fns = kind == 'index' ? setup.pipeline.fns : setup.searchPipeline.fns;
      fns.forEach(function (fn, i) {
        // before it is added to a pipeline, which would warn
        register(fn, 'relearn-' + lang + '-' + kind + '-' + i);
        if (fn === plugin.trimmer) {
          // replaced by the trimmer shared by all content languages
        } else if (fn === plugin.stopWordFilter) {
          // filtering what is searched for finds nothing more
          kind == 'index' && steps.stopwords.push(fn);
        } else if (fn === plugin.stemmer) {
          // the search takes the stemmers of the index, as a stem the index
          // holds can only be found by a stemmed term
          kind == 'index' && steps.stemmers.push(fn);
        } else {
          steps[kind].push(fn);
        }
      });
    });
    if (foldedLangs.indexOf(lang) >= 0) {
      if (typeof plugin.accentFold != 'function') {
        steps.index.push(register(foldAccents, 'relearn-foldAccents'));
      } else if (steps.index.indexOf(plugin.accentFold) < 0) {
        // the folding Spanish offers but doesn't use itself goes into both
        // pipelines, as lunr-languages documents it
        register(plugin.accentFold, 'relearn-' + lang + '-accentFold');
        steps.index.push(plugin.accentFold);
        steps.search.push(plugin.accentFold);
      }
    }
    return steps;
  }

  // lunr-languages expects every language in Unicode NFC; per word, after the
  // tokenizer recorded where the word is, so positions keep pointing into the
  // text as written
  // Hugo writes an apostrophe as typed into the text as a typographic one,
  // like in the French "l’élève"; readers type the one of their keyboard
  var apostrophe = new RegExp(String.fromCharCode(0x2019), 'g');
  function nfc(token) {
    return token.update(function (s) {
      return s.normalize('NFC').replace(apostrophe, "'");
    });
  }

  // Lunr lowercases the Turkish "İ" into an "i" with a dot above, which no
  // one types and which takes a character more, shifting the positions of all
  // words after it; in Turkish its lowercase is a plain "i", which is what an
  // "I" lowercases into
  function plainI(obj) {
    if (obj == null) {
      return obj;
    }
    if (Array.isArray(obj)) {
      return obj.map(plainI);
    }
    return obj.toString().replace(/İ/g, 'I');
  }

  function chain(fns, token, i, tokens) {
    return fns.reduce(function (t, fn) {
      return t && fn(t, i, tokens);
    }, token);
  }

  // the index holds every word as written and as its stem, so a term typed so
  // far still finds the word, as Lunr doesn't stem wildcard terms
  function wordAndStem(stemmers, label) {
    return register(function (token, i, tokens) {
      var stem = chain(stemmers, token.clone(), i, tokens);
      return !stem || stem.toString() == token.toString() ? token : [token, stem];
    }, label);
  }

  // all stemmers of a search in one function, so a wildcard term can skip the
  // stemming by leaving out just that one
  function stemOnly(stemmers, label) {
    return register(function (token, i, tokens) {
      return chain(stemmers, token, i, tokens);
    }, label);
  }

  // the words of a page's path within the site, without the base path of the
  // site, the folder of its language or version, and the "index.html" of a
  // page bundle
  function pathOf(page) {
    var uri = page.uri || '';
    var home = window.relearn.search.config.home || '/';
    if (uri.indexOf(home) == 0) {
      uri = uri.slice(home.length);
    }
    return uri.replace(/(^|\/)index\.html$|\.html$/, '').replace(/[/._-]+/g, ' ');
  }

  // the parts of a name written as one word, like "editURL", "Table.sortable"
  // or "search.adapter.params", each at its position, so a search for its
  // parts finds it
  var compound = /[._:/]\p{L}|\p{Ll}\p{Lu}|\p{Lu}\p{Lu}\p{Ll}/u;
  var part = /\p{Lu}+(?=\p{Lu}[\p{Ll}\p{M}])|\p{Lu}?[\p{Ll}\p{M}]+|\p{Lu}+|\p{N}+/gu;
  function subwords(obj, tokens) {
    if (obj == null || Array.isArray(obj)) {
      return [];
    }
    var text = obj.toString();
    var parts = [];
    tokens.forEach(function (t) {
      var p = t.metadata && t.metadata.position;
      if (!p) {
        return;
      }
      var word = text.slice(p[0], p[0] + p[1]);
      if (!compound.test(word)) {
        return;
      }
      var found = [];
      for (var m = part.exec(word); m; m = part.exec(word)) {
        found.push(m);
      }
      part.lastIndex = 0;
      if (found.length < 2) {
        return;
      }
      found.forEach(function (m) {
        var metadata = Object.assign({}, t.metadata, { position: [p[0] + m.index, m[0].length] });
        parts.push(new lunr.Token(m[0].toLowerCase(), metadata));
      });
    });
    return parts;
  }

  // the default tokenizer, plus the words the tokenizers of languages without
  // spaces between their words find; the same as lunr-languages merges them in
  // lunr.multi.js; some of these tokenizers, like Hindi's, return plain strings,
  // which the steps can't change, so they become tokens
  function mergedTokenizer(tokenizers) {
    return function (obj, metadata) {
      obj = plainI(obj);
      var tokens = lunr.tokenizer(obj, metadata);
      tokens = tokens.concat(subwords(obj, tokens));
      if (!tokenizers.length) {
        return tokens;
      }
      var runs = tokens.slice();
      var seen = Object.create(null);
      tokens.forEach(function (t) {
        seen[t.toString()] = true;
      });
      // the tokenizers of Japanese and Chinese count positions in the text
      // without its leading whitespace, like an ideographic space indenting a
      // paragraph; the default tokenizer and the marks count in the whole text
      var lead = Array.isArray(obj) || obj == null ? 0 : obj.toString().match(/^\s*/)[0].length;
      // where the words of the languages are, in the order they start
      var located = [];
      tokenizers.forEach(function (tokenizer) {
        tokenizer(obj, metadata).forEach(function (t) {
          t = typeof t == 'string' ? new lunr.Token(t, Object.assign({}, metadata)) : t;
          var p = t.metadata && t.metadata.position;
          if (p) {
            if (lead) {
              p = t.metadata.position = [p[0] + lead, p[1]];
            }
            located.push([p[0], p[0] + p[1]]);
          }
          if (!seen[t.toString()]) {
            seen[t.toString()] = true;
            tokens.push(t);
          }
        });
      });
      // the default tokenizer takes all text between two spaces as one word,
      // for Japanese a whole paragraph; where a language's tokenizer finds
      // other words in it, it stays in the index, but without its position it
      // gives no mark, which would cover the whole paragraph; a run the
      // language finds as one word keeps it, as that word was merged into it
      if (located.length) {
        located.sort(function (a, b) {
          return a[0] - b[0];
        });
        var next = 0;
        runs.forEach(function (t) {
          var p = t.metadata && t.metadata.position;
          if (!p) {
            return;
          }
          var start = p[0];
          var end = p[0] + p[1];
          while (next < located.length && located[next][0] < start) {
            next++;
          }
          var inside = false;
          for (var i = next; i < located.length && located[i][0] < end; i++) {
            if (located[i][0] == start && located[i][1] == end) {
              return;
            }
            inside = inside || located[i][1] <= end;
          }
          if (inside) {
            delete t.metadata.position;
          }
        });
      }
      return tokens;
    };
  }

  function setupPipelines(builder, contentLangs, steps) {
    var langs = contentLangs.join('-');
    // one trimmer for all content languages, as the trimmer of one language
    // would cut off the letters of another
    var trimmer = register(
      lunr.trimmerSupport.generateTrimmer(
        steps
          .map(function (s) {
            return s.letters;
          })
          .join('')
      ),
      'relearn-trimmer-' + langs
    );
    // the steps of all languages, each only once
    var all = function (name) {
      return steps
        .reduce(function (fns, s) {
          return fns.concat(s[name]);
        }, [])
        .filter(function (fn, i, fns) {
          return fns.indexOf(fn) == i;
        });
    };
    var stopwords = all('stopwords');
    var stemmers = all('stemmers');
    // NFC first, so the trimmer already sees the letters it knows
    var normalize = register(nfc, 'relearn-nfc');
    var index = [normalize, trimmer].concat(stopwords, all('index'));
    // the index keeps every word as written, which only misses the stemming; so
    // does a wildcard term, as it is a word as typed so far
    var written = [normalize, trimmer].concat(all('search'));
    var search = written;
    if (stemmers.length) {
      index = index.concat(wordAndStem(stemmers, 'relearn-stemmer-index-' + langs));
      search = written.concat(stemOnly(stemmers, 'relearn-stemmer-search-' + langs));
    }
    builder.pipeline.reset();
    builder.pipeline.add.apply(builder.pipeline, index);
    builder.searchPipeline.reset();
    builder.searchPipeline.add.apply(builder.searchPipeline, search);
    var wildcard = new lunr.Pipeline();
    wildcard.add.apply(wildcard, written);
    // the same for the index and what is searched for, so both split words alike
    builder.tokenizer = mergedTokenizer(
      steps
        .map(function (s) {
          return s.tokenizer;
        })
        .filter(Boolean)
    );
    searchSetup = {
      tokenizer: builder.tokenizer,
      all: builder.searchPipeline,
      wildcard: wildcard,
      // the words the index leaves out
      stopwords: stopwords,
    };
  }

  function init() {
    var contentLangs = window.relearn.search.config.contentLangs;

    function initIndex(index) {
      if (!window.lunr) {
        return;
      }
      pagesIndex = index;
      // Set up Lunr by declaring the fields we use
      // Also provide their boost level for the ranking
      var steps = contentLangs.map(languageSteps);
      lunrIndex = lunr(function () {
        setupPipelines(this, contentLangs, steps);
        // where each word is, so a result tells the words as they are written
        this.metadataWhitelist = ['position'];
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
        this.field('description', {
          boost: 5,
        });
        // the sections a page is in, by the titles of its breadcrumb and by the
        // words of its path within the site, like "releasenotes"; a search
        // naming one of them asks for the pages in them
        this.field('breadcrumb', {
          boost: 10,
        });
        this.field('address', {
          boost: 10,
          extractor: function (page) {
            return pathOf(page);
          },
        });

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

  // the words a step leaves of a token; a step may change it, add further ones
  // or drop it
  function words(pipeline, token) {
    return pipeline.run([token.clone()]).filter(function (t) {
      return t && t.toString();
    });
  }

  // the words of a page the index terms of a result were found at, as they are
  // written there; the steps may have changed a term into one the page doesn't
  // hold, like a stem or a word without its accents; tags are indexed as a list,
  // which Lunr records no positions for; only the index terms related to what
  // was searched for give marks, all if not told which
  function marks(page, metadata, related) {
    // without a prototype, as a word may be named like one of its members
    var found = Object.create(null);
    Object.keys(metadata).forEach(function (term) {
      if (related && !related(term)) {
        return;
      }
      ['title', 'content'].forEach(function (field) {
        var text = page[field] || '';
        ((metadata[term][field] || {}).position || []).forEach(function (p) {
          // a word added by a language's tokenizer may have no position
          if (!p) {
            return;
          }
          // a position covers everything between two separators, punctuation
          // around the word included
          var word = text.slice(p[0], p[0] + p[1]).replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '');
          if (word) {
            found[word] = true;
          }
        });
      });
    });
    return Object.keys(found);
  }

  function query(clauses) {
    return lunrIndex.query(function (q) {
      clauses.forEach(function (c) {
        q.term(c.term, Object.assign({ usePipeline: false }, c.options));
      });
    });
  }

  // how far apart two words are: letters inserted, deleted or replaced, and
  // two neighbours swapped, the most common typo, counting as one
  function distance(a, b) {
    var d = [];
    for (var i = 0; i <= a.length; i++) {
      d[i] = [i];
    }
    for (var j = 0; j <= b.length; j++) {
      d[0][j] = j;
    }
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[a.length][b.length];
  }

  // a letter without its accents, so a word typed without them, like the
  // Turkish "sehir", still starts with the letter of "şehir"
  function base(letter) {
    return (letter || '').normalize('NFD').replace(/\p{M}/gu, '');
  }

  // on how many pages a word of the index is
  function pagesWith(term) {
    var fields = lunrIndex.invertedIndex[term] || {};
    var refs = Object.create(null);
    Object.keys(fields).forEach(function (field) {
      if (field != '_index') {
        Object.keys(fields[field]).forEach(function (ref) {
          refs[ref] = true;
        });
      }
    });
    return Object.keys(refs).length;
  }

  // the word of the index a word found nowhere was most likely meant as: one
  // typo for a word of four letters, two from eight on; starting with the same
  // letter, as a typo there is rare and more likely another word; the fewest
  // typos, and of those the word on the most pages; one word only, as the
  // reader meant one, and all words close to it bury the pages holding it; no
  // word is as long as an address or a key pasted, for which looking up all
  // spellings takes seconds
  function correction(word) {
    var allowed = word.length > 30 ? 0 : word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0;
    if (!allowed) {
      return null;
    }
    var candidates = lunrIndex.tokenSet.intersect(lunr.TokenSet.fromFuzzyString(word, allowed)).toArray();
    // two neighbours swapped are one typo, which Lunr counts as two
    for (var i = 0; i + 1 < word.length; i++) {
      var swapped = word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2);
      if (lunrIndex.invertedIndex[swapped]) {
        candidates.push(swapped);
      }
    }
    var best = null;
    candidates.forEach(function (c) {
      if (c == word || Math.abs(c.length - word.length) > allowed) {
        return;
      }
      var d = distance(word, c);
      var swappedFirst = d == 1 && c[0] == word[1] && c[1] == word[0];
      if (d > allowed || (base(c[0]) != base(word[0]) && !swappedFirst)) {
        return;
      }
      var n = pagesWith(c);
      if (!best || d < best.d || (d == best.d && (n > best.n || (n == best.n && c < best.c)))) {
        best = { c: c, d: d, n: n };
      }
    });
    return best && best.c;
  }

  function search(term) {
    if (!window.lunr || !lunrIndex) {
      return [];
    }
    // the query is built term by term, so Lunr's query syntax has no meaning,
    // except for a hyphen that separates words
    var typed = term;
    term = term.replace(/[*:^~+-]/g, ' ');
    // a word of a language without spaces between its words, like Japanese,
    // is the whole run, found by its parts, not by itself
    var spaceless = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
    // Lunr skips the search pipeline for wildcard terms, so we run the steps
    // ourselves: the word as written gets all of them but the stemming, its
    // stem all of them
    var clausesOf = function (token) {
      var written = words(searchSetup.wildcard, token);
      var texts = written.map(String);
      var stems = words(searchSetup.all, token).filter(function (stem) {
        return texts.indexOf(stem.toString()) < 0;
      });
      // the word as written first, then other forms of it, then words
      // starting with it
      var found = written
        .map(function (word) {
          return { term: word, options: { boost: 100 } };
        })
        .concat(
          stems.map(function (stem) {
            return { term: stem, options: { boost: 50 } };
          }),
          written.map(function (word) {
            return { term: word, options: { boost: 10, wildcard: lunr.Query.wildcard.TRAILING } };
          })
        );
      var ending = written.map(function (word) {
        return { term: word, options: { boost: 10, wildcard: lunr.Query.wildcard.LEADING } };
      });
      // words ending with it, like "workflow" for "flow", are the costliest to
      // look up; a run without spaces is split into many words, most of them
      // short, so these only get them if there is nothing else
      var known = found.length && query(found).length;
      if (!known || !spaceless.test(texts.join())) {
        known = known || (found.length && query(ending).length);
        found = found.concat(ending);
      }
      return {
        written: texts,
        // the word as written and its stems, without the words starting with it
        exact: found
          .filter(function (c) {
            return !c.options.wildcard;
          })
          .map(function (c) {
            return c.term.toString();
          }),
        known: known,
        clauses: found,
      };
    };
    // a word found nowhere is searched for as the word it was most likely
    // meant as, and the reader is told so
    var corrected = false;
    var asSearched = [];
    // the words the index leaves out, like "the" or "how"; searched for, as a
    // word typed so far may start another one, but neither corrected nor
    // counted below
    var isStopword = function (written) {
      return !!searchSetup.stopwords.length && !chain(searchSetup.stopwords, new lunr.Token(written, {}), 0, []);
    };
    var typedWords = searchSetup.tokenizer(term).map(function (token) {
      var word = clausesOf(token);
      var position = token.metadata.position;
      word.start = position ? position[0] : -1;
      word.end = position ? position[0] + position[1] : -1;
      word.stop = !!word.written.length && isStopword(word.written[0]);
      word.meant = position && !word.known && !word.stop && word.written.length && !spaceless.test(word.written[0]) && correction(word.written[0]);
      return word;
    });
    // a name written as one word, like "toString", is searched for by its parts
    // as well; it is only corrected as a whole if one of them is no word of the
    // index, not even corrected, like the "rul" of "editRUL"
    typedWords.forEach(function (word) {
      var parts = typedWords.filter(function (part) {
        return part.start >= word.start && part.end <= word.end && part.end - part.start < word.end - word.start;
      });
      if (!word.meant || !parts.length) {
        return;
      }
      if (
        parts.every(function (part) {
          return part.stop || part.meant || part.exact.some((form) => lunrIndex.invertedIndex[form]);
        })
      ) {
        word.meant = null;
      } else {
        parts.forEach(function (part) {
          part.meant = null;
        });
      }
    });
    var groups = typedWords.map(function (word) {
      if (!word.meant) {
        return word;
      }
      corrected = true;
      asSearched.push({ start: word.start, end: word.end, typed: word.written[0], meant: word.meant });
      var fixed = clausesOf(new lunr.Token(word.meant, {}));
      return { clauses: fixed.clauses, exact: fixed.exact, stop: false };
    });
    var clauses = groups.reduce(function (a, g) {
      return a.concat(g.clauses);
    }, []);
    if (!clauses.length) {
      return [];
    }
    // a search for several words lists every page holding any of them, so the
    // pages holding more of them rank higher; the share of the words a page
    // holds weighs in squared, so a page lacking some drops below the
    // threshold, unless it matches well otherwise, like by another form of a
    // word the stemmer doesn't take for the same; words found nowhere don't
    // count
    var held = Object.create(null);
    var counted = 0;
    // the forms of the words counted, which name a section of a page only as
    // they are, not as the start of another word, like "in" of "introduction"
    var named = Object.create(null);
    groups.forEach(function (g) {
      if (g.stop) {
        return;
      }
      g.exact.forEach(function (form) {
        named[form] = true;
      });
      var found = query(g.clauses);
      if (!found.length) {
        return;
      }
      counted++;
      found.forEach(function (r) {
        held[r.ref] = (held[r.ref] || 0) + 1;
      });
    });
    // a page's relevance from its front matter weighs in as a factor, the same
    // with every search adapter; a search naming a section the page is in, by
    // a title of its breadcrumb or a word of its path, asks for it, so a page
    // ranked lower counts in full, like "changelog" for the changelog
    var results = query(clauses)
      .map(function (result) {
        // a page found only by the words starting with a stopword holds none
        // of the words counted
        var share = counted ? (held[result.ref] || 0) / counted : 1;
        var metadata = result.matchData.metadata;
        var asked = Object.keys(metadata).some(function (term) {
          return (metadata[term].breadcrumb || metadata[term].address) && named[term];
        });
        var relevance = pagesIndex[result.ref].relevance ?? 1;
        if (asked) {
          relevance = Math.max(relevance, 1);
        }
        return Object.assign({}, result, { score: result.score * share * share * relevance, share: share });
      })
      .sort(function (a, b) {
        return b.score - a.score;
      });
    // pages matching hardly at all compared to the best one only bury it in a
    // long list; a short one stays as it is, as the page describing a thing in
    // detail may name it only once in a long text, like a variant in the list
    // of all variants, and rank behind the short release notes naming it; but
    // only pages holding every word fill it up, not those holding some, like
    // every page of the changelog for "tome changelog"
    var least = results.length ? results[0].score * 0.2 : 0;
    results = results.filter(function (result, i) {
      return (i < 10 && result.share == 1) || result.score >= least;
    });
    // the forms searched for
    var forms = clauses.map(function (c) {
      return c.term.toString();
    });
    var related = function (term) {
      return forms.some(function (form) {
        return term.indexOf(form) >= 0;
      });
    };
    // a correction is a word of the index, which may be a stem, like the French
    // "elev"; the reader is told the word as a found page writes it, of those
    // the closest to what was typed
    var fold = function (s) {
      return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    };
    var writtenAs = function (part) {
      var closest = null;
      for (var i = 0; i < results.length; i++) {
        var found = marks(pagesIndex[results[i].ref], results[i].matchData.metadata, function (t) {
          return t.indexOf(part.meant) >= 0;
        });
        // the correction itself, if a page writes it so
        if (found.indexOf(part.meant) >= 0) {
          return part.meant;
        }
        closest =
          closest ||
          (found.length &&
            found.reduce(function (a, w) {
              return distance(fold(part.typed), fold(w)) < distance(fold(part.typed), fold(a)) ? w : a;
            }));
      }
      return closest || part.meant;
    };
    // the term as typed, with the corrected words in place; not built from all
    // tokens, which also hold the parts of names and of runs without spaces;
    // from its end on, so a word of another length doesn't move the next one
    var meant = corrected
      ? asSearched
          .sort(function (a, b) {
            return b.start - a.start;
          })
          .reduce(function (s, part) {
            return s.slice(0, part.start) + writtenAs(part) + s.slice(part.end);
          }, typed)
      : undefined;
    return results.map(function (result) {
      var page = pagesIndex[result.ref];
      var metadata = result.matchData.metadata;
      return {
        index: result.ref,
        score: result.score,
        matches: [meant || term, ...Object.keys(metadata)],
        marks: marks(page, metadata, related),
        corrected: meant,
        page: page,
      };
    });
  }

  window.relearn = window.relearn ?? {};
  window.relearn.search = window.relearn.search ?? {};
  window.relearn.search.adapter = { init, search };
})();
