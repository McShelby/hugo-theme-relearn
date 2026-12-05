---
categories:
- explanation
description: How to apply effects to your links
frontmatter:
- linkEffects
title: Link Effects
weight: 2
---

The theme offers [effects](authoring/markdown#link-effects) for your linked links.

You can [define additional custom link effects and set defaults](configuration/customization/linkeffects) in your configuration.

The default link effects shipped with the theme are

| Name     | Description                                                                  |
| -------- | ---------------------------------------------------------------------------- |
| download | Causes the linked resource to be downloaded instead of shown in your browser.<br><br>- `false`: a usual link sending you to the location in your browser<br>- `true`: a link to download the resource<br>- _&lt;string&gt;_: a link to download the resource with the given filename |
| target   | Whether to show the link in a separate browser tab.<br><br>- `false`: shown in the same tab<br>- _&lt;string&gt;_: [a valid `a` `target` value](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/a#target)<br><br>If the URL is external and [`link.externalTarget` is set](authoring/frontmatter/linking#opening-links), it replaces the value of the link effect configured on the same level (eg. in your project configuration or in the page's front matter). Nervertheless the resulting value can still be overwritten by the URL query parameter. |

One way to use them is to add them as URL query parameter to each individual link.

This can become cumbersome to be done consistently for the whole site. Instead, you can [configure the defaults](configuration/customization/linkeffects) in your project configuration as well as overriding these defaults in a page's front matter.

## Effect Priority

Link effects are applied in the following priority order (lowest to highest):

1. Built-in defaults
2. Site-wide configuration in your project configuration
3. Page front matter configuration
4. URL query parameters
5. Template caller `attributes` parameter (highest priority)

Explicitly set URL query parameter will override the defaults set for a page or your site. When calling the link partial directly from templates, effects passed via the `attributes` parameter have the highest priority and will override all other settings.

If an effect accepts boolean values, only setting the parameter name without a value in the URL will set it to `true`.

Without any settings in your project configuration, `linkEffects` defaults to

{{< multiconfig >}}
linkEffects.download = false
linkEffects.target = false
{{< /multiconfig >}}

{{% badge style="frontmatter" %}}Front Matter{{% /badge %}} This can be overridden in a pages front matter for example by

{{< multiconfig fm=true section=params >}}
linkEffects.target = '_blank'
{{< /multiconfig >}}

Or by explicitly override settings by URL query parameter

````md {title="URL"}
[Magic in new window](images/magic.gif?target=_self)
````

The settings applied to the above link would be

{{< multiconfig >}}
linkEffects.download = false
linkEffects.target = '_self'
{{< /multiconfig >}}

## Template Usage

When calling the link partial directly from templates, you can pass effect preferences via the `attributes` parameter. Effect names can be prefixed with `no` to disable them.

````go {title="Template"}
{{- $attributes := dict "class" "download" }}
{{ partial "shortcodes/link.html" (dict "page" . "url" "file.pdf" "content" "Download PDF" "attributes" $attributes) }}
````

This approach has the highest priority and will override all other effect settings, including URL query parameters. Effect classes are processed but not added to the final HTML `class` attribute. Non-effect classes pass through unchanged.

For example, `class = "download custom-link-class"` will enable the download effect and add `custom-link-class` to the HTML output, but `download` will not appear in the final class attribute.
