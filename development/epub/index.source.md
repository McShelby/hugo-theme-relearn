---
categories:
- howto
description: How to make a book of the files of the EPUB output format
title: Packing EPUBs
weight: 6
---

The [`epub` output format](configuration/sitemanagement/outputformats#epub-support) only writes the files of an EPUB. A script in the [infra repository](development/developing) makes a book of them and turns their diagrams into pictures, which needs a browser.

It works with any site that uses the theme, not only with the docs.

## Packing a Book

Check out the infra repository and run `npm ci` once in it.

Build your site and call the script from the root of the infra repository with the generated directory of the book and the file to write:

````shell
npm run epub -- ../my-site/public/log/epub log.epub
````

While your site is served, you can also give it the address of the directory:

````shell
npm run epub -- http://localhost:1313/log/epub/ log.epub
````

The book contains the same files as one [zipped by hand](configuration/sitemanagement/outputformats#zipping-the-files), but none of an earlier build.

## Diagrams

Mermaid diagrams become pictures in the Mermaid theme used for print. A diagram that can't be drawn keeps its source and is listed once the script is done.

The `mermaid.initialize` option of your site is not known to the script. To configure a diagram, use the [front matter or directives](shortcodes/mermaid#providing-initialization-options-for-the-mermaid-library) of its graph.
