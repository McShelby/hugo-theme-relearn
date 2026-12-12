---
categories:
- explanation
- howto
description: What the theme does to be usable by everyone
title: Accessibility
weight: 1
---
{{% replaceRE "https://mcshelby.github.io/hugo-theme-relearn/" "" %}}
{{< include "/ACCESSIBILITY.md" "true" >}}
{{% /replaceRE %}}

## Underlined Links

By default, links in your content are told apart from the text around them only by their color. Readers who can not distinguish these colors don't see that there is a link.

The [contrast variants](configuration/branding/colors#shipped-variants) also underline them. Import the `link-underlined` [effect](configuration/branding/variants#effects) into your variant to do the same. This affects the links in your content, not the menu or the topbar, and not what looks like a control of its own, like buttons or cards.

{{< multiconfig file=hugo section=params >}}
themeVariant = [
	{ identifier = 'my-relearn-light', imports = [ 'theme-relearn-light.css', 'effect-link-underlined.css' ] }
]
{{< /multiconfig >}}
