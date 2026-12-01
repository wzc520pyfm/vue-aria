import {defineComponent, h, isRef, nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import {useColorSwatch} from '../useColorSwatch'
import {parseColor} from 'vue-stately/Color'

async function tick(n = 2) {
  for (let i = 0; i < n; i++) await nextTick()
}

function mountSwatch(props: Record<string, any> = {}) {
  let aria: any
  const wrapper = mount(
    defineComponent({
      setup() {
        aria = useColorSwatch(props)
        return () => h('div', {'data-testid': 'swatch', ...aria.colorSwatchProps})
      },
    }),
    {attachTo: document.body},
  )
  return {aria: aria!, wrapper}
}

describe('useColorSwatch', () => {
  it('returns plain live props with img role and color name labelling', () => {
    const {aria, wrapper} = mountSwatch({color: '#ff0000'})
    expect(isRef(aria.colorSwatchProps)).toBe(false)
    expect(aria.colorSwatchProps.role).toBe('img')
    expect(aria.colorSwatchProps['aria-roledescription']).toMatch(/color swatch/i)
    expect(aria.colorSwatchProps['aria-label']).toMatch(/red/i)
    expect(aria.colorSwatchProps.style.backgroundColor).toBeTruthy()
    expect(aria.colorSwatchProps.style.forcedColorAdjust).toBe('none')
    expect(aria.color.toString('hex')).toBe('#FF0000')
    wrapper.unmount()
  })

  it('uses transparent label when alpha is 0', () => {
    const {aria, wrapper} = mountSwatch({color: '#fff0'})
    expect(aria.colorSwatchProps['aria-label']).toMatch(/transparent/i)
    wrapper.unmount()
  })

  it('allows overriding colorName and appends aria-label', () => {
    const {aria, wrapper} = mountSwatch({
      color: '#00ff00',
      colorName: 'Pantone Green',
      'aria-label': 'Selected',
    })
    expect(aria.colorSwatchProps['aria-label']).toBe('Pantone Green, Selected')
    wrapper.unmount()
  })

  it('accepts a Color instance and prefixes aria-labelledby with own id', async () => {
    const color = parseColor('#0000ff')
    const {aria, wrapper} = mountSwatch({
      color,
      'aria-labelledby': 'extra-label',
    })
    await tick()
    expect(aria.colorSwatchProps['aria-labelledby']).toMatch(/extra-label/)
    expect(aria.colorSwatchProps['aria-labelledby']).toMatch(aria.colorSwatchProps.id)
    wrapper.unmount()
  })
})
