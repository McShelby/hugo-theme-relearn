---
categories:
- howto
description: Colors of syntax highlighting and 3rd-party modules
title: Module Theming
weight: 4
---

## Change Syntax Highlighting

If you want to switch the syntax highlighting theme together with your color variant, first you need to configure your installation [according to Hugo's documentation](https://gohugo.io/content-management/syntax-highlighting/#generate-syntax-highlighter-css) to highlight with a stylesheet instead of inline styles.

{{< multiconfig file=hugo >}}
markup.highlight.noClasses=false
{{< /multiconfig >}}

Then set `--CODE-theme` in your color variant stylesheet file to the name of one of [Hugo's syntax highlighting styles](https://gohugo.io/quick-reference/syntax-highlighting-styles/). The theme generates the stylesheet for it.

````css {title="assets/css/theme-my-branding.css"}
@import "theme-relearn-light.css";
:root {
  --CODE-theme: dracula; /* name of a syntax highlighting style */
}
````

If you want to adjust a style, provide it as a file `assets/css/chroma-<NAME>.css` and set `--CODE-theme: <NAME>`. A file takes precedence over a style of the same name, as do the theme's shipped files. Hugo can generate one for you to start from.

````shell
hugo gen chromastyles --style=monokai > assets/css/chroma-mycode.css
````

## Change 3rd-Party Libraries Theming

Some of the shipped shortcodes are using 3rd-party libraries. See the individual shortcode documentation on how to change their theming.

- [`mermaid` shortcode](shortcodes/mermaid#setting-a-specific-mermaid-theme)
- [`openapi` shortcode](shortcodes/openapi#setting-a-specific-swagger-ui-theme)
