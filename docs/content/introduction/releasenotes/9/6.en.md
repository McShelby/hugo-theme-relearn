---
params:
  disableToc: false
  hidden: true
  minHugoVersion: 0.166.0
title: Version 9.6
type: releasenotes
weight: -6
---

## 9.6.0 (2026-12-13) {#9-6-0}

### Change

- {{% badge style="change" %}}Change{{% /badge %}} The expanders of [collapsible menus](configuration/sidebar/menus#expander-for-submenus) are now shown at the end of their entries. To [show them at the start](configuration/sidebar/menus#expanders-at-the-start) again, import the `effect-menu-expander-start.css` effect into your variant.

- {{% badge style="change" %}}Change{{% /badge %}} The color variant [`neon`](configuration/branding/colors?variant=neon#shipped-variants) changes its look. Its sidebar gradient now spans the screen and continues into the topbar, fading out towards its end.

- {{% badge style="change" %}}Change{{% /badge %}} The glow around the page of the [color variants](configuration/branding/colors#shipped-variants) [`tome-light`](configuration/branding/colors?variant=tome-light#shipped-variants) and [`tome-dark`](configuration/branding/colors?variant=tome-dark#shipped-variants) is now set with `--PAGE-GLOWING-color`. If your own variant sets `--TOME-GLOW-color`, rename it.

- {{% badge style="change" %}}Change{{% /badge %}} The [tag](https://github.com/McShelby/hugo-theme-relearn/tags) of the latest release is now called `latest` instead of `x`. If you pin the theme to `x`, pin it to `latest` instead, as `x` was removed.

- {{% badge style="change" %}}Change{{% /badge %}} The options and front matter `mermaidZoom` and `mermaidInitialize` of the [`mermaid` shortcode](shortcodes/mermaid) moved to [`mermaid.zoom`](shortcodes/mermaid#configuring-pan-and-zoom) and [`mermaid.initialize`](shortcodes/mermaid#providing-initialization-options-for-the-mermaid-library), next to `mermaid.force`. The old names still work but issue a deprecation warning.

- {{% badge style="change" %}}Change{{% /badge %}} The option and front matter `externalLinkTarget` moved to [`link.externalTarget`](authoring/frontmatter/linking#opening-links), next to `link.errorlevel`. The old name still works but issues a deprecation warning.

- {{% badge style="change" %}}Change{{% /badge %}} The option `link.underline` is replaced by the [`link-underlined` effect](configuration/publishing/accessibility#underlined-links). Import it into your variant to underline the links in your content. The [color variants](configuration/branding/colors#shipped-variants) [`contrast-light`](configuration/branding/colors?variant=contrast-light#shipped-variants) and [`contrast-dark`](configuration/branding/colors?variant=contrast-dark#shipped-variants) now come with it. The old option still works but issues a deprecation warning.

- {{% badge style="change" %}}Change{{% /badge %}} The Lunr [search](configuration/sidebar/search#lunr) finds other forms of a word in every language whose language support has a stemmer, English included, so "installing" finds "install". It also applies everything the language support of your page's languages brings along, so a French search finds "élève" for "eleve", and finds words typed without their accents in Hungarian, Italian, Polish, Portuguese, Romanian, Spanish and Turkish. Your readers get more results than before.

### New

- {{% badge style="new" %}}New{{% /badge %}} The Lunr [search](configuration/sidebar/search) supports Persian.

- {{% badge style="new" %}}New{{% /badge %}} With the new [`search.exclude`](configuration/sidebar/search#excluding-pages) front matter, you can leave pages out of the results of the Lunr and Orama search.

- {{% badge style="new" %}}New{{% /badge %}} The Lunr [search](configuration/sidebar/search#lunr) suggests the word your readers most likely meant if they made a typo. Long result lists leave out pages that hardly match.

- {{% badge style="new" %}}New{{% /badge %}} The results of the Lunr and Orama [search](configuration/sidebar/search) now jump to the best matching section of a page. If you use your [own template for the search index](configuration/sidebar/search#customizing-the-search-index-generation), it has to provide the sections for this.

- {{% badge style="new" %}}New{{% /badge %}} The new [`hugo` search adapter](configuration/sidebar/search#hugo) uses the search index that Hugo {{% badge style="hugo" %}}0.172.0{{% /badge %}} or higher builds itself. Like Hugo's search, it is experimental, so its configuration may still change. It only works if your site is served by a web server, not if it is opened from the file system; Hugo [may support this](https://github.com/gohugoio/hugo/issues/15721) in the future.

- {{% badge style="new" %}}New{{% /badge %}} The [`badge` shortcode](shortcodes/badge#parameters) now takes `href`, `action` and `hint` like the [`button` shortcode](shortcodes/button#parameters), so a badge can link to a page or run an action.

- {{% badge style="new" %}}New{{% /badge %}} The expressions of the [`pages` shortcode](shortcodes/pages#functions) can now reach into lists and maps of your front matter: `nth` picks an element of a list and `key` a value of a map, so you can group, order and filter pages, for example, by the first entry of a list.

- {{% badge style="new" %}}New{{% /badge %}} The new [color variants](configuration/branding/colors#shipped-variants) [`book-light`](configuration/branding/colors?variant=book-light#shipped-variants) and [`book-dark`](configuration/branding/colors?variant=book-dark#shipped-variants) bring the colors of Tome without its glow, [`unicorn-light`](configuration/branding/colors?variant=unicorn-light#shipped-variants) and [`unicorn-dark`](configuration/branding/colors?variant=unicorn-dark#shipped-variants) the colors the new [`powder`](configuration/branding/colors?variant=powder#shipped-variants) and [`neon`](configuration/branding/colors?variant=neon#shipped-variants) without their glow.

- {{% badge style="new" %}}New{{% /badge %}} The new [color variants](configuration/branding/colors#shipped-variants) of the Pastel family bring soft colors for the seasons and festivals of the year. The Poesie family adds a scene of the season drawn around the content, after the [Poésieland](https://poesieland.github.io/) site.

- {{% badge style="new" %}}New{{% /badge %}} [Effects](configuration/branding/variants#effects) decorate a variant beyond its colors. Import them into your own variant to combine a glow, a winter scene or a faded or milky backdrop with any variant.

- {{% badge style="new" %}}New{{% /badge %}} A color variant can now list the variants and effects it [imports](configuration/branding/variants#imports) in its configuration, so a variant made of nothing but imports doesn't need a file of its own.

- {{% badge style="new" %}}New{{% /badge %}} A color variant can now be [chosen by a script](configuration/branding/colors#scripted-variants), for example by the current date or the time of day. The theme ships with scripts that choose a variant by the festivals and seasons of the current date, by the time of day or by chance.

- {{% badge style="new" %}}New{{% /badge %}} The names of the [color variants](configuration/branding/colors#parameters) and [dividers](configuration/branding/colors#dividers) in the variant switcher can now be translated by giving them an `i18n` key of your translation files.

- {{% badge style="new" %}}New{{% /badge %}} With the new [`forceDefaultThemeVariant` option](configuration/branding/colors#force-the-default-variant), the reader's selection is kept in the browser's session storage instead of its local storage, so every new visit starts with the first variant of `themeVariant` again, even if the reader selected another one before.
