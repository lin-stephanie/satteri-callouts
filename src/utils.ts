import { fromHtml } from 'hast-util-from-html'
import { find, html } from 'property-information'

import { docusaurusCallouts } from './themes/docusaurus/config.js'
import { githubCallouts } from './themes/github/config.js'
import { obsidianCallouts } from './themes/obsidian/config.js'
import { vitepressCallouts } from './themes/vitepress/config.js'

import type { ElementContent, Element, Text, Properties, Root } from 'hast'
import type {
  BlockquoteElement,
  CalloutProperties,
  CreateProperties,
  UserOptions,
  RequiredOptions,
  Callouts,
} from './types.js'

export const calloutRegex =
  /\[!(?<type>[\w-]+)](?<collapsable>[+-]?)\s*(?<title>.*)/g

export const splitByNewlineRegex = /(?<prefix>[^\n]*)\n(?<suffix>[\S\s]*)/g

export const themes = {
  github: githubCallouts,
  obsidian: obsidianCallouts,
  vitepress: vitepressCallouts,
  docusaurus: docusaurusCallouts,
}

export const defaultClassNames = {
  container: 'callout',
  title: 'callout-title',
  content: 'callout-content',
  titleIcon: 'callout-title-icon',
  foldIcon: 'callout-fold-icon',
  titleText: 'callout-title-text',
}

/**
 * Call a function to get a return value or use the value.
 */
export function createIfNeeded(
  value: CreateProperties | CalloutProperties | null,
  node: Readonly<BlockquoteElement>,
  type: string
) {
  return typeof value === 'function' ? value(node, type) : value
}

/**
 * Converts property keys of the object to lowercase.
 */
function convertKeysToLowercase<T>(
  object: Record<string, T>
): Record<string, T> {
  const newObject: Record<string, T> = {}
  for (const key of Object.keys(object)) {
    newObject[key.toLowerCase()] = object[key]
  }

  return newObject
}

/**
 * Constructs the configuration.
 */
export function getConfig(
  userOptions: UserOptions | undefined
): RequiredOptions {
  const defaultOptions: RequiredOptions = {
    theme: 'obsidian',
    callouts: themes.obsidian,
    aliases: {},
    showIndicator: true,
    tags: {
      nonCollapsibleContainerTagName: 'div',
      nonCollapsibleTitleTagName: 'div',
      contentTagName: 'div',
      titleIconTagName: 'div',
      titleTextTagName: 'div',
      foldIconTagName: 'div',
    },
    props: {
      containerProps: null,
      titleProps: null,
      contentProps: null,
      titleIconProps: null,
      titleTextProps: null,
      foldIconProps: null,
    },
  }

  if (userOptions) {
    const { theme, callouts, aliases } = userOptions
    const normalizedCallouts = callouts
      ? convertKeysToLowercase(callouts)
      : undefined
    const normalizedAliases = aliases
      ? convertKeysToLowercase(aliases)
      : undefined

    const initCallouts = theme ? themes[theme] : themes.obsidian
    const mergedCallouts = { ...initCallouts }
    if (normalizedCallouts) {
      for (const key of Object.keys(normalizedCallouts)) {
        mergedCallouts[key] = {
          ...initCallouts[key],
          ...normalizedCallouts[key],
        }
      }
    }

    return {
      theme: userOptions.theme ?? defaultOptions.theme,
      callouts: mergedCallouts,
      aliases: { ...defaultOptions.aliases, ...normalizedAliases },
      showIndicator: userOptions.showIndicator ?? defaultOptions.showIndicator,
      tags: {
        ...defaultOptions.tags,
        ...userOptions.tags,
      },
      props: {
        ...defaultOptions.props,
        ...userOptions.props,
      },
    }
  }

  return defaultOptions
}

/**
 * Expands the original callouts object based on aliases.
 */
