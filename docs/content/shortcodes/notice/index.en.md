---
categories:
- howto
- reference
description: Boxes to help you structure your page
params:
  hidden: true
title: Notice
---

> [!warning]
> This shortcode was removed in favor of the [`callout` shortcode](shortcodes/callout). See [migration instructions](#migration) below.

The `notice` shortcode showed boxes with configurable color, title and icon.

## Migration

The [`callout` shortcode](shortcodes/callout) is the same shortcode under a new name. It takes the same parameters at the same positions.

To migrate your pages, rename the calls from `notice` to `callout`. If you call the shortcode from your own partials, rename `shortcodes/notice.html` to `shortcodes/callout.html`.

The box written by the `callout` shortcode carries the CSS class `callout` instead of `notices`. If you styled the box in your own CSS, adapt your selectors.

## Parameters

The parameters are the same as for the [`callout` shortcode](shortcodes/callout#parameters).
