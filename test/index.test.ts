import { readFileSync } from 'node:fs'

import { fromHtml } from 'hast-util-from-html'
import { minifyWhitespace } from 'hast-util-minify-whitespace'
import { toHtml } from 'hast-util-to-html'
import { markdownToHtml, type Features } from 'satteri'
import { test, expect } from 'vitest'

import satteriCallouts from '../src/index.js'

import type { UserOptions } from '../src/types.js'

interface FixtureOptions {
  inputFormat?: 'md' | 'html'
  features?: Features
  skip?: boolean
  assertHtml?: (html: string) => void
}

function run(
  name: string,
  options?: UserOptions,
  fixtureOptions: FixtureOptions = {}
) {
  test.skipIf(fixtureOptions.skip ?? false)(name, async () =>
    expectFixtureOutput(name, options, fixtureOptions)
  )
}

async function expectFixtureOutput(
  name: string,
  options: UserOptions | undefined,
  { inputFormat = 'md', features, assertHtml }: FixtureOptions
) {
  const inputPath = `./test/fixtures/${name}/input.${inputFormat}`
  const input = readFileSync(inputPath, 'utf8')
  const { html } = await markdownToHtml(input, {
    features,
    hastPlugins: [satteriCallouts(options)],
  })
  assertHtml?.(html)
  const actual = normalizeHtml(html)
  const expected = normalizeHtml(
    readFileSync(`./test/fixtures/${name}/output.html`, 'utf8')
  )

  expect(actual).toBe(expected)
}

function normalizeHtml(value: string): string {
  const tree = fromHtml(value, { fragment: true })
  minifyWhitespace(tree)

  return toHtml(tree)
}

run('openOrClose')
run('readmeExample')
run('inListItem')
run('basic', { showIndicator: false })
run('collapsibleCallouts', { showIndicator: false })
run('markdownInTitle', { showIndicator: false })
run('nestedCallouts', { showIndicator: false })
run('showIndicator', { aliases: { note: ['n'] } })
// run('showDefaultTitle', { showDefaultTitle: false })
run('github', {
  theme: 'github',
  callouts: {
    customtype: {},
  },
})
run('obsidian', {
  theme: 'obsidian',
  callouts: {
    customtype: {},
  },
})
run('vitepress', {
  theme: 'vitepress',
  callouts: {
    customtype: {},
  },
})
run('docusaurus', {
  theme: 'docusaurus',
  callouts: {
    customtype: {},
  },
})
run('customAliases', {
  aliases: { note: ['no', 'n'], tip: ['t', 'T'] },
  showIndicator: false,
})
run('customCallouts', {
  callouts: {
    'custom-type': {
      title: 'Custom Type',
      indicator:
        '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m3 11l19-9l-9 19l-2-8z"/></svg>',
    },
    'noindicator': {
      title: 'NO INDICATOR',
    },
    'notitle': {
      indicator:
        '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m3 11l19-9l-9 19l-2-8z"/></svg>',
    },
    'nothing': {},
  },
})
run('modifyCallouts', {
  callouts: {
    note: {
      title: 'Modified title',
    },
    tip: {
      title: 'Modified indicator',
      indicator:
        '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m3 11l19-9l-9 19l-2-8z"/></svg>',
    },
    important: {
      title: '',
    },
    warning: {
      title: '  ',
    },
  },
})
run('customTags', {
  tags: {
    nonCollapsibleContainerTagName: 'blockquote',
    nonCollapsibleTitleTagName: 'h6',
    contentTagName: 'blockquote',
    titleIconTagName: 'span',
    titleTextTagName: 'div',
    foldIconTagName: 'span',
  },
})

/* Check that custom props are applied correctly. */
run(
  'customProps',
  {
    props: {
      containerProps(_, type) {
        const newProps: Record<string, string | boolean> = {
          dir: 'auto',
          className: 'custom-callout',
          open: false,
        }

        if (type === 'note')
          newProps.style =
            '--callout-color-light: rgb(8, 109, 221); --callout-color-dark: rgb(2, 122, 255);'

        return newProps
      },
      titleProps: { className: ['custom-title-class1', 'custom-title-class2'] },
      contentProps: { class: 'custom-content-class' },
      titleIconProps: {
        class: ['custom-icon-class1', 'custom-icon-class2'],
        ariaHidden: 'false',
      },
      titleTextProps: {},
      foldIconProps: { 'aria-hidden': 'false' },
    },
  },
  {
    assertHtml(html) {
      expect(html.match(/ aria-hidden="false"/g)).toHaveLength(5)
      expect(html.match(/ aria-hidden=/g)).toHaveLength(5)
    },
  }
)

/* Check that Markdown paragraph attributes
reach the corresponding callout title or body. */
const markdownAttributeFixtures = {
  features: { attributes: true },
  skip: !markdownToHtml('Paragraph {#probe}', {
    features: { attributes: true },
  }).html.includes('id="probe"'),
}
run(
  'splitParagraphAttributes',
  { showIndicator: false },
  markdownAttributeFixtures
)
run(
  'separateParagraphAttributes',
  { showIndicator: false },
  markdownAttributeFixtures
)

/* Verify that attributes survive conversion and override plugin defaults. */
run('fromHtml', { showIndicator: false }, { inputFormat: 'html' })

/* Check that configured attributes override source attributes
and plugin defaults across aliases. */
run(
  'attributeOverrides',
  {
    showIndicator: false,
    props: {
      containerProps: {
        'id': 'custom',
        'aria-label': 'Configured',
        'class': 'shared compact',
        'className': ['compact', 'extra'],
        'dataCallout': 'tip',
      },
    },
  },
  {
    inputFormat: 'html',
    assertHtml(html) {
      expect(html.match(/ aria-label=/g)).toHaveLength(1)
      expect(html.match(/ data-callout=/g)).toHaveLength(1)
    },
  }
)

/* Guard against treating empty strings and empty arrays differently
when clearing the default class. */
test.each([{ class: '' }, { class: [] }, { className: '' }, { className: [] }])(
  'removes the default class for %j and keeps inherited classes',
  async (containerProps) =>
    expectFixtureOutput(
      'emptyClassOverride',
      { showIndicator: false, props: { containerProps } },
      { inputFormat: 'html' }
    )
)
