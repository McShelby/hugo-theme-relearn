# CLAUDE.md

This file provides guidance for AI agents when working with code in this repository.

## Overview

Hugo Relearn Theme is a documentation theme for the static site generator [Hugo](https://github.com/gohugoio/hugo), forked from the [Learn](https://github.com/matcornic/hugo-theme-learn) theme. It's designed for creating documentation sites with features like multilingual support, dark mode, search, print support, and extensive shortcodes.

This projects contains its documentation in `docs` which is built with Hugo and the theme itself (eat your own dogfood). A simplified example to be used as a starting point for new users is in `exampleSite`.

### Testing the Theme

For build validation use the one-shot build — it exits on its own, where the server never does.

```bash
cd docs && hugo build -d public.agent --noBuildLock --printPathWarnings --printI18nWarnings --cleanDestinationDir --logLevel info
```

The generated HTML is written to `docs/public.agent/` and can be inspected with `Grep` or `Read` tools directly — no need to spawn a subagent for parsing.

The user starts Hugo webserver on the default port (1313). This is prohibited for AI agents which _must_ use port 3131. The port is a server option; `hugo build` has none — see `.claude/skills/hugo/SKILL.md`.

```bash
cd docs && hugo server -p 3131 -d public.agent --noBuildLock
```

The user's webserver serves `docs/public/` from disk. AI agents _must_ pass `-d public.agent` to every build and server run, so their output never lands in the files the user is browsing.

The user's webserver also holds `docs/.hugo_build.lock` for as long as it runs. AI agents _must_ pass `--noBuildLock` to every build and server run, or it silently waits for the user's server to stop.

**Known pre-existing warnings** in this repo (not caused by template changes, safe to ignore):
- `i18n|MISSING_TRANSLATION|en|frontmatter`, `|option`, `|options`
- `Remote resource couldn't be fetched` for the infra repo URL — a link check that needs network access

### Configurations

During development cycles, the server is started without an environment option which effectivley only loads the **_default** configuration.

The following other environments are available:

- **testing** - makes output deterministic so it can be compared byte for byte; used by the test suite in the infra repo
- **github** - used to release the site on GitHub Pages
- **dev** - used to generate the site similar to GitHub Pages but usable locally
- **performance** - disables all performance intensive features to make building as fast as possible

To run a specifig configuration

```bash
cd docs && hugo build -e performance -d public.agent --noBuildLock
```

### Debugging

If necessary to find a problem, add debug output into the templates.

- To write to the console

  ````go
  {{ warnf "%d %q" math.Counter $thing_to_see }}
  ````

- To write into the resulting HTML (this only works in templates that don't `return` at the end)

  ````go
  {{ printf "\n%d %q" math.Counter $thing_to_see }}
  ````

## Tools

Tests and tooling live in a separate repository,
[hugo-theme-relearn-infra](https://github.com/McShelby/hugo-theme-relearn-infra),
checked out as a sibling of this one. This repository holds what is shipped to
theme users, plus what acts on this repository - the workflows, their actions
and the git hooks, none of which can live anywhere else.

```
repos/
  hugo-theme-relearn/         # this repo - shipped, plus its own CI
  hugo-theme-relearn-infra/   # tests, screenshots, the test procedure
```

All test runs are triggered from this repository; infra triggers nothing. A
change spanning both is pushed to infra first and here second.

### Tests

```bash
cd ../hugo-theme-relearn-infra
npm ci
npm test
```

### Screenshots Tool

For development, a tool to automatically generate screenshots for the docs can be run with

```bash
cd ../hugo-theme-relearn-infra
npm ci
npm run screenshots
npm run screenshots -- --only=demo,shortcodes/tabs   # only the named shots
```

### Font Versions Tool

A vendored font declares its own version inside the file. Read it rather than
leaving the component in `docs/data/relearn/thirdparty.toml` without one - the
distributor's numbering describes their packaging, not the font.

```bash
cd ../hugo-theme-relearn-infra
npm ci
npm run fontversion
```

### Font Weight Tool

The vendored Roboto Flex has its weight axis shifted, so the theme's CSS can
ask for 400/500/700 while the font draws what it drew for 300/400/700. Rerun
it after every update of the font, before committing the files.

```bash
cd ../hugo-theme-relearn-infra
npm ci
npm run fontweight
```

### Chroma Styles Tool

Regenerates the `chroma-*.css` stylesheets with the Hugo at hand, from the
command each names in its first line, and adjusts them to the variants. Commit
Chroma's output and the adjustments separately. An adjustment belongs in the
tool, or the next run drops it.

```bash
cd ../hugo-theme-relearn-infra
npm ci
npm run chromastyles -- --generated   # commit Chroma's output
npm run chromastyles                  # commit the adjustments
```

### Vendor Tool

Vendors a release of a component into the files it already has, and writes
its `version` and `purl` into `docs/data/relearn/thirdparty.toml`, whose
header documents the keys that steer it. The `vendor-update` workflow runs the
check weekly, opening an issue per update and a pull request for each one the
tool can vendor.

```bash
cd ../hugo-theme-relearn-infra
npm ci
npm run vendor                     # what is outdated
npm run vendor -- Mermaid          # vendor its update
npm run sbom:update
```

### Test Hugo Tool

Builds any site with the theme in the `testing` environment and a chosen Hugo
version (`latest` by default, `min`, or a version number), writing output, log
and template metrics into `public.<theme version>+hugo.<hugo version>/` inside
the site. Install it once as a global command, then run it from the site's
directory:

```bash
cd ../hugo-theme-relearn-infra
npm install -g .
cd <site>
test-hugo min
```

### EPUB Tool

Makes a book of the files the `epub` output format writes, which Hugo can't zip,
and turns their diagrams into pictures. Takes the directory of a built site or
the address of a running one. Everything else about a book is decided in the
theme.

```bash
cd ../hugo-theme-relearn-infra
npm ci
npm run epub -- ../my-site/public/story/epub story.epub
```

## Architecture

### Directory Structure

- **layouts/** - Hugo templates in Hugo's template structure; base layouts (baseof.html, all.html, article.html, etc.) sit at its root
  - **_markup/** - Render hooks
  - **_partials/** - Reusable template partials
    - **_relearn/** - Core theme helper functions (.gotmpl files)
  - **_shortcodes/** - Theme shortcodes (badge, button, card, tabs, mermaid, etc.)
  - **chapter/**, **home/** - Specialized page layouts

- **assets/** - Source files processed by Hugo Pipes
  - **css/** - Stylesheets including theme variants and chroma syntax highlighting
  - **js/** - JavaScript modules (theme-boot/, theme-defer/, search, etc.)

- **i18n/** - Translation files (.toml) for 26+ languages

- **archetypes/** - Content templates (default.md, chapter.md, home.md)

- **exampleSite/** - Full demo site used for development
  - **config/_default/** - Base configuration
  - **config/testing/**, **config/github/**, etc. - Environment-specific configs

- **docs/** - Documentation site source (separate from exampleSite)
  - **config/_default/** - Base configuration
  - **config/testing/**, **config/github/**, etc. - Environment-specific configs

### Key Template Concepts

**Partials in `layouts/_partials/_relearn/`:**
- `.gotmpl` extension indicates Hugo template functions
- Core utilities: `boxStyle`, `decoratedLink`, `imageAttributes`, `linkAttributes`, `menuObject`, `dependencies`
- These are helper functions, not rendered partials

**Shortcodes:**
- Highly modular - each shortcode in `layouts/_shortcodes/`
- Support both inline and block syntax
- Examples: badge, button, callout, card/cards, details, icon, include, math, mermaid, openapi, tab/tabs, tree

**Dependencies System:**
- Theme uses a dependency loading system defined in `hugo.yaml` under `params.relearn.dependencies`
- Dependencies: Math, Mermaid, OpenApi, Search, Theme
- Loaded on-demand based on shortcode usage

### Output Formats

Theme supports custom output formats:
- **print** - Printable versions of pages
- **epub** - Files of an EPUB, one directory per book; rendered from the same page tree as print (`_relearn/pageTree.gotmpl`), published by `all.epub.html` file by file, as Hugo's minifier would break the XHTML; `index.html` and `cover-*.html` show the covers on the site, where no reading app turns the pages
- **source** - Markdown source view
- Define in `hugo.yaml` under `outputFormats`

### Theming System

**Color Variants:**
- Multiple built-in variants in `assets/css/theme-*.css`
- Variants: relearn-light, relearn-dark, learn, neon, blue, green, red, zen-light, zen-dark, contrast-light, contrast-dark, tome-light, tome-dark
- Users can switch variants via the topbar
- Base theme variables in `assets/css/theme-core/variables.css`

**Chroma Syntax Highlighting:**
- Separate chroma stylesheets for each variant: `chroma-*.css`

### Search Implementation

- Two search engines supported: Lunr and Orama
- Search modules in `assets/js/theme-search/`: the search box and page in `index.js`, one `adapter/<identifier>.js` per engine. `dependencies/search.html` generates the module that imports the adapter of the site and bundles it into one script, named by its content, so sites whose bundles come out alike share it; an adapter needs its partial `dependencies/search-<identifier>.html`, which may add imports, `params`, `shims` and an `importContext`
- Search index generated at build time via `_relearn_searchindex.json`

### JavaScript Architecture

- **theme-boot/** - Theme JavaScript that runs parser blocking in the head, before the first paint
- **theme-defer/** - Theme JavaScript that runs deferred, once the document is parsed
- Both are ES modules, each bundled by Hugo's `js.Build` into one classic script, so they also run from `file://`; their `index.js` starts the parts in order. The two bundles meet only at `window.relearn`; inside theme-defer the parts talk through the private bus in `core.js`
- A script learns its configuration by when a value is settled: one that differs between the pages sharing a bundle, like the language of a bundle shared by all sites, is a `data-*` attribute of its `<script>` element with the ID `R-<feature>-page-config`, found by that ID, as `document.currentScript` is `null` in a module; one alike for all those pages and known while building goes into the bundle as `js.Build` `params`; one of the site only known once all pages are rendered goes into a JSON block `R-<feature>-site-config` inside `templates.Defer`, generated once for all pages. Page values never go into the deferred block, and get no JSON block of their own
- Modular dependencies loaded from subdirectories:
  - `auto-complete/` - Search autocomplete
  - `clipboard/` - Copy-to-clipboard
  - `lunr/`, `orama/` - Search engines
  - `katex/`, `mermaid/`, `d3/` - Feature libraries

## Code Quality Standards

### Commit Message Format

Use [conventional commit](https://www.conventionalcommits.org/en/v1.0.0/) format: `type(scope): description #issue`, always with a scope. The git history before this rule puts the scope in the type's place; don't copy from it. Release commits are the only exception; the release workflow writes them as `Release <version>`.

Pick the type by asking these questions in order; the first one answered with yes gives the type:

| Question | If Yes → Type |
| --- | --- |
| Reverts a previous commit? | revert |
| Bug fix (incl. security dependency patches)? | fix |
| New, changed, or removed behavior in API/UI? | feat |
| Performance improvement? | perf |
| Code restructuring without behavior change? | refactor |
| Deployment, infrastructure, or backups? | ops |
| CI pipeline config only? | ci |
| Build tooling, dependencies, versions? | build |
| Tests only? | test |
| Documentation only? | docs |
| Code formatting only (not CSS)? | style |
| Anything else | chore |
| *Breaks existing consumers?* | *add ! to any type* |

Common scopes:
- **Common:** browser, shortcodes, theme
- **Features:** a11y, archetypes, alias, generator, i18n, mobile, print, rss, variant
- **Structure:** favicon, search, menu, history, scrollbar, nav, toc, clipboard, syntaxhighlight, boxes, table
- **Shortcodes:** badge, button, callout, details, icon, include, math, mermaid, openapi, piratify, siteparam, tabs

Example: `feat(table): make columns sortable #1339`

Issue titles are not conventional commits. They start with the affected part: `table: make columns sortable`, `docs: write commit messages with type and scope`.

### Development Principles

- **Convention over configuration** - Site should work with minimal configuration
- **Stay close to Hugo** - Follow Hugo patterns and conventions
- **No build tools** - Avoid npm/preprocessing for theme itself (contributors may not be front-end developers)
- **Document features** - New features require documentation and release notes entries
- **Backwards compatibility** - Don't break existing features unless necessary
- **Clean output** - Remove console errors, check HTML whitespace and indentation

### Git Hooks

Python-based git hooks in `.githooks/`. They act on this repository, so they
stay here rather than moving to the infra repo, and are installed into
`.git/hooks/`:

```sh
# .git/hooks/post-commit
#!/bin/sh
python3 .githooks/post-commit.py
```

- `post-commit.py` - stamps the commit hash into `layouts/_partials/version.txt`

## Important Files

- **hugo.yaml** - Theme configuration and module requirements
- **theme.toml** - Theme metadata (name, features, Hugo version)
- **go.mod** - Hugo module definition
- **.prettierrc.json** / **.prettierignore** - Code formatting (Prettier)
- **.editorconfig** - Editor configuration
- **CHANGELOG.md** - Detailed version history

## Content Development

### Front Matter

Standard front matter for content is in YAML format:

````yaml
---
title: Page Title
weight: 10  # Ordering in sidebar
---
````

### Page Types

- **Home** - Site landing page (uses `layouts/home/`)
- **Chapter** - Section pages (uses `layouts/chapter/`)
- **Default** - Regular content pages

### Multilingual Sites

- Translation files in `i18n/*.toml`
- Content organized by language code: `content/en/`, `content/de/`, etc.
- Set `defaultContentLanguage` in hugo.yaml

## Testing

The automated suite lives in the infra repo; run `npm test` from there. It runs
its parts cheapest first and stops at the first failure. What those parts are,
along with cases, layers, axes and sequences, is documented in
`docs/content/development/testing/index.en.md`.

What matters when changing the theme:

- Regenerate baselines with `npm run golden:update`, then read the diff - it
  *is* the test result. Commit it with the change that caused it.
- A baseline belongs to the Hugo that produced it, recorded in `hugo.txt`. Only
  `path` and `latest` compare; anything else drops to the build layer.
- A `WARN` or `ERROR` fails a build unless a warnings baseline lists it. Those
  entries are accepted defects - delete one when its issue is fixed.
- Output must be identical on Windows and Linux. A template's own line endings
  must never reach the content stream.
- Vendoring a third-party file means editing
  `docs/data/relearn/thirdparty.toml` in the same commit, then
  `npm run sbom:update`. The suite fails on a declaration that does not match
  the tree, and on a stale `sbom.cdx.json`.

### What the Suite Cannot Check

Verify these by hand against the `docs` site:

- Search functionality (both Lunr and Orama)
- Print output
- Theme variant switching
- Shortcodes rendering
- Mobile responsiveness
- Multilingual navigation
- No console errors

## Release Process

Releases happen directly from the `main` branch without prior notice. Every commit to `main` must be production-ready and result in a releasable version.
