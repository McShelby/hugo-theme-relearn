---
categories:
- howto
description: What formats can a page be displayed in
frontmatter:
- disableEpubPage
- version
outputs:
- html
- rss
- print
- epub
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

## EPUB Support

An EPUB is easier to read on phones and e-readers than a PDF. Add the `epub` output format to get the files of one for a page and its [visible subpages](configuration/content/hidden), the same ones that are part of its [print version](#print-support).

> [!note]
> This doesn't give you a finished EPUB. An EPUB is a ZIP file with its content in a certain order, which Hugo can't write. You have to [zip the files](#zipping-the-files) yourself, each time your content changes.

As most sites only need a few books, you may want to add it in the front matter of the page a book should start with. To stay with the [initial example](authoring/structure): Suppose you want a book of the `log` chapter with all its days, open `content/log/_index.md` and add the following front matter:

{{< multiconfig fm=true file="content/log/_index.md" >}}
outputs = ['html', 'print', 'epub']
{{< /multiconfig >}}

When you build your site, this writes the files of the book into a directory `epub` next to the generated page:

````tree
- public | folder
  - log | folder
    - epub | folder
      - META-INF | folder
        - container.xml | file-alt
      - chapter-1.xhtml | file-alt
      - content.opf | file-alt
      - mimetype | file-alt
      - ... | file-alt
    - index.html | file-alt | secondary
````

By default this adds a book icon in the topbar but [can be deactivated](authoring/frontmatter/topbar/#epub-button). Clicking it switches to the title page of the book, from where you can have a look at its chapters.

### Zipping the Files

After you've built your site, change from the root directory of your site into the generated directory of the book, not into the one of its content, and zip the files:

{{< tabs >}}
{{% tab title="Linux, macOS" %}}
````shell
cd public/log/epub
zip -X0 ../log.epub mimetype
zip -Xr ../log.epub . -x mimetype
````
{{% /tab %}}
{{% tab title="Windows (PowerShell 7)" %}}
````powershell
cd public/log/epub
Compress-Archive mimetype ../log.zip -CompressionLevel NoCompression -Force
Compress-Archive (Get-ChildItem -Exclude mimetype) ../log.zip -Update
Move-Item ../log.zip ../log.epub -Force
````
{{% /tab %}}
{{< /tabs >}}

This writes the finished book to `public/log/log.epub`, next to the directory with its files. Delete an earlier one before you zip the files again.

If you use another tool, the file `mimetype` has to come first and must not be compressed.

The [script](development/epub) from the theme's development tools zips the files, too, and also turns diagrams into pictures.

### What the Book Contains

The book starts with a title page, showing your logo, the title, description, author and series, the date, version and copyright. A book of a single page doesn't repeat its title and header above its content. Create a `layouts/_partials/epub-titlepage.html` to have [your own](configuration/customization/partials).

{{% badge style="frontmatter" %}}Front Matter{{% /badge %}} The version is the one you set with `version` for the page the book starts with. Without it, only the date is shown.

{{< multiconfig fm=true section=params >}}
version = '1.2.0'
{{< /multiconfig >}}

Each page becomes a chapter. Links between them lead to the chapters, all others to your site.

- Only the active tab of a tab view is included.
- Expandable boxes are open. Reading apps that support it can close them.
- Diagrams show their source, unless the script turned them into pictures.
- Audio, video, frames and everything else that needs a script is left out.
- An image that can't be found is replaced by its alternative text. Hugo warns you about it, as well as about pages with raw HTML that isn't well-formed, which reading apps may not show.

{{% badge style="frontmatter" %}}Front Matter{{% /badge %}} A page that only lists its subpages repeats what is in the table of contents. Leave it out of the book by setting `disableEpubPage` to `true`. Its subpages stay in, and links to it lead to the first of them, or to the title page if the book starts with it.

{{< multiconfig fm=true section=params >}}
disableEpubPage = true
{{< /multiconfig >}}

What reading apps and libraries show about the book is taken from the page it starts with:

- the [author](authoring/meta#author) and [description](authoring/meta#page-description)
- the date and tags
- the [copyright](authoring/meta#copyright)
- the [series](authoring/meta#series) and the place in it, so reading apps that support it can group the books of a series in the right order
- the cover, which is the image of the page [selected by Hugo](https://gohugo.io/templates/embedded/#configuration-open-graph), like a `featured.png` in its page bundle

### Changing the Look

A book can't switch its color variant, so its fonts and dividers are those your default variant [prints with](configuration/branding/colors#theme-variant-print). For an auto mode variant, it's the print variant of its light variant. It has no colors, so it follows the day and night mode of the reading app.

To change more, add rules to your [`assets/css/custom.css`](configuration/customization/extending#simple-solution), limited to the output format:

````css {title="assets/css/custom.css"}
:root[data-r-output-format='epub'] .only-on-screen {
  display: none;
}
````

Keep them simple, as many reading apps don't know newer CSS. The theme replaces variables with their values.

To change the content, create a `layouts/article.epub.html`, as [described for your own output formats](configuration/customization/outputformats#creating-an-output-format).

### Changing the Directory

If you don't like the name of the directory, you can reconfigure `outputFormats.epub` in your project configuration to something other than the default of:

{{< multiconfig file=hugo >}}
[outputFormats]
  [outputFormats.epub]
    name = 'epub'
    baseName = 'epub/content'
    isHTML = true
    mediaType = 'text/html'
    notAlternative = true
    permalinkable = false
    noUgly = true
{{< /multiconfig >}}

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
