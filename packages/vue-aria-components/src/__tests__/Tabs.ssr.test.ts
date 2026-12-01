/**
 * @vitest-environment node
 *
 * Real renderToString with no window.
 */
import {createSSRApp, defineComponent, h} from 'vue'
import {describe, expect, it} from 'vitest'
import {Tab, TabList, TabPanel, TabPanels, Tabs} from 'vue-aria-components'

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

describe('Tabs SSR', () => {
  it('renders roles and default classes without window', async () => {
    const App = defineComponent({
      setup: () => () =>
        h(Tabs, {'aria-label': 'SSR'}, () => [
          h(TabList, {}, () => [
            h(Tab, {id: 'a'}, () => 'A'),
            h(Tab, {id: 'b'}, () => 'B'),
          ]),
          h(TabPanels, {}, () => [
            h(TabPanel, {id: 'a'}, () => 'Panel A'),
            h(TabPanel, {id: 'b'}, () => 'Panel B'),
          ]),
        ]),
    })
    const html = await renderToString(createSSRApp(App))
    expect(html).toContain('role="tablist"')
    expect(html).toContain('role="tab"')
    expect(html).toContain('react-aria-Tabs')
    expect(html).toContain('react-aria-TabList')
    expect(html).toContain('react-aria-Tab')
    expect(html).toContain('react-aria-TabPanels')
    expect(html).not.toContain('data-rac')
  })
})
