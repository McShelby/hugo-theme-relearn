---
cascade:
- params:
    build:
      render: never
  target:
    path: /introduction/changelog/*/*/*
description: A theme for Hugo designed for documentation.
params:
  imageEffects:
    bg-white: false
    border: false
title: Hugo Relearn Theme
type: home
---
{{% replaceRE `\[Relearn\]\(\)` "[Relearn](https://github.com/McShelby/hugo-theme-relearn/)" %}}
{{< replaceRE "https://mcshelby.github.io/hugo-theme-relearn" "" >}}
{{< replaceRE `/index\.print\.html` "/?format=print" >}}
{{< include "/README.md" "true" >}}
{{< /replaceRE >}}
{{< /replaceRE >}}
{{% /replaceRE %}}