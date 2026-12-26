---
categories:
- howto
description: What formats can a page be displayed in
outputs:
- html
- rss
- print
- markdown
- source
title: Available Output Formats
weight: 5
---

The Relearn theme by default comes with templates for HTML and RSS for each page.

In addition you can configure the below formats.

If this is not enough, learn how to [create your own output formats](configuration/customization/outputformats).

## Print Support

Enable print support to print entire chapters or the whole site. Add the `print` output format to your home, section, and page in your project configuration:

{{< multiconfig file=hugo >}}
[outputs]
  home = ['html', 'rss', 'print']
  section = ['html', 'rss', 'print']
  page = ['html', 'print']
{{< /multiconfig >}}

If you want to print the lists of your taxonomies and their terms as well, add it to these, too:

{{< multiconfig file=hugo >}}
[outputs]
  taxonomy = ['html', 'rss', 'print']
  term = ['html', 'rss', 'print']
{{< /multiconfig >}}

The results of the dedicated search page [can be printed](configuration/sidebar/search#printing-the-search-results) if your home page can.

By default this adds a printer icon in the topbar but [can be deactived](authoring/frontmatter/topbar/#print-button). Clicking it switches to print preview, showing the page and its [visible subpages](configuration/content/hidden) in a printer-friendly format. Use your browser's print function to print or save as PDF.

As paper can't follow a link, external links written in the Markdown of your content show their URL behind the link text, unless that text already is the URL.

The URL won't be [configured ugly](https://gohugo.io/configuration/output-formats/) for [Hugo's URL handling](https://gohugo.io/content-management/urls/#ugly-urls), even with `uglyURLs` set to `true` in your project configuration. This is because each mime type can only have one suffix.

If you don't like the URLs, you can reconfigure `outputFormats.print` in your project configuration to something other than the default of:

{{< multiconfig file=hugo >}}
[outputFormats]
  [outputFormats.print]
    name= 'print'
    baseName = 'index.print'
    isHTML = true
    mediaType = 'text/html'
    permalinkable = false
    noUgly = true
{{< /multiconfig >}}

## Converting to EPUB

Neither Hugo nor the theme generates EPUBs. But the print format carries what an external tool needs to convert a page, a chapter or the whole site into one. You have to install and run such a tool yourself, each time your content changes.

The following uses [pandoc](https://pandoc.org) and needs [print support](#print-support) to be enabled.

While your site is served, give pandoc the address of a page's print version:

````bash
pandoc -f html-native_divs-native_spans http://localhost:1313/story/index.print.html --epub-cover-image=content/story/featured.png -o story.epub
````

Each printed page becomes a chapter of the book. Leave out `--epub-cover-image` if the page has no featured image.

Pandoc takes the title, language, [author](authoring/meta#author) and [description](authoring/meta#page-description) from the page. The [copyright](authoring/meta#copyright) and the [series](authoring/meta#series) have to be given, so reading apps that support it can group the books of a series in the right order:

````bash
pandoc -f html-native_divs-native_spans http://localhost:1313/story/index.print.html --epub-cover-image=content/story/featured.png --metadata rights="© 2000 Santa Claus" --metadata belongs-to-collection="Christmas Stories" --metadata group-position=2 -o story.epub
````

Pandoc doesn't keep the look of the print format and doesn't draw diagrams. If you need this, [export the EPUB](development/epub) with the separate script from the theme's development tools instead.

## Markdown Support

Enable support to show the Markdown source of a page. Add the `markdown` output format to your home, section, and page in your project configuration:

{{< multiconfig file=hugo >}}
[outputs]
  home = ['html', 'rss', 'markdown']
  section = ['html', 'rss', 'markdown']
  page = ['html', 'markdown']
{{< /multiconfig >}}

By default this adds a Markdown icon in the topbar but [can be deactived](authoring/frontmatter/topbar/#markdown-button). Clicking it switches to the Markdown source including the title of the page.

The `markdown` output format configuration is [provided by Hugo](https://gohugo.io/configuration/output-formats/).

## Source Support

Enable support to show the source code of a page if it was generated from a file. Add the `source` output format to your home, section, and page in your project configuration:

{{< multiconfig file=hugo >}}
[outputs]
  home = ['html', 'rss', 'source']
  section = ['html', 'rss', 'source']
  page = ['html', 'source']
{{< /multiconfig >}}

By default this adds a Source icon in the topbar but [can be deactived](authoring/frontmatter/topbar/#source-button). Clicking it switches to the source code of the page.

The Source output format differs from the Markdown format, as it prints the source code _as is_ including the front matter.

The URL won't be [configured ugly](https://gohugo.io/configuration/output-formats/) for [Hugo's URL handling](https://gohugo.io/content-management/urls/#ugly-urls), even with `uglyURLs` set to `true` in your project configuration. This is because each mime type can only have one suffix.

If you don't like the URLs, you can reconfigure `outputFormats.source` in your project configuration to something other than the default of:

{{< multiconfig file=hugo >}}
[outputFormats]
  [outputFormats.source]
    name= 'source'
    baseName = 'index.source'
    isHTML = false
    mediaType = 'text/markdown'
    permalinkable = false
    noUgly = true
{{< /multiconfig >}}
