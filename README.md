# satteri-callouts

[![version][version-badge]][version-link]
[![codecov][coverage-badge]][coverage]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![jsDocs.io][jsdocs-src]][jsdocs-href]

A [Satteri](https://satteri.bruits.org/docs/) HAST plugin for processing and rendering blockquote-based callouts.

## What is this?

This plugin adapts the callout behavior and theme conventions from [`rehype-callouts`](https://github.com/lin-stephanie/rehype-callouts) to Satteri's HAST plugin system, allowing you to use [Obsidian's callout syntax](https://help.obsidian.md/Editing+and+formatting/Callouts) to achieve the following features:

- Includes default callout types for multiple themes.
- Supports collapsible callouts with `-/+` and nested callouts.
- Optionally import stylesheets for corresponding themes.
- Allows custom titles with Markdown syntax.
- Customizable default callout types.
- Configurable new callout types.
- Configurable aliases for callout types.
- Configurable icon display.
- Configurable element tags and attributes.

## Installation

This package is [ESM only](https://gist.github.com/sindresorhus/a39789f98801d908bbc7ff3ecc99d99c). Its Satteri peer dependency accepts `^0.9.4 || ^0.10.0 || ^0.11.6`.

```sh
npm install satteri-callouts
yarn add satteri-callouts
pnpm add satteri-callouts
```

## Usage

Say `example.md` contains:

```md
<!-- Callout type names are case-insensitive: 'Note', 'NOTE', and 'note' are equivalent. -->

> [!note] This is a _non-collapsible_ callout
> Some content is displayed directly!

> [!WARNING]- This is a **collapsible** callout
> Some content shown after opening!
```

Choose your setup:

<details>
<summary>Node.js</summary>

Use Node.js 18 or later and save the example as `example.mjs`.

```js
// example.mjs
import { readFileSync } from 'node:fs'
// Install with: `pnpm add satteri`
import { markdownToHtml } from 'satteri'
import satteriCallouts from 'satteri-callouts'

const { html } = await markdownToHtml(readFileSync('example.md', 'utf8'), {
  hastPlugins: [
    // Without options
    satteriCallouts(),

    // With options
    // satteriCallouts({/* options */}),
  ],
})

console.log(html)
```

</details>

<details>
<summary>Astro 7+</summary>

```ts
// astro.config.ts
import { defineConfig } from 'astro/config'
// Install with: `pnpm add @astrojs/markdown-satteri`
import { satteri } from '@astrojs/markdown-satteri'
import satteriCallouts from 'satteri-callouts'

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  markdown: {
    processor: satteri({
      hastPlugins: [
        // Without options
        satteriCallouts(),

        // With options
        // satteriCallouts({/* options */}),
      ],
    }),
  },
})
```

</details>

Run `node example.mjs` or `pnpm dev`:

```html
<div class="callout" data-callout="note" data-collapsible="false">
  <div class="callout-title">
    <div class="callout-title-icon" aria-hidden="true">
      <!-- svg icon -->
    </div>
    <div class="callout-title-text">
      This is a <em>non-collapsible</em> callout
    </div>
  </div>
  <div class="callout-content">
    <p>Some content is displayed directly!</p>
  </div>
</div>

<details class="callout" data-callout="warning" data-collapsible="true">
  <summary class="callout-title">
    <div class="callout-title-icon" aria-hidden="true">
      <!-- svg icon -->
    </div>
    <div class="callout-title-text">
      This is a <strong>collapsible</strong> callout
    </div>
    <div class="callout-fold-icon" aria-hidden="true">
      <!-- svg icon -->
    </div>
  </summary>
  <div class="callout-content">
    <p>Some content shown after opening!</p>
  </div>
</details>
```

This plugin also processes blockquote callouts written as raw HTML in Markdown. See the [Example](#example-raw-html-blockquote-callouts) below for usage.

To convert Markdown to HTML in the browser, such as in an online editor or live preview, follow [Satteri's browser setup guide](https://satteri.bruits.org/docs/installation/#browser-usage).

## API

The default export is [`satteriCallouts`](#sattericalloutsoptions). See [Types](#types) for the named TypeScript exports.

### `satteriCallouts(options?)`

Creates a Satteri HAST plugin definition. Pass the returned plugin to `markdownToHtml` and `mdxToJs` through `hastPlugins`.

With Sätteri 0.11.6 or later, you can also pass the plugin to `markdownToHast` or `mdxToHast` through `hastPlugins` to get the transformed HAST tree.

###### Parameters

- `options` ([`UserOptions`](#useroptions), optional) — configuration

### `UserOptions`

Configuration (TypeScript type). All options are optional.

###### Fields

- `theme` (`'github' | 'obsidian' | 'vitepress' | 'docusaurus'`, default: `'obsidian'`) — default callout set and title casing.
- `callouts` ([`Record<string, CalloutConfig>`](https://github.com/lin-stephanie/satteri-callouts/blob/main/src/types.ts#L26), default: see [source code](https://github.com/lin-stephanie/satteri-callouts/tree/main/src/themes)) — configure default and custom callout types as key-value pairs, where each key is a callout type using characters ([a-z], [A-Z], [0-9]), underscores (\_), or hyphens (-), and each value specifies its default text and icon, e.g., `{'note': {title: 'custom title'}, 'custom-type': {title: 'new callout', indicator: '<svg ...">...</svg>'}}`.
- `aliases` (`Record<string, string[]>`, default: `{}`) — aliases for callout types, e.g., `{'note': ['n'], 'tip': ['t']}`.
- `showIndicator` (`boolean`, default: `true`) — whether to display type-specific icons before callout titles.
- `tags` ([`TagsConfig`](https://github.com/lin-stephanie/satteri-callouts/blob/main/src/types.ts#L52), default: all `div`) — HTML tag names for generated callout structure.
- `props` ([`PropsConfig`](https://github.com/lin-stephanie/satteri-callouts/blob/main/src/types.ts#L113), default: all `null`) — attributes for generated callout elements. Each entry accepts an object or a `(blockquote, type) => properties` callback, where `type` is the resolved callout type.
  - **Source attributes.** The plugin inherits attributes from raw HTML or from Markdown `{...}` syntax when Satteri's `features.attributes` is enabled. See [Satteri's attribute syntax](https://satteri.bruits.org/docs/features/#attributes), [raw HTML inheritance](#example-raw-html-blockquote-callouts), and [Markdown inheritance](#example-inherit-markdown-attributes).
  - **Classes.** Use `class` or `className` with a space-separated string or an array of strings. Configured classes replace the default class and merge with source classes without duplicates. See [class examples](#example-set-callout-class-names).
  - **Non-class attributes.** Precedence is configured values > source values > plugin defaults. See [attribute overrides](#example-override-callout-attributes).

## Styling

You can customize callout styles with class names or by importing one of the [theme-specific](#themes) stylesheets.

Import in JavaScript/TypeScript:

```ts
import 'satteri-callouts/theme/github'
// import 'satteri-callouts/theme/obsidian'
// import 'satteri-callouts/theme/vitepress'
// import 'satteri-callouts/theme/docusaurus'
```

Import in CSS:

```css
@import 'satteri-callouts/theme/github';
```

Import in Sass:

```scss
@use 'satteri-callouts/theme/github';
```

Directly include in HTML via CDN ([unpkg.com](https://unpkg.com) or [jsdelivr.net](https://www.jsdelivr.com/)):

```html
<link
  rel="stylesheet"
  href="https://unpkg.com/satteri-callouts/dist/themes/github/index.css"
/>
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/satteri-callouts/dist/themes/github/index.css"
/>
```

Customize callout colors with CSS custom properties:

```css
/* Using CSS custom properties for default callouts only */
:root {
  /* Customize default callout colors with: --callout-{type}-color-{light|dark}: <color> */
  --callout-note-color-light: pink;
  --callout-note-color-dark: #ffc0cb;
  --callout-tip-color-light: rgb(255, 192, 203);
  --callout-tip-color-dark: hsl(350, 100%, 88%);

  /* Docusaurus theme only: customize the left border color in both light and dark modes */
  --callout-note-border-color: #ff66ab;
}

/* Using attribute selectors for both default and custom callouts */
/* Custom callouts default to #888 if no color is set */
[data-callout='warning'],
[data-callout='custom'] {
  --rc-color-light: pink;
  --rc-color-dark: #ffc0cb;

  /* Docusaurus theme only */
  --rc-border-color: #ff66aa;
}
```

### Themes

This package provides callout styles compatible with [GitHub](https://github.com/orgs/community/discussions/16925), [Obsidian](https://help.obsidian.md/Editing+and+formatting/Callouts), [VitePress](https://vitepress.dev/guide/markdown#github-flavored-alerts), and [Docusaurus](https://docusaurus.io/docs/markdown-features/admonitions), with dark mode support via the `.dark` class. See the [source code](https://github.com/lin-stephanie/satteri-callouts/tree/main/src/themes) for details.

#### GitHub

![github](https://raw.githubusercontent.com/lin-stephanie/assets/refs/heads/main/rehype-callouts/github.png)

#### Obsidian

![obsidian](https://raw.githubusercontent.com/lin-stephanie/assets/refs/heads/main/rehype-callouts/obsidian.png)

#### VitePress

![vitepress](https://raw.githubusercontent.com/lin-stephanie/assets/refs/heads/main/rehype-callouts/vitepress.png)

#### Docusaurus

![docusaurus](https://raw.githubusercontent.com/lin-stephanie/assets/refs/heads/main/rehype-callouts/docusaurus.png)

## Examples

### Example: raw HTML blockquote callouts

Use the same `hastPlugins` setup when a Markdown file contains a raw HTML blockquote.

```html
<blockquote id="source" lang="en" class="source shared" data-callout="warning">
  <p>[!NOTE]</p>
  <p>Body</p>
</blockquote>
```

With `satteriCallouts({ showIndicator: false })`, the outer container inherits the blockquote's attributes.

```html
<div
  id="source"
  lang="en"
  data-callout="warning"
  class="callout source shared"
  data-collapsible="false"
>
  <div class="callout-title">
    <div class="callout-title-text">Note</div>
  </div>
  <div class="callout-content">
    <p>Body</p>
  </div>
</div>
```

### Example: inherit Markdown attributes

This example requires a supported Satteri version starting at `0.11.6`. Enable `features: { attributes: true }`. The first callout below uses an empty quote line to put the title and body in separate paragraphs. The second keeps them in one paragraph.

```md
> [!NOTE] Separate paragraphs {#heading .featured}
>
> Body {#body .lead}

> [!NOTE] Shared paragraph
> Body {#shared-body .lead}
```

The following HTML uses `satteriCallouts({ showIndicator: false })` to keep the output short.

```html
<div class="callout" data-callout="note" data-collapsible="false">
  <div id="heading" class="callout-title featured">
    <div class="callout-title-text">Separate paragraphs</div>
  </div>
  <div class="callout-content">
    <p id="body" class="lead">Body</p>
  </div>
</div>

<div class="callout" data-callout="note" data-collapsible="false">
  <div class="callout-title">
    <div class="callout-title-text">Shared paragraph</div>
  </div>
  <div class="callout-content">
    <p id="shared-body" class="lead">Body</p>
  </div>
</div>
```

### Example: set callout class names

Apply each `containerProps` object below to the [raw HTML blockquote example](#example-raw-html-blockquote-callouts), whose source classes are `source shared`.

| `containerProps`                                                  | Output `class`                   |
| ----------------------------------------------------------------- | -------------------------------- |
| Omitted, or `{ class: null }`                                     | `callout source shared`          |
| `{ class: 'compact featured' }`                                   | `source shared compact featured` |
| `{ class: 'shared compact', className: ['compact', 'featured'] }` | `source shared compact featured` |
| `{ class: '' }` or `{ className: [] }`                            | `source shared`                  |
| `{ className: ['callout', 'compact'] }`                           | `source shared callout compact`  |

### Example: override callout attributes

This configuration applies to the same [raw HTML blockquote](#example-raw-html-blockquote-callouts). The callback customizes Note callouts.

```js
const callouts = satteriCallouts({
  props: {
    containerProps(_, type) {
      if (type !== 'note') return null

      return {
        id: 'custom',
        lang: null,
        dataCallout: 'tip',
        dir: 'auto',
        style: '--rc-color-light:#fc7777; --rc-color-dark:#fa9292;',
      }
    },
  },
})
```

Pass `callouts` in `hastPlugins` to get the following outer tag.

```text
<div
  id="custom"
  data-callout="tip"
  dir="auto"
  style="--rc-color-light:#fc7777; --rc-color-dark:#fa9292;"
  class="callout source shared"
  data-collapsible="false"
>
```

The configured ID replaces the source ID, and `lang` is removed. `dataCallout` replaces the source `data-callout="warning"`, which itself took precedence over the plugin default `note`. This can change how a theme styles the callout. The title and icon still come from `[!NOTE]`.

## Types

This package is fully typed with [TypeScript](https://www.typescriptlang.org/). It exports the additional types `UserOptions`, `CalloutConfig`, `TagsConfig`, `PropsConfig` and `CreateProperties`. See [jsDocs.io](https://www.jsdocs.io/package/satteri-callouts) for type details.

## Contribution

If you see any errors or room for improvement on this plugin, feel free to open an [issues](https://github.com/lin-stephanie/satteri-callouts/issues) or [pull request](https://github.com/lin-stephanie/satteri-callouts/pulls) . Thank you in advance for contributing!

## License

[MIT](https://github.com/lin-stephanie/satteri-callouts/blob/main/LICENSE) © 2026-PRESENT [Stephanie Lin](https://github.com/lin-stephanie)

<!-- Badges -->

[version-badge]: https://img.shields.io/github/v/release/lin-stephanie/satteri-callouts?label=release&style=flat&colorA=080f12&colorB=f87171
[version-link]: https://github.com/lin-stephanie/satteri-callouts/releases
[coverage-badge]: https://img.shields.io/codecov/c/github/lin-stephanie/satteri-callouts?style=flat&colorA=080f12&colorB=f87171
[coverage]: https://codecov.io/github/lin-stephanie/satteri-callouts
[npm-downloads-src]: https://img.shields.io/npm/dm/satteri-callouts?style=flat&colorA=080f12&colorB=f87171
[npm-downloads-href]: https://npmjs.com/package/satteri-callouts
[jsdocs-src]: https://img.shields.io/badge/jsdocs-reference-080f12?style=flat&colorA=080f12&colorB=f87171
[jsdocs-href]: https://www.jsdocs.io/package/satteri-callouts
