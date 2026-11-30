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
{{% replaceRE "https://mcshelby.github.io/hugo-theme-relearn/" "" %}}
{{< include "README.md" "true" >}}
{{% /replaceRE %}}