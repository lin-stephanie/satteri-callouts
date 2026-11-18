// Verifies that Markdown and raw HTML callouts render in Chromium.
// The test and compatibility jobs run this script directly on Ubuntu in GitHub Actions.

import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'
import { type InlineConfig, build, preview } from 'vite'

const outDir = await mkdtemp(path.join(tmpdir(), 'satteri-callouts-browser-'))

try {
  const config: InlineConfig = {
    configFile: false,
    root: fileURLToPath(new URL('browser', import.meta.url)),
    build: { outDir, emptyOutDir: false },
  }
  await build(config)

  const server = await preview({
    ...config,
    preview: {
      host: '127.0.0.1',
      port: 0,
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
    },
  })

  try {
    const url = server.resolvedUrls?.local[0]
    assert.ok(url, 'Vite preview did not report a local URL')

    const browser = await chromium.launch()

    try {
      const page = await browser.newPage()
      const pageError = new Promise<never>((_resolve, reject) => {
        page.once('pageerror', reject)
      })
      const render = async () => {
        await page.goto(url)

        const markdown = await page
          .locator('#markdown [data-callout="note"]')
          .textContent({ timeout: 10_000 })
        assert.ok(markdown, 'Markdown callout has no text')
        assert.match(markdown, /Markdown body/)

        const rawHtml = await page
          .locator('#raw-html [data-callout="note"]')
          .textContent({ timeout: 10_000 })
        assert.ok(rawHtml, 'Raw HTML callout has no text')
        assert.match(rawHtml, /HTML body/)
      }

      await Promise.race([pageError, render()])
      console.log('Markdown and raw HTML callouts rendered in Chromium')
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
} finally {
  await rm(outDir, { recursive: true, force: true })
}