export function expandCallouts(
  callouts: Callouts,
  aliases: Record<string, string[]>
): Record<string, string> {
  if (Object.keys(aliases).length === 0) return {}

  const aliasMap: Record<string, string> = {}

  for (const [key, aliasList] of Object.entries(aliases)) {
    const lowerKey = key.toLowerCase()
    const originalCallout = callouts[lowerKey]

    if (originalCallout) {
      const processedAliases = new Set<string>()
      for (const alias of aliasList) {
        const lowerAlias = alias.toLowerCase()
        if (!processedAliases.has(lowerAlias)) {
          aliasMap[lowerAlias] = lowerKey
          processedAliases.add(lowerAlias)
        }
      }
    }
  }

  return aliasMap
}

/**
 * Cleanup due to double spaces after title in Markdown being
 * converted to <br> tags.
 */
export function handleBrAfterTitle(
  children: ElementContent[]
): ElementContent[] {
  return children.filter((child) => {
    if (child.type === 'element' && child.tagName === 'br') {
      return false
    }

    return true
  })
}

/**
 * Finds the index of the first text node containing a newline.
 */
export function findFirstNewline(children: ElementContent[]): number {
  for (const [i, c] of children.entries()) {
    if (c.type === 'text' && c.value.includes('\n')) {
      return i
    }
  }

  return -1
}

/**
 * Checks if a node is a text node.
 */
function isText(node: ElementContent): node is Text {
  return node.type === 'text'
}

/**
 * Merges consecutive text nodes in a HAST children array
 * until the first non-text node is encountered.
 *
 * In Svelte, the AST will be:
 * ```
 * children: [
 *   { type: 'text', value: '[!note]', position: [Object] },
 *   { type: 'text', value: '- xxx', position: [Object] },
 * ]
 * ```
 * instead of:
 * ```
 * children: [
 *   { type: 'text', value: '[!note]- xxx', position: [Object] }
 * ]
 * ```
 * when markdown is: `![note]- xxx`
 */
export function mergeConsecutiveTextNodes(children: ElementContent[]) {
  const firstNonTextIndex = children.findIndex((node) => !isText(node))

  // case 1: if all nodes are text
  if (firstNonTextIndex === -1) {
    if (children.length > 1) {
      const mergedValue = (children as Text[])
        .map((n) => n.value || '')
        .join('')

      const firstTextNode = children[0] as Text
      firstTextNode.value = mergedValue
      delete firstTextNode.position

      children.splice(1)
    }

    return
  }

  // case 2: if there are non-text nodes,
  // only consider the text nodes before the first non-text node
  if (firstNonTextIndex > 1) {
    let mergedValue = ''
    for (let i = 0; i < firstNonTextIndex; i++) {
      const node = children[i]
      if (isText(node)) {
        mergedValue += node.value
      }
    }

    const firstTextNode = children[0] as Text
    firstTextNode.value = mergedValue
    delete firstTextNode.position

    children.splice(1, firstNonTextIndex - 1)
  }

  // case 3: if the first non-text node is preceded
  // by only one text node or no text node, no need to merge
}

/**
 * Gets the attribute name for a given property name.
 */
function getAttributeName(name: string): string {
  return (find(html, name)?.attribute ?? name).toLowerCase()
}

/**
 * Merges properties for a generated callout element. Configured attributes
 * override inherited attributes, which override plugin defaults. Aliases for
 * the same HTML attribute share this precedence.
 *
 * @param props - Properties configured for this element (e.g. `containerProps`),
 *   resolved from the provided object or callback. Use `null` if absent.
 * @param defaultClassName - The plugin's default class for this element (e.g.
 *   `callout`). A configured class, including `''` or `[]`, replaces this
 *   default. Inherited and configured class names are merged and deduplicated.
 * @param inheritedProps - Properties from the source element, such as the
 *   original blockquote or its first paragraph.
 * @param defaultProps - Fallback attributes computed by the plugin, such as
 *   `data-callout` and `data-collapsible` on the outer container.
 *
 * @example
 * getProperties(
 *   { id: 'custom', className: ['compact'], dataCallout: 'warning' },
 *   'callout',
 *   { id: 'original', className: ['source'] },
 *   { 'data-callout': 'note' }
 * )
 * // { id: 'custom', dataCallout: 'warning', className: ['source', 'compact'] }
 */
