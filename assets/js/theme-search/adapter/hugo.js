import * as params from '@params';
// not a file but built by Hugo for each site
import { createSearch } from '/_search/client.js';

let engine;

// the client knows where its site's index is
export async function init() {
  engine = createSearch();
  await engine.init();
}

export async function search(term) {
  if (!engine || !term) {
    return [];
  }
  // like Hugo's own docs, only the best hits are shown; as these are mostly
  // sections of pages, they are grouped by their page in order of their best hit
  var result = await engine.search(term, { limit: 30 });
  var groups = [];
  var byPage = {};
  result.results.forEach(function (hit) {
    var group = byPage[hit.pageId];
    if (!group) {
      group = byPage[hit.pageId] = { hit: hit, hits: [] };
      groups.push(group);
    }
    // the record of the page itself, if it matched, carries its title
    if (!hit.anchor) {
      group.hit = hit;
    }
    group.hits.push(hit);
  });
  return groups.map(function (group) {
    var hit = group.hit;
    // the link jumps to the best matching section of the page
    var best = group.hits[0];
    var uri = best.pageUrl;
    if (params.explicitIndexURLs && uri.endsWith('/')) {
      uri += 'index.html';
    }
    if (best.anchor) {
      uri += '#' + best.anchor;
    }
    return {
      index: hit.pageId,
      matches: [term].concat(term.split(/\s+/)),
      page: {
        // the last crumb is the page itself
        breadcrumb: hit.pageCrumbs.slice(0, -1).join(' > '),
        title: (!hit.anchor && hit.title) || hit.pageCrumbs[hit.pageCrumbs.length - 1] || hit.title || '',
        uri: uri,
        content: group.hits
          .map(function (hit) {
            return hit.snippet || '';
          })
          .join(' '),
        tags: [],
      },
    };
  });
}
