---
categories:
- howto
description: How to export the print format of a site as an EPUB
title: Exporting EPUBs
weight: 6
---

The theme itself doesn't generate EPUBs. A script in the [infra repository](development/developing) converts what a page prints into an EPUB that keeps the look of the print format, with its fonts, dividers, icons and logo.

It works with any site that uses the theme and has [print support](configuration/sitemanagement/outputformats#print-support) enabled, not only with the docs.

## Exporting a Page

Check out the infra repository and run `npm ci` once in it.

While your site is served, no matter by which server, call the script from the root of the infra repository with the address of a page's print version and the file to write:

````shell
npm run epub -- http://localhost:1313/story/index.print.html story.epub
````

Every printed page becomes a chapter. So the print version of a section makes a book of all its pages, and the one of your home page a book of the whole site.

## What the Book Contains

The script opens the page in a browser and takes over what is visible in print. To change what is in the book, change what your site prints.

- Only the active tab of a tab view is included.
- Expandable boxes are open. Reading apps that support it can close them.
- Diagrams are turned into pictures.
- Audio, video, frames and API specifications are left out. The script lists them once it's done.
- Links to pages that aren't in the book become plain text.
- Wide tables may run off the page on small screens.

## Metadata and Cover

What the book tells about itself comes from the meta tags of the exported page:

- the [author](authoring/meta#author) and [description](authoring/meta#page-description)
- the date and keywords
- the [copyright](authoring/meta#copyright)
- the [series](authoring/meta#series) and the place in it, so reading apps that support it can group the books of a series in the right order

The cover is the image of the page [selected by Hugo](https://gohugo.io/templates/embedded/#configuration-open-graph), like a `featured.png` in its page bundle. If there is none, the script draws a cover with the logo, title and author.
