---
categories:
- reference
description: All configuration options for the Relearn theme
params:
  search:
    relevance: 0.1
title: Options Reference
weight: 7
---

This page explains how to configure the Relearn theme in your project configuration.

In addition to [Hugo's standard options](https://gohugo.io/getting-started/configuration/#all-configuration-settings), the Relearn theme offers extra settings listed here.

Throughout the documentation, theme-specific options are marked with a {{% badge style="option" %}}Option{{% /badge %}} badge.

Add theme options to the `params` section of your project configuration. For example:

{{< multiconfig file=hugo section=params >}}
math = true
{{< /multiconfig >}}

## Index

{{% taxonomy "options" "3" %}}

## Hugo Configuration

Some features of the theme rely on Hugo's own settings. Add these to your project configuration. What each one is for is described in the [annotated example](#annotated-hugo-configuration) below.

{{< multiconfig file=hugo >}}
{{% include "content/configuration/reference/recommended.yaml" %}}
{{< /multiconfig >}}

## Theme Configuration

Here's a list of all available options with example values. Default values are described in the [annotated example](#annotated-theme-configuration) below in each option's documentation.

{{< multiconfig file=hugo section=params >}}
{{% include "config/_default/params.yaml" %}}
{{< /multiconfig >}}

## Annotated Hugo Configuration

````yaml {title="hugo.yaml"}
{{% include "content/configuration/reference/recommended.yaml" %}}
````

## Annotated Theme Configuration

````yaml {title="hugo.yaml"}
params:
{{% include "config/_default/params.yaml" %}}
````
