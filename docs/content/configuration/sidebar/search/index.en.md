---
categories:
- howto
description: Configure search and the search form
frontmatter:
- search.exclude
options:
- search.adapter.identifier
- search.adapter.params.additionalContentLanguage
- search.disable
- search.index.disable
- search.index.json
- search.index.template
- search.index.URL
- search.page.disable
- search.page.outputs
- search.page.type
- search.page.URL
title: Search
weight: 3
---

> [!note]
> The search term and the words found for it will be [stored in the reader's browser](configuration/publishing/storedinformation).

## Configure Search

The theme offers three levels of search through the menu's search form:

1. In-page search: Highlights search terms on the current page
2. Search popup: Opens a popup with results from other pages
3. Dedicated search page: Accessible by clicking the magnifier glass or pressing <kbd>ENTER</kbd>

Each level requires the previous one to be enabled. If no search is configured, the search form won't appear.

{{%badge style="cyan" icon="gears" title=" "%}}Option{{%/badge%}} All levels are enabled by default. Disable them in your project configuration:

- In-page search: set `search.disable` to `true`
- Search popup: set `search.index.disable` to `true`
- Dedicated search page: set `search.page.disable` to `true`

{{< multiconfig file=hugo section=params >}}
search.disable = true
search.index.disable = true
search.page.disable = true
{{< /multiconfig >}}

## Search URLs

{{%badge style="cyan" icon="gears" title=" "%}}Option{{%/badge%}} Default URLs can be changed with the following parameter

- Search popup: `searchindex.js` set by `search.index.URL`
- Dedicated search page: `search/index.html` set by `search.page.URL`

{{< multiconfig file=hugo section=params >}}
search.index.URL = 'omnisearchindex.js'
search.page.URL = 'omnisearch'
{{< /multiconfig >}}

> [!note]
> You only need to change these if you have own content created for those URLs. This can happen with `uglyURLs` set to `true` in your project configuration and having a content file at `content/search.md`.
>
> Check for duplicate URLs by running `hugo --printPathWarnings`.

## Search Adapter / Engine

{{%badge style="cyan" icon="gears" title=" "%}}Option{{%/badge%}} The theme supports different search engines through adapters. Each different adapter may have its own set of configuration.

By default, it uses the [Lunr](https://lunrjs.com/) search engine.

{{< multiconfig file=hugo section=params >}}
search.adapter.identifier = 'lunr'
{{< /multiconfig >}}

### Lunr

`lunr` is the default search adapter.

It finds other forms of a word, so "installing" finds "install", if the [language support of Lunr](https://github.com/MihaiValentin/lunr-languages) has a stemmer for your page's language. Common words, like "the" or "and", are left out of the search index. In French, Hungarian, Italian, Polish, Portuguese, Romanian, Spanish and Turkish, words are also found if typed without their accents.

A name written as one word is found by its parts as well, so "edit" finds "editURL". The other way round, a search for "editURL" also lists pages holding only "edit" or "url".

For a word found on none of your pages, the search page and the popup suggest the word it was most likely meant as, like "mermaid" for "mermiad". There is no suggestion for words of less than four letters, or with a typo in their first letter, unless it was swapped with the second.

Pages that match far worse than the best one are left out of a long result list.

#### Supported Languages

Lunr doesn't support all languages of the theme. Content of an unsupported language is dropped from the search index, so searching it will not return any results. The theme warns you about this during your Hugo build. Currently unsupported are

- Czech
- Indonesian
- Swahili
- Ukrainian

#### Mixed Language Support

{{%badge style="cyan" icon="gears" title=" "%}}Option{{%/badge%}} In case your page's content contains text in multiple languages (for example, you are writing a Piratish documentation for your English API), you can set those languages in `search.adapter.params.additionalContentLanguage` to broaden the search.

{{< multiconfig file=hugo section=params >}}
search.adapter.params.additionalContentLanguage = [ "en" ]
{{< /multiconfig >}}

You can add multiple languages to this array.

> [!note]
> Use the base language code. For example, if your page is using `zh-CN`, add `zh` to this parameter.

All languages of a page share one search index, so every word is treated by the rules of all of them. The common words of one language are left out for the other as well, the accents one language ignores are ignored in the other's words too, and each word is reduced by the stemmers of all languages one after the other, which can make it match more broadly than any of the languages alone would.

### Hugo

The `hugo` adapter uses the [search index Hugo builds itself](https://gohugo.io/configuration/search/), available with Hugo {{% badge style="hugo" %}}0.172.0{{% /badge %}} or higher. Enable it in your project configuration in addition to selecting the adapter.

{{< multiconfig file=hugo >}}
[search]
  enable = true
[params]
  [params.search.adapter]
    identifier = 'hugo'
{{< /multiconfig >}}

The theme configures [Hugo's search options](https://gohugo.io/configuration/search/) to index your content pages split into their sections, without taxonomy and term pages, and to search Hugo's default fields together with the front matter `tags`. Like Hugo's own documentation, only the best matching sections are shown, grouped by their page, and each result jumps to its best matching section. Each of these options you set in your project configuration replaces the theme's. The theme's options for its own index, like `search.index.template` and `search.index.json`, as well as `search.adapter.params.additionalContentLanguage`, `disableSearchHiddenPages` and the front matter `search.exclude` don't apply.

> [!warning]
> Hugo loads its search client and index in a way browsers refuse for pages opened from the file system. This adapter only works if your site is served by a web server. Hugo [may support the file system](https://github.com/gohugoio/hugo/issues/15721) in the future.

### Experimental Adapters

The theme also ships with the additional experimental `orama` and `orama-esm` (not usable for headless server deployments) adapters.

In contrast to Lunr, they also list pages that hardly match, mark words only as typed, not their other forms, and don't suggest another word for a typo. `search.adapter.params.additionalContentLanguage` doesn't apply.

## Excluding Pages

How to leave pages out of the search results depends on your search adapter.

### With Lunr and Orama

{{% badge style="frontmatter" %}}Front Matter{{% /badge %}} Set `search.exclude` to `true` to leave a page out. This only works with the `lunr`, `orama` and `orama-esm` adapters.

{{< multiconfig fm=true section=params >}}
search.exclude = true
{{< /multiconfig >}}

To exclude many pages at once, use Hugo's [`cascade`](https://gohugo.io/configuration/cascade/) in your project configuration. This example excludes all sections, which makes sense if yours only list their pages.

{{< multiconfig file=hugo >}}
[[cascade]]
  [cascade.target]
    kind = 'section'
  [cascade.params.search]
    exclude = true
{{< /multiconfig >}}

A page setting `search.exclude` to `false` in its own front matter stays in the search results.

If you use your [own template for the search index](#customizing-the-search-index-generation), it has to leave out the pages itself.

### With Hugo's Search

The [`hugo` adapter](#hugo) ignores `search.exclude`. Set [Hugo's own filters](https://gohugo.io/configuration/search/#page-matchers) in your project configuration instead. This example excludes a single page and all sections.

{{< multiconfig file=hugo >}}
[[search.excludes]]
  path = '/my-page'
[[search.excludes]]
  kind = 'section'
[[search.excludes]]
  path = '/_relearn**'
{{< /multiconfig >}}

Your filters replace the theme's, so keep the last one. It leaves out the theme's own pages, like the search page.

## Publishing the Search Index as JSON

{{%badge style="cyan" icon="gears" title=" "%}}Option{{%/badge%}} The search popup loads its index as a script, so your site's search keeps working when it is opened from the file system. If other tools want to read your index, like an MCP server, set `search.index.json` to `true` to additionally write the same data as a plain JSON file.

{{< multiconfig file=hugo section=params >}}
search.index.json = true
{{< /multiconfig >}}

The JSON file is written next to the search index with the extension `.json`, for example `searchindex.en.json`. Its content is minified like the theme's other assets, depending on the [`minify` option](configuration/publishing/stableoutput#disabling-assets-minification). Its URL stays the same regardless of its content or minification, so other tools can rely on it.

## Customizing the Search Index Generation

{{%badge style="cyan" icon="gears" title=" "%}}Option{{%/badge%}} You can customize how the search index is generated by specifying a different template:

{{< multiconfig file=hugo section=params >}}
search.index.template = '/custom_searchindex.json'
{{< /multiconfig >}}

By default, the theme uses `/_relearn_searchindex.json` to generate the search index. When you specify a custom value for `search.index.template`, the theme will look for the template file in your site's `assets` directory.

For example, if you set `search.index.template` to `/custom_searchindex.json`, you would need to create a file at `assets/custom_searchindex.json` in your site to define the custom index generation logic.

The template must return the index as JSON. The theme uses it for the search popup as well as for the [JSON file](#publishing-the-search-index-as-json), so all search adapters get the same data.

For results that jump to the best matching section of a page, the template has to write the `sections` of each page into the index, each with the `id` and `title` of its heading and its `start`, the number of characters in front of it in `content`. Without them, results lead to the top of the page.

This advanced option is useful if you need to modify how content is indexed or change the structure of the search index to work with custom search implementations.

## Customizing the Search Page Layout

{{%badge style="cyan" icon="gears" title=" "%}}Option{{%/badge%}} You can customize the appearance of the dedicated search page by changing its content view:

{{< multiconfig file=hugo section=params >}}
search.page.type = 'custom_search_layout'
{{< /multiconfig >}}

By default, the theme uses `_relearn_searchpage` as the search content view. When you set `search.page.type` to a custom value `[YOUR-VIEWNAME]`, Hugo will look for a template file at `layouts/[YOUR-VIEWNAME]/article.html`.

For example, if you set `search.page.type` to `custom_search_layout`, you would need to create a file at `layouts/custom_search_layout/article.html` in your site to define the custom layout.

This allows you to maintain the search functionality while adapting its appearance to match your specific design requirements.

## Printing the Search Results

If your home page has [print support](configuration/sitemanagement/outputformats#print-support) activated, your readers can print their search results as well. The search page then shows the print button, and the printed page lists the results for the current search term without the search form.

{{%badge style="cyan" icon="gears" title=" "%}}Option{{%/badge%}} The dedicated search page is not part of your content, so the `outputs` of your project configuration or of a front matter don't apply to it. If you want to decide independently of your home page, set its output formats with `search.page.outputs`.

To never offer printing the search results:

{{< multiconfig file=hugo section=params >}}
search.page.outputs = [ 'html' ]
{{< /multiconfig >}}

To always offer it:

{{< multiconfig file=hugo section=params >}}
search.page.outputs = [ 'html', 'print' ]
{{< /multiconfig >}}

> [!note]
> As long as the option is not set, the print version of the search page is always written to your site, as the theme can not tell at that point whether your home page can be printed. It is just not offered to your readers if it can't.

## Migration from Relearn 7

In previous versions of the theme, search configuration used flat parameters. The current version uses a more structured approach with a `search` namespace.

If you're updating from an older version, here's how to migrate your search configuration:

### Migration Table

| Legacy Parameter            | New Parameter |
| --------------------------- | --------------- |
| `disableSearch`             | `search.disable` |
| `disableSearchIndex`        | `search.index.disable` |
| `disableSearchPage`         | `search.page.disable` |
| `searchIndexURL`            | `search.index.URL` |
| `searchPageURL`             | `search.page.URL` |
| `additionalContentLanguage` | `search.adapter.params.additionalContentLanguage` |
