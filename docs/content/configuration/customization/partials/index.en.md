---
categories:
- explanation
description: Modifying partials to your needs
title: Partials
weight: 1
---

## Usable Partials

You can call other partials from `themes/hugo-theme-relearn/` besides those in `themes/hugo-theme-relearn/layouts/_partials/_relearn`. However, using partials not mentioned as customizable below might make future updates more challenging.

## Customizable Partials

The Relearn theme allows you to customize various parts of the theme by overriding partials. This makes the theme highly configurable.

A good rule to follow: The less code a partial contains, the easier it will be to update the theme in the future.

Here's a list of partials you can safely override:

- `layouts/_partials/content.html`: The main content of a page. Override this to display additonal page metadata.

- `layouts/_partials/content-header.html`: The header above the title. By default, it shows tags, but you can change this.

- `layouts/_partials/content-footer.html`: The footer below the content. By default, it shows author info, modification dates, and categories. You can customize this.

- `layouts/_partials/custom-header.html`: For adding custom CSS. Remember to include the `style` HTML tag.

- `layouts/_partials/custom-footer.html`: For adding custom JavaScript. Remember to include the `script` HTML tag.

- `layouts/_partials/epub-titlepage.html`: The title page of an [EPUB](configuration/sitemanagement/outputformats#epub-support), written as XHTML. By default, it shows the logo, title, description, author, series, date, version and copyright.

- `layouts/_partials/favicon.html`: The favicon. You should definitely customize this.

- `layouts/_partials/heading.html`: the page's title headings

- `layouts/_partials/heading-pre.html`: Add content before the page's title headings. Remember to consider the `headingPre` front matter.

- `layouts/_partials/heading-post.html`: Add content after the page's title headings. Remember to consider the `headingPost` front matter.

- `layouts/_partials/logo.html`: The logo in the top left corner. You should customize this.

- `layouts/_partials/menu-pre.html`: Add content before menu items. Remember to consider the `menuPre` front matter.

- `layouts/_partials/menu-post.html`: Add content after menu items. Remember to consider the `menuPost` front matter.

- `layouts/_partials/menu-footer.html`: The footer of the left menu.

You can override other partials from `themes/hugo-theme-relearn/`, but be careful as this might make future updates more difficult.
