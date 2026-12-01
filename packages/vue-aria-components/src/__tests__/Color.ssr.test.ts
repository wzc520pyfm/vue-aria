/**
 * @vitest-environment node
 *
 * Real renderToString with no window. Uses the Vue server renderer already
 * installed with vue. No package or lockfile change.
 */
import {createSSRApp, h} from 'vue'
import {describe, expect, it} from 'vitest'
import {
  ColorField,
  ColorSlider,
  ColorSwatch,
  ColorThumb,
  Input,
  Label,
  SliderTrack,
} from 'vue-aria-components'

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

describe('Color family SSR smoke', () => {
  it('renders ColorField / ColorSwatch / ColorSlider without window', async () => {
    const fieldHtml = await renderToString(
      createSSRApp({
        setup() {
          return () =>
            h(ColorField, {defaultValue: '#ff0000', 'aria-label': 'Hex'}, {
              default: () => [h(Label, {}, () => 'Hex'), h(Input)],
            })
        },
      }),
    )
    expect(fieldHtml).toContain('react-aria-ColorField')
    expect(fieldHtml).toContain('data-channel="hex"')

    const swatchHtml = await renderToString(
      createSSRApp({
        setup() {
          return () => h(ColorSwatch, {color: '#00ff00'})
        },
      }),
    )
    expect(swatchHtml).toContain('react-aria-ColorSwatch')

    const sliderHtml = await renderToString(
      createSSRApp({
        setup() {
          return () =>
            h(
              ColorSlider,
              {defaultValue: '#ff0000', channel: 'red', 'aria-label': 'Red'},
              {
                default: () =>
                  h(SliderTrack, {}, {default: () => h(ColorThumb)}),
              },
            )
        },
      }),
    )
    expect(sliderHtml).toContain('react-aria-ColorSlider')
    expect(sliderHtml).toContain('react-aria-ColorThumb')
  })
})
