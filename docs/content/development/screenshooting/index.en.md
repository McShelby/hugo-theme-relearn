---
categories:
- howto
description: How to recreate the screenshots of the repository and the docs
title: Screenshooting
weight: 5
---

The screenshots in the repository and in the docs are made by a script in the [infra repository](development/developing), so they can be redone whenever a change made them stale.

The screenshot and the thumbnail of the repository, which no other page shows:

![Screenshot](/images/screenshot.png?width=50%25&height=50%25)

![Thumbnail](/images/tn.png?width=50%25&height=50%25)

## Recreating Screenshots

Check out the infra repository next to the theme, as described in [Developing](development/developing), and run `npm ci` once in it. All following commands are executed from the root of the infra repository.

To recreate all screenshots, serving the docs on port 3132:

````shell
npm run screenshots
````

To list the names of all screenshots and the files each one writes:

````shell
npm run screenshots -- --help
````

To recreate only the named screenshots:

````shell
npm run screenshots -- --only=hero,shortcodes/tabs
````

To capture against a server you are already running:

````shell
npm run screenshots -- --base=http://localhost:1313
````

The images are written into your theme checkout. Commit them with the change that made them stale.

## Adding or Changing Screenshots

Every screenshot is declared in `tools/screenshots/shots.js` of the infra repository. The comment at its top explains what a screenshot can be told to do. A new shortcode page gets its preview without an entry of its own.
