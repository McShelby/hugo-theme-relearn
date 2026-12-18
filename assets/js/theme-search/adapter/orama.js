/*! Orama, https://github.com/oramasearch/orama, Copyright OramaSearch Inc, Apache-2.0 License */

import { components, create, search as oramaSearch, insertMultiple } from '../../orama/core/browser/index.js';
import { pluginPT15 } from '../../orama/plugin-pt15/index.js';
import { withoutAccents } from '../accents.js';
import { loadIndex } from '../searchindex.js';
//import { pluginEmbeddings } from 'https://cdn.jsdelivr.net/npm/@orama/plugin-embeddings@3.0.8.js'
//import * as tf from 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-core';
//import 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-backend-webgl';

let searchEngine = null;

// Orama's own tokenizer splits by the letters of one language it has to be told, and
// knows none without spaces between its words; the browser splits all of them
var segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });

// Orama itself only brings the stemmer for English; the sites of several languages
// may share the bundle, so the page tells its language
var stemmer = /^en\b/i.test(document.documentElement.lang) ? components.tokenizer.createTokenizer({ language: 'english', stemming: true }).stemmer : null;

function tokenize(text) {
  if (typeof text != 'string') {
    return [text];
  }
  var words = new Set();
  for (var segment of segmenter.segment(text)) {
    if (!segment.isWordLike) {
      continue;
    }
    // a name like "search.adapter" or the French "l'école" is one word to the
    // browser, but searched for by its parts; a letter left over of it would find
    // every word starting with it
    var parts = segment.segment.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    parts.forEach(function (part) {
      if (parts.length == 1 || !/^\p{L}$/u.test(part)) {
        var word = withoutAccents(part.toLowerCase());
        // the word as written stays, so one typed so far still finds it
        words.add(word);
        stemmer && words.add(stemmer(word));
      }
    });
  }
  return Array.from(words);
}

export async function init() {
  var index = await loadIndex();
  /*
		const embeddings = await pluginEmbeddings({
			embeddings: {
				// Property used to store generated embeddings. Must be defined in the schema.
				defaultProperty: 'embeddings',
				onInsert: {
					// Generate embeddings at insert-time.
					// Turn off if you're inserting documents with embeddings already generated.
					generate: true,
					// Properties to use for generating embeddings at insert time.
					// These properties will be concatenated and used to generate embeddings.
					properties: ['description'],
					verbose: true,
				}
			}
		});
*/
  searchEngine = await create({
    schema: {
      title: 'string',
      content: 'string',
      uri: 'string',
      breadcrumb: 'string',
      description: 'string',
      tags: 'string[]',
      //				embeddings: 'vector[1]'
    },
    plugins: [
      //				embeddings,
      pluginPT15(),
    ],
    components: {
      tokenizer: {
        // only a name Orama asks for, the tokenizer is the same for all languages
        language: 'english',
        normalizationCache: new Map(),
        tokenize: tokenize,
      },
    },
  });
  await insertMultiple(searchEngine, index);
}

export async function search(term) {
  const searchResponse = await oramaSearch(searchEngine, {
    //		mode: 'hybrid', // vector search seems not to work
    term: term,
    properties: '*',
    threshold: 0, // only show results where all keywords were found
    limit: 99,
    boost: {
      // doesn't seem to make a difference in score
      tags: 1.8,
      title: 1.5,
      description: 1.3,
      breadcrumb: 1.2,
    },
    //		distinctOn: 'title', // just to filter out changelog/releasenotes if having the same title
    //		exact: true, // not for PT15
    //		tolerance: 1, // not for PT15
  });
  return searchResponse.hits.map((hit) => ({ score: hit.score, matches: [term, ...term.split(' ')], page: hit.document }));
}
