---
params:
  disableToc: false
  hidden: true
  minHugoVersion: 0.166.0
title: Version 9.7
type: releasenotes
weight: -7
---

## 9.7.0 (2026-12-21) {#9-7-0}

### Change

- {{% badge style="change" %}}Change{{% /badge %}} If your site has its own `assets/css/format-print-variables.css` to change the print variables, mark the values to keep on paper `!important` in your [print variant](configuration/branding/colors#theme-variant-print) instead. The file still works but issues a deprecation warning.

- {{% badge style="change" %}}Change{{% /badge %}} If your site has its own `assets/css/format-html.css` or `assets/css/format-print.css`, move their rules into [`assets/css/custom.css`](configuration/customization/extending#simple-solution), limited to an output format by `@media print` or `:root[data-r-output-format="print"]`. Both files still work but issue a deprecation warning.

- {{% badge style="change" %}}Change{{% /badge %}} If you've set `search.adapter.identifier` to `orama-esm`, set it to [`orama`](configuration/sidebar/search#experimental-adapters) instead, which does the same. The `orama-esm` adapter still works but issues a deprecation warning.

- {{% badge style="change" %}}Change{{% /badge %}} If your own variant sets `--CODE-theme` to `neon`, set it to `unicorn-dark` instead. To keep the old colors, copy `assets/css/chroma-neon.css` from the theme into your site's `assets/css` directory under a different name, like `chroma-my-neon.css`, and use that name in `--CODE-theme`. The `neon` stylesheet still works but issues a deprecation warning.
