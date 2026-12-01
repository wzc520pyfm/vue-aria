/**
 * @vitest-environment node
 *
 * Real renderToString with no window.
 */
import {createSSRApp, defineComponent, h, ref} from 'vue'
import {describe, expect, it} from 'vitest'
import {Label, Tag, TagGroup, TagList} from 'vue-aria-components'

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

describe('TagGroup SSR', () => {
  it('renders required ARIA without data-rac; empty list does not crash; order survives hydration inserts', async () => {
    const App = defineComponent({
      setup: () => () =>
        h(TagGroup, {'aria-label': 'SSR'}, () => [
          h(Label, {}, () => 'Tags'),
          h(TagList, {}, () => [
            h(Tag, {id: 'a', textValue: 'A'}, () => 'A'),
            h(Tag, {id: 'b', textValue: 'B'}, () => 'B'),
          ]),
        ]),
    })
    const html = await renderToString(createSSRApp(App))
    expect(html).toContain('role="grid"')
    expect(html).toContain('react-aria-TagGroup')
    expect(html).toContain('react-aria-TagList')
    expect(html).toContain('react-aria-Tag')
    expect(html).not.toContain('data-rac')
    // Order: A before B
    expect(html.indexOf('>A<')).toBeLessThan(html.indexOf('>B<'))

    const Empty = defineComponent({
      setup: () => () =>
        h(TagGroup, {'aria-label': 'Empty'}, () => [
          h(TagList, {renderEmptyState: () => 'None'}, () => []),
        ]),
    })
    const emptyHtml = await renderToString(createSSRApp(Empty))
    expect(emptyHtml).toContain('role="group"')
    expect(emptyHtml).toContain('data-empty="true"')
    expect(emptyHtml).not.toContain('data-rac')

    // Hydration-style insert order: prepending items keeps newest first.
    const items = ref([
      {id: 1, label: 'Item 1'},
      {id: 0, label: 'Item 0'},
    ])
    const Dynamic = defineComponent({
      setup: () => () =>
        h(TagGroup, {'aria-label': 'Dyn'}, () => [
          h(
            TagList,
            {items: items.value},
            {
              default: ({item}: any) =>
                h(Tag, {id: item.id, textValue: item.label}, () => item.label),
            },
          ),
        ]),
    })
    const dynHtml = await renderToString(createSSRApp(Dynamic))
    expect(dynHtml.indexOf('Item 1')).toBeLessThan(dynHtml.indexOf('Item 0'))
  })
})
