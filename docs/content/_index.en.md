---
cascade:
- params:
    build:
      render: never
  target:
    path: /introduction/changelog/*/*/*
- params:
    epubCover:
      style: none
date: 2026-12-22
description: A theme for Hugo designed for documentation.
params:
  imageEffects:
    bg-white: false
    border: false
  version: 9.7.1
title: Hugo Relearn Theme
type: home
---
{{% replaceRE `\[Relearn\]\(\)` "[Relearn](https://github.com/McShelby/hugo-theme-relearn/)" %}}
{{< replaceRE "https://mcshelby.github.io/hugo-theme-relearn" "" >}}
{{< replaceRE `/index\.print\.html` "/?format=print" >}}
{{< replaceRE `<div align="center"` `<div style="text-align: center"` >}}
{{< include "/README.md" "true" >}}
{{< /replaceRE >}}
{{< /replaceRE >}}
{{< /replaceRE >}}
{{% /replaceRE %}}