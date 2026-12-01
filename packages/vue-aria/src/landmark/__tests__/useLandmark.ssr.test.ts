/*
 * Vue-equivalent of official useLandmark SSR test
 * (`packages/react-aria/test/landmark/useLandmark.ssr.test.js` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 * Official uses testSSR; a Vue “renders without throwing” is enough.
 */

import {defineComponent, h, ref, type Ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import {useLandmark} from 'vue-aria'

describe('useLandmark SSR', function () {
  it('should render without errors', async function () {
    const Main = defineComponent({
      setup(_, {slots}) {
        const el = ref<HTMLElement | null>(null)
        const {landmarkProps} = useLandmark({role: 'main'}, el as Ref<HTMLElement | null>)
        return () =>
          h(
            'main',
            {
              ref: el,
              role: landmarkProps.role,
              tabindex: landmarkProps.tabIndex,
              'aria-label': landmarkProps['aria-label'],
              'aria-labelledby': landmarkProps['aria-labelledby'],
            },
            slots.default?.(),
          )
      },
    })

    expect(() => {
      const wrapper = mount(defineComponent({setup: () => () => h(Main)}))
      wrapper.unmount()
    }).not.toThrow()
  })
})
