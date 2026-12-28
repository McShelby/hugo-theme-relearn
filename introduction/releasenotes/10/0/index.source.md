---
params:
  disableToc: false
  hidden: true
  minHugoVersion: 0.170.0
title: Version 10.0
type: releasenotes
weight: 0
---

## 10.0.0 (XXXX-XX-XX) {#10-0-0}

### Hugo 0.170.0

- {{% badge style="hugo" %}}0.170.0{{% /badge %}} This release requires a newer Hugo version.

### Breaking

- {{% badge style="breaking" %}}Breaking{{% /badge %}} Version 10.0.0, the Decade Release, clears out ten years of baggage. It removes all features that triggered a `DEPRECATED` message during a build with the latest 9.x release, as well as the `UNSUPPORTED` hints for features that were already dropped. With 10.0.0, these messages are gone. Old usages simply stop working, either silently or with a build error.

  If your site builds on the latest 9.x release without `DEPRECATED`, `UNSUPPORTED` or `WARNING` messages from the theme, you can update to 10.0.0 without changing anything. Otherwise, [upgrade in steps](introduction/upgrade#planning-the-upgrade): update to the latest 9.x release first, fix the messages there, as each one names the replacement, and then update to 10.0.0.

  The removals are grouped by the part of your site they affect. Each names its replacement and links the migration instructions.

- {{% badge style="breaking" %}}Breaking{{% /badge %}} Removed from the shortcodes:

  - the `attachments` shortcode, use the [`resources` shortcode](shortcodes/resources) instead; see the [migration instructions](shortcodes/attachments#migration)
  - the `children` shortcode and the `params.children` front matter, use the [`pages` shortcode](shortcodes/pages) and the `params.pages` front matter instead; see the [migration instructions](shortcodes/children#migration)
  - the `expand` shortcode, use the [`details` shortcode](shortcodes/details) instead; see the [migration instructions](shortcodes/expand#migration)
  - the `notice` shortcode, use the [`callout` shortcode](shortcodes/callout) instead; see the [migration instructions](shortcodes/notice#migration)
  - the `iconposition` parameter of the [`button` shortcode](shortcodes/button), the icon is always shown in front of the title; see the [migration instructions](introduction/releasenotes/9#9-5-0)
  - the `target` parameter of the [`button` shortcode](shortcodes/button), use [link effects](authoring/linking/linkeffects) instead; see the [migration instructions](introduction/releasenotes/7#7-4-0)
  - the `name` parameter of the [`tab` shortcode](shortcodes/tabs), use `title` instead; see the [migration instructions](introduction/releasenotes/5#5-16-0)
  - delimiters around the formula of the [`math` shortcode](shortcodes/math), codefence and partial, which are now taken as part of the formula; remove them and set `displayMode` to `false` for an inline formula instead; see the [migration instructions](introduction/releasenotes/9#9-5-0)

- {{% badge style="breaking" %}}Breaking{{% /badge %}} Removed from links and images:

  - the `featherlight` [image effect](authoring/linking/imageeffects), use `lightbox` instead; see the [migration instructions](introduction/releasenotes/5#5-11-0)
  - links into another language written with a language prefix like `/pir/my-page`, and with them the option `enableLegacyLanguageLinks`, use the [`lang` query parameter](authoring/linking/pages) like `/my-page?lang=pir` instead; see the [migration instructions](introduction/releasenotes/9#9-2-0)
  - the `externalLinkTarget` front matter and option, use [`link.externalTarget`](authoring/frontmatter/linking#opening-links) instead; see the [migration instructions](introduction/releasenotes/9#9-6-0)

- {{% badge style="breaking" %}}Breaking{{% /badge %}} Removed from the front matter and options of pages and menus:

  - the `pre` and `post` front matter, use `menuPre` and `menuPost` instead; see the [migration instructions](introduction/releasenotes/5#5-0-0)
  - the `menuTitle` front matter for the title of a sidebar menu, use `linkTitle` instead; see the [migration instructions](introduction/releasenotes/9#9-1-0)
  - the options `versions`, `version` and `versionIndexURL`, use [Hugo's `versions`](configuration/sitemanagement/versioning) instead; see the [migration instructions](configuration/sitemanagement/versioning#migration-for-relearn-9)

- {{% badge style="breaking" %}}Breaking{{% /badge %}} Removed from the configuration of dependencies:

  - the `location` parameter of a dependency in your project configuration, query the `location` parameter inside your [dependency loader](configuration/customization/extending#adding-javascript-or-stylesheets-to-all-pages) instead; see the [migration instructions](introduction/releasenotes/5#5-27-0)
  - the `disable<Dependency>` front matter and options, like `disableMermaid`, use `<dependency>.disable` or `<dependency>.force` instead; see the [migration instructions](introduction/releasenotes/8#8-0-0)
  - the `disableMathJax` front matter and option, use `math` or `math.force` with the inverted value instead; see the [migration instructions](introduction/releasenotes/7#7-0-0)
  - options of Hugo's `transform.ToMath` function set directly in `math` of your front matter or project configuration, set them in [`math.toMath`](shortcodes/math#providing-options-for-katex) instead; see the [migration instructions](introduction/releasenotes/9#9-5-0)
  - the `customMermaidURL` front matter and option, [store your own version of the library](shortcodes/mermaid#using-a-different-version-of-the-mermaid-library) in the `assets` directory of your site instead; see the [migration instructions](introduction/releasenotes/9#9-2-0)
  - the `mermaidZoom` and `mermaidInitialize` front matter and options, use [`mermaid.zoom`](shortcodes/mermaid#configuring-pan-and-zoom) and [`mermaid.initialize`](shortcodes/mermaid#providing-initialization-options-for-the-mermaid-library) instead; see the [migration instructions](introduction/releasenotes/9#9-6-0)
  - the `customOpenapiURL` front matter and option, [store your own version of the library](shortcodes/openapi#using-a-different-version-of-the-swagger-ui-library) in the `assets` directory of your site instead; see the [migration instructions](introduction/releasenotes/9#9-2-0)

- {{% badge style="breaking" %}}Breaking{{% /badge %}} Removed from the branding:

  - the `relearn` [color variant](configuration/branding/colors#shipped-variants), use `relearn-light` instead; see the [migration instructions](introduction/releasenotes/9#9-3-0)
  - the `relearn-bright` [color variant](configuration/branding/colors#shipped-variants), copy `theme-relearn-bright.css` of an earlier release into your site's `assets/css` under a different name instead; see the [migration instructions](introduction/releasenotes/9#9-3-0)
  - the `chroma-neon.css` stylesheet, set `--CODE-theme` of your own variant to `unicorn-dark` instead; see the [migration instructions](introduction/releasenotes/9#9-7-0)
  - the `logo.direction` option, use [`logo.layout`](configuration/branding/logo#setting-layout-of-title--logo) with `sidebar-row` or `sidebar-column` instead; see the [migration instructions](introduction/releasenotes/9#9-2-0)
  - the `logo` option of a [variant](configuration/branding/colors#variant-parameters), set `params.logo` of the variant instead; see the [migration instructions](introduction/releasenotes/9#9-3-0)
  - the `link.underline` option, import the [`link-underlined` effect](configuration/publishing/accessibility#underlined-links) into your variant instead; see the [migration instructions](introduction/releasenotes/9#9-6-0)
  - the `assets/css/format-print-variables.css` file of your site, mark the values to keep on paper `!important` in your [print variant](configuration/branding/colors#theme-variant-print) instead; see the [migration instructions](introduction/releasenotes/9#9-7-0)
  - the `assets/css/format-html.css` and `assets/css/format-print.css` files of your site, move their rules into [`assets/css/custom.css`](configuration/customization/extending#simple-solution) instead, limited to an output format by `@media print` or `:root[data-r-output-format="print"]`; see the [migration instructions](introduction/releasenotes/9#9-7-0)

- {{% badge style="breaking" %}}Breaking{{% /badge %}} Removed from the templates and partials of your site:

  - a [custom search index template](configuration/sidebar/search#customizing-the-search-index-generation) returning JavaScript, return only the JSON data from a template ending in `.json` instead; see the [migration instructions](introduction/releasenotes/9#9-4-0)
  - the `assetbusting.gotmpl` and `assetbusting.hugo` partials, call `asset.gotmpl` instead; see the [migration instructions](introduction/releasenotes/9#9-1-0)
  - the `dependencies.gotmpl` partial, call `dependencies.html` instead; see the [migration instructions](introduction/releasenotes/8#8-0-0)
  - the `topbar/button/<NAME>.html` partials, call `topbar/element/<NAME>button.html` or configure the element in a `topbar<AREA>` option instead; see the [migration instructions](configuration/customization/topbar#migration-for-relearn-9)
  - the `topbar/area/<AREA>.html` templates of your site, configure the elements of the area in its `topbar<AREA>` option instead; see the [migration instructions](configuration/customization/topbar#migration-for-relearn-9)
  - the parameters of a topbar element's configuration given directly to your own [element templates](configuration/customization/topbar#defining-own-elements), read them from `element` instead, like `.element.onwidths`; see the [migration instructions](introduction/releasenotes/9#9-5-0)
  - parameters given next to `page` when calling one of the theme's topbar elements like `topbar/element/editbutton.html` from your templates, pass them as `element` instead; see the [migration instructions](introduction/releasenotes/9#9-5-0)
  - the fallback to `html` for [HTML based output format templates](configuration/customization/outputformats) not telling the theme their output format, set it with a `storeOutputFormat` block instead; see the [migration instructions](configuration/customization/outputformats#for-html-output-formats)

- {{% badge style="breaking" %}}Breaking{{% /badge %}} The template of the [dedicated search page](configuration/sidebar/search#customizing-the-search-page-layout) moved. If your site has its own `layouts/_relearn_searchpage/article.html`, move it to `layouts/_relearn/searchpage/article.html`; the old file is ignored without a message. If your CSS uses the class `_relearn_searchpage`, change its selector to `._relearn\/searchpage`.

- {{% badge style="breaking" %}}Breaking{{% /badge %}} The theme doesn't support the VS Code Front Matter CMS extension anymore and its snippets for the shortcodes are gone. If your `frontmatter.json` refers to the theme's `vscode-frontmatter` directory in `frontMatter.extends`, remove that entry.

### Change

- {{% badge style="change" %}}Change{{% /badge %}} [Links](authoring/linking/pages) to a page elsewhere in your site need its path now. Before, the name of the page was enough, but that could also lead to the wrong page or fail the build. This also applies to `menuPageRef` and the `pageRef` of your `sidebarmenus`. Use a path relative to the current page or one starting at your content directory, like `/log/third-day` instead of `third-day`. To find affected links, set [`link.errorlevel`](authoring/frontmatter/linking) to `warning`.

- {{% badge style="change" %}}Change{{% /badge %}} If your site has its own `layouts/list.html` or `layouts/list.print.html`, it now also applies to the taxonomy and term pages. To keep the theme's look for them, copy the theme's `layouts/all.html` to `layouts/taxonomy.html` and `layouts/term.html` in your site, and likewise its `layouts/all.print.html` to `layouts/taxonomy.print.html` and `layouts/term.print.html`. Your own `layouts/all.html` or `layouts/all.print.html` now applies to all pages.

- {{% badge style="change" %}}Change{{% /badge %}} Taxonomy and term pages are now shown with the [page design](configuration/customization/designs) like all other pages. If your site has its own `layouts/article.html`, it now applies to them as well, and a `type` given to them in their front matter or by a cascade selects the design of that type. Your design keeps showing their list of terms or pages as long as it calls `{{ partial "article-content.html" . }}`.

- {{% badge style="change" %}}Change{{% /badge %}} The theme has updated its Mermaid dependency to 13.0.0, which changes how your graphs look and are laid out. [ZenUML diagrams](shortcodes/mermaid) can now be drawn without an additional plugin.

  Check your graphs for the following:

  - Mermaid renamed its themes `default` and `dark` to `classic` and `classic-dark`; the old names now select new designs. If you've set `--MERMAID-theme` in your [color variant](configuration/branding/variants#modifying-variants) or a theme in a graph to one of them, use the new name to keep the appearance.
  - The option `look` has no effect anymore, and graphs set to the `elk` layout use Mermaid's default layout.
  - Labels only support simple formatting. Other HTML and math formulas are shown as text.
  - The popup menus of actors in sequence diagrams and icon packs you've registered yourself aren't available anymore. Font Awesome icons and click callbacks keep working.

  To keep your graphs as they are, [store Mermaid 12 in your site](shortcodes/mermaid#using-a-different-version-of-the-mermaid-library).

- {{% badge style="change" %}}Change{{% /badge %}} The experimental `orama-esm` search adapter is gone, as the [`orama` adapter](configuration/sidebar/search#experimental-adapters) does the same. If you've set `search.adapter.identifier` to `orama-esm`, set it to `orama` instead.

- {{% badge style="change" %}}Change{{% /badge %}} Hugo now bundles the theme's scripts, and with that writes a `jsconfig.json` into your project's `assets` directory. To keep it from doing so, add `build.noJSConfigInAssets: true` to your project configuration, as the [recommended Hugo settings](configuration/reference#hugo-configuration) do now.

- {{% badge style="change" %}}Change{{% /badge %}} The Ukrainian translation is now stored under the correct language code `uk` instead of `ua`. If your site uses `ua` as its language, set the `locale` of that language to `uk` in your project configuration. The language key, and with it your URLs and file names, can stay as they are.

- {{% badge style="change" %}}Change{{% /badge %}} The IDs the theme gives to tabs, boxes, and enlarged images and graphs are the same in every build now, so the option `disableRandomIds` is gone; remove it from your project configuration.

### New

- {{% badge style="new" %}}New{{% /badge %}} The new [`epub` output format](configuration/sitemanagement/outputformats#epub-support) writes the files of an EPUB for a page and its subpages, in the fonts and with the dividers your default variant prints with. The book and the episodes of a series have title pages of their own, showing their [covers](configuration/sitemanagement/outputformats#covers). You have to zip them yourself to get a book. A new topbar button shows the [book on your site](configuration/sitemanagement/outputformats#the-book-on-your-site) and [can be hidden](authoring/frontmatter/topbar#epub-button) with `disableEpubButton`.

- {{% badge style="new" %}}New{{% /badge %}} A page can now name its [own author](authoring/meta#author) with `params.author` in its front matter, which takes precedence over the [author of your site](configuration/sitemanagement/meta#site-author-information). Both can be given as a string or with `name` and `email`.

- {{% badge style="new" %}}New{{% /badge %}} The meta tags of a page tell more about it:

  - the copyright of your site, or the [page's own](authoring/meta#copyright) if set with `params.copyright` in its front matter
  - its [series](authoring/meta#series) and its place in it, if your site has a `series` taxonomy and the page sets `series_weight`

- {{% badge style="new" %}}New{{% /badge %}} The `--CODE-theme` of your color variant can now name any of [Hugo's syntax highlighting styles](https://gohugo.io/quick-reference/syntax-highlighting-styles/), like `dracula`, without providing a `chroma-<NAME>.css` file. See [how to change the syntax highlighting](configuration/branding/modules#change-syntax-highlighting) of your variant.

- {{% badge style="new" %}}New{{% /badge %}} Each warning and error of the theme now ends with its ID. Add the ID of a warning you've decided to live with to Hugo's `ignoreLogs` option to [stop it from showing](introduction/upgrade#planning-the-upgrade).
