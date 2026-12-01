/**
 * @vitest-environment node
 *
 * Real renderToString with no window.
 */
import {createSSRApp, defineComponent, h} from 'vue'
import {describe, expect, it} from 'vitest'
import {GridList, GridListItem} from 'vue-aria-components'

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

describe('GridList SSR', () => {
  it('renders required ARIA without data-rac and empty lists do not crash', async () => {
    const App = defineComponent({
      setup: () => () =>
        h(GridList, {'aria-label': 'SSR'}, () => [
          h(GridListItem, {id: 'a'}, () => 'A'),
          h(GridListItem, {id: 'b'}, () => 'B'),
        ]),
    })
    const html = await renderToString(createSSRApp(App))
    expect(html).toContain('role="grid"')
    expect(html).toContain('aria-label="SSR"')
    expect(html).toContain('react-aria-GridList')
    expect(html).toContain('react-aria-GridListItem')
    expect(html).not.toContain('data-rac')

    const Empty = defineComponent({
      setup: () => () => h(GridList, {'aria-label': 'Empty'}),
    })
    const emptyHtml = await renderToString(createSSRApp(Empty))
    expect(emptyHtml).toContain('role="grid"')
    expect(emptyHtml).toContain('data-empty="true"')
    expect(emptyHtml).not.toContain('data-rac')
  })
})
