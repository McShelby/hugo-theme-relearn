---
categories:
- howto
description: Configure the header and footer
options:
- disableLandingPageButton
- landingPageName
- showVisitedLinks
title: Header & Footer
weight: 2
---

## Title & Logo

See the [title & logo configuration](configuration/branding/logo#changing-the-title) on how to set a title and a logo.

## Home Button Configuration

By default, the theme displays a home button between search form and navigation menu. The Home button serves as an alternative to clicking the logo.

{{% badge style="option" %}}Option{{% /badge %}} To hide the Home button on the left menu, set `disableLandingPageButton` to `true`.

![The menu with the Home button](home_button_defaults.png?width=300px&classes=inline)
![The same menu with the Home button hidden](home_button_hidden.png?width=300px&classes=inline)

{{< multiconfig file=hugo section=params >}}
disableLandingPageButton = true
{{< /multiconfig >}}

{{% badge style="option" %}}Option{{% /badge %}} To change its icon or text, configure the `landingPageName` for your defined languages.

{{< multiconfig file=hugo >}}
[languages]
  [languages.en]
    [languages.en.params]
      landingPageName = '<i class="fa-fw fas fa-home"></i> Home'

  [languages.pir]
    [languages.pir.params]
      landingPageName = '<i class="fa-fw fas fa-home"></i> Arrr! Homme'
{{< /multiconfig >}}

If this option isn't set for a specific language, it will use these default values

{{< multiconfig file=hugo section=params >}}
landingPageName = '<i class="fa-fw fas fa-home"></i> Home'
{{< /multiconfig >}}

For a free configuration of the header menus, see [configuration of the sidebar menus](/configuration/sidebar/menus#defining-sidebar-menus).

## History

{{% badge style="option" %}}Option{{% /badge %}} Set `showVisitedLinks` to `true` to see checkmarks next to visited pages in the main menu. This also adds a history clearer button at the bottom of the menu to remove all checkmarks.

> [!note]
> The visited pages will be [stored in the reader's browser](configuration/publishing/storedinformation).

If you want to have more control, where the history clearer is positioned or you want to configure a different icon, see the [chapter on sidebar configuration](configuration/sidebar/menus#defining-sidebar-menus).

Note that checkmarks will disappear if you rebuild your site, as the page IDs may change.

{{< multiconfig file=hugo section=params >}}
showVisitedLinks = true
{{< /multiconfig >}}

## Footer

To change the menu footer, edit the `layouts/_partials/menu-footer.html` file. Check out the [Partials section](configuration/customization/partials) for more ways to customize your site.