export function getProperties(
  props: CalloutProperties | null,
  defaultClassName: string,
  inheritedProps?: Readonly<Properties>,
  defaultProps?: Readonly<Properties>
): Properties {
  const attributes = new Map<string, [string, Properties[string]]>()
  const classes = new Set<string>()

  const addClasses = (value: Properties[string]) => {
    for (const entry of Array.isArray(value) ? value : [value]) {
      if (typeof entry !== 'string') continue
      for (const className of entry.split(/\s+/)) {
        if (className) classes.add(className)
      }
    }
  }

  const overridesClass = Object.entries(props ?? {}).some(
    ([name, value]) =>
      (value === '' || Boolean(value)) && getAttributeName(name) === 'class'
  )
  if (!overridesClass) {
    classes.add(defaultClassName)
  }

  for (const properties of [inheritedProps, props]) {
    for (const [name, value] of Object.entries(properties ?? {})) {
      const attribute = getAttributeName(name)
      if (attribute === 'class') {
        addClasses(value)
      } else {
        attributes.set(attribute, [name, value])
      }
    }
  }

  attributes.set('class', ['className', [...classes]])
  for (const [name, value] of Object.entries(defaultProps ?? {})) {
    const attribute = getAttributeName(name)
    if (!attributes.has(attribute)) {
      attributes.set(attribute, [name, value])
    }
  }

  return Object.fromEntries(attributes.values())
}

/**
 * Checks if an element content is a blank text node.
 */
export function isBlankText(node: ElementContent): boolean {
  return node.type === 'text' && node.value.trim() === ''
}

/**
 * Clones an element with only its text node children deep-copied.
 */
export function cloneElementWithTextChildren(
  node: ElementContent | undefined
): Element | undefined {
  if (node?.type !== 'element') return

  return {
    ...node,
    properties: { ...node.properties },
    children: node.children.map((child) =>
      child.type === 'text' ? { ...child } : child
    ),
  }
}

/**
 * Creates a text node.
 */
export function text(value: string): Text {
  return {
    type: 'text',
    value,
  }
}

/**
 * Creates an HAST element.
 */
export function element(
  tagName: string,
  properties: Properties,
  children: ElementContent[]
): Element {
  return {
    type: 'element',
    tagName,
    properties,
    children,
  }
}

/**
 * Parses an SVG fragment from a string.
 * Caches the parsed fragment for performance.
 */
const svgFragmentCache = new Map<string, Root>()
function parseSvgFragment(value: string): Root {
  const cached = svgFragmentCache.get(value)
  if (cached) return structuredClone(cached)

  const fragment = fromHtml(value, {
    space: 'svg',
    fragment: true,
  })

  svgFragmentCache.set(value, fragment)

  return structuredClone(fragment)
}

/**
 * Fetches a callout's visual indicator.
 */
export function getIndicator(
  callouts: Callouts,
  type: string,
  tag: string,
  props: CalloutProperties | null
): Element | null {
  const indicator = callouts[type]?.indicator
  if (!indicator) return null

  const indicatorElement = parseSvgFragment(indicator)

  const properties = getProperties(
    props,
    defaultClassNames.titleIcon,
    undefined,
    {
      'aria-hidden': 'true',
    }
  )

  return element(tag, properties, indicatorElement.children as ElementContent[])
}

/**
 * Get fold icon when callout is collapsible.
 */
export function getFoldIcon(
  tag: string,
  props: CalloutProperties | null
): Element {
  const icon =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"></path></svg>'

  const foldIconElement = parseSvgFragment(icon)

  const properties = getProperties(
    props,
    defaultClassNames.foldIcon,
    undefined,
    {
      'aria-hidden': 'true',
    }
  )

  return element(tag, properties, foldIconElement.children as ElementContent[])
}
