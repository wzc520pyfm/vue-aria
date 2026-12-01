/**
 * @vitest-environment node
 *
 * Real renderToString with no window. Uses the Vue server renderer already
 * installed with vue. No package or lockfile change.
 */
import {createSSRApp, h} from 'vue'
import {describe, expect, it} from 'vitest'
import {Breadcrumb, Breadcrumbs, Link} from 'vue-aria-components'

const nodeModule = 'node:module'
const {createRequire} = (await import(nodeModule)) as {
  createRequire: (from: string) => {
    (id: string): unknown
    resolve: (id: string, options?: {paths?: string[]}) => string
  }
}
const require = createRequire(import.meta.url)
const rendererEntry = require.resolve('@vue/server-renderer/dist/server-renderer.esm-bundler.js', {
  paths: [require.resolve('vue/package.json')],
})
const {renderToString} = (await import(rendererEntry)) as {
  renderToString: (app: ReturnType<typeof createSSRApp>) => Promise<string>
}

describe('Link / Breadcrumbs SSR smoke', () => {
  it('renders Link and Breadcrumbs without window', async () => {
    const linkHtml = await renderToString(
      createSSRApp({
        setup() {
          return () => h(Link, {href: '/home'}, () => 'Home')
        },
      }),
    )
    expect(linkHtml).toContain('react-aria-Link')
    expect(linkHtml).toContain('href="/home"')

    const crumbsHtml = await renderToString(
      createSSRApp({
        setup() {
          return () =>
            h(Breadcrumbs, {}, () => [
              h(Breadcrumb, {id: 'a'}, () => h(Link, {href: '/'}, () => 'A')),
              h(Breadcrumb, {id: 'b'}, () => h(Link, {}, () => 'B')),
            ])
        },
      }),
    )
    expect(crumbsHtml).toContain('react-aria-Breadcrumbs')
    expect(crumbsHtml).toContain('react-aria-Breadcrumb')
    expect(crumbsHtml).toContain('aria-label="Breadcrumbs"')
    expect(crumbsHtml).toContain('data-current="true"')
  })
})
