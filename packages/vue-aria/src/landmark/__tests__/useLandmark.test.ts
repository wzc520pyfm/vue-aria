/*
 * Port of official LandmarkManager tests
 * (`packages/react-aria/test/landmark/useLandmark.test.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 * Vue `it()` titles match the official pin in the same order.
 * Spectrum ActionGroup / TableView cases use ToggleButtonGroup + GridList.
 * Spectrum TextField / Checkbox / Button cases use native controls or
 * already-landed Vue components.
 */

import {defineComponent, h, nextTick, ref, type PropType, type Ref} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {
  UNSTABLE_createLandmarkController,
  useLandmark,
  type AriaLandmarkProps,
} from '../useLandmark'
import {ToggleButton, ToggleButtonGroup} from 'vue-aria-components/ToggleButtonGroup'
import {GridList, GridListItem} from 'vue-aria-components/GridList'

const LANDMARK_SYMBOL = Symbol.for('vue-aria.landmark-manager')
const MANAGER_CHANGE_EVENT = 'vue-aria.landmark-manager-change'
const LANDMARK_NAVIGATION_EVENT = 'react-aria-landmark-navigation'

const mounted: Array<{unmount: () => void}> = []

afterEach(() => {
  while (mounted.length) {
    try {
      mounted.pop()!.unmount()
    } catch {
      // already unmounted
    }
  }
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  // Drop any leftover controller refCount / stale manager between tests.
  delete (document as any)[LANDMARK_SYMBOL]
})

function LandmarkTag(
  tag: string,
  role: AriaLandmarkProps['role'],
) {
  return defineComponent({
    name: `Landmark_${String(role)}`,
    inheritAttrs: false,
    props: {
      ariaLabel: {type: String as PropType<string | undefined>, default: undefined},
      ariaLabelledby: {type: String as PropType<string | undefined>, default: undefined},
      focus: {type: Function as PropType<AriaLandmarkProps['focus']>, default: undefined},
    },
    setup(props, {slots, attrs}) {
      const el = ref<HTMLElement | null>(null)
      const labelOf = () =>
        props.ariaLabel ?? (attrs['aria-label'] as string | undefined)
      const labelledbyOf = () =>
        props.ariaLabelledby ?? (attrs['aria-labelledby'] as string | undefined)
      const {landmarkProps} = useLandmark(
        {
          role,
          'aria-label': labelOf,
          'aria-labelledby': labelledbyOf,
          focus: props.focus,
        },
        el as Ref<HTMLElement | null>,
      )
      return () =>
        h(
          tag,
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
}

const Main = LandmarkTag('main', 'main')
const Navigation = LandmarkTag('nav', 'navigation')
const Region = LandmarkTag('article', 'region')

function pressF6(init: KeyboardEventInit = {}) {
  const target = (document.activeElement as HTMLElement | null) ?? document.body
  target.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'F6',
      code: 'F6',
      bubbles: true,
      cancelable: true,
      ...init,
    }),
  )
}

function getTabbables(): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',')
  return [...document.querySelectorAll(selector)].filter((el) => {
    const html = el as HTMLElement
    if (html.closest('[hidden], [aria-hidden="true"]')) return false
    const style = getComputedStyle(html)
    if (style.display === 'none' || style.visibility === 'hidden') return false
    return true
  }) as HTMLElement[]
}

function moveFocus(el: HTMLElement) {
  const prev = document.activeElement as HTMLElement | null
  el.focus()
  // jsdom may omit relatedTarget on the synthetic focusin from focus(); fire one
  // with relatedTarget so LandmarkManager can blur a focused landmark root.
  if (prev && prev !== document.activeElement) {
    document.activeElement!.dispatchEvent(
      new FocusEvent('focusin', {bubbles: true, cancelable: true, relatedTarget: prev}),
    )
  }
}

function tab(opts: {shift?: boolean} = {}) {
  const list = getTabbables()
  if (list.length === 0) return
  const active = document.activeElement as HTMLElement | null
  const current = active ? list.indexOf(active) : -1
  let idx: number
  if (opts.shift) {
    idx = current <= 0 ? list.length - 1 : current - 1
  } else {
    idx = current < 0 || current >= list.length - 1 ? 0 : current + 1
  }
  moveFocus(list[idx]!)
}

function expectAttr(el: Element, attr: string, value?: string | null) {
  if (value === null || value === undefined) {
    expect(el.hasAttribute(attr)).toBe(false)
  } else {
    expect(el.getAttribute(attr)).toBe(value)
  }
}

function toggleBrowserTabs() {
  const lastActiveElement = document.activeElement!
  lastActiveElement.dispatchEvent(new Event('blur'))
  window.dispatchEvent(new Event('blur'))
  Object.defineProperty(document, 'visibilityState', {value: 'hidden', writable: true, configurable: true})
  Object.defineProperty(document, 'hidden', {value: true, writable: true, configurable: true})
  document.dispatchEvent(new Event('visibilitychange'))
  Object.defineProperty(document, 'visibilityState', {value: 'visible', writable: true, configurable: true})
  Object.defineProperty(document, 'hidden', {value: false, writable: true, configurable: true})
  document.dispatchEvent(new Event('visibilitychange'))
  window.dispatchEvent(new Event('focus'))
  lastActiveElement.dispatchEvent(new Event('focus'))
}

function toggleBrowserWindow() {
  window.dispatchEvent(new Event('blur'))
  window.dispatchEvent(new Event('focus'))
}

function mountTree(render: () => any) {
  const wrapper = mount(
    defineComponent({
      setup() {
        return render
      },
    }),
    {attachTo: document.body},
  )
  mounted.push(wrapper)
  return wrapper
}

function role(name: string) {
  return document.querySelector(`[role="${name}"]`) as HTMLElement
}

function roles(name: string) {
  return [...document.querySelectorAll(`[role="${name}"]`)] as HTMLElement[]
}

function links() {
  return [...document.querySelectorAll('a')] as HTMLElement[]
}

function textbox() {
  return document.querySelector('input, textarea') as HTMLElement
}

function navLinks() {
  return h('ul', [
    h('li', [h('a', {href: '/home'}, 'Home')]),
    h('li', [h('a', {href: '/about'}, 'About')]),
    h('li', [h('a', {href: '/contact'}, 'Contact')]),
  ])
}

describe('LandmarkManager', function () {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('can tab into a landmark region', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    expect(role('navigation')).toBeTruthy()
    expect(role('main')).toBeTruthy()

    tab()
    expect(document.activeElement!).toBe(links()[0])
  })

  it('can F6 to a landmark region', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const navigation = role('navigation')
    const main = role('main')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(navigation)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)
  })

  it('can F6 to a landmark region when there is only one landmark', async function () {
    mountTree(() => h('div', [h(Main, null, () => h('input', {'aria-label': 'First Name'}))]))
    await nextTick()
    const main = role('main')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)
  })

  it('can F6 to a nested landmark region that is first', async function () {
    mountTree(() =>
      h('div', [
        h(Main, null, () => [
          h(Region, null, () => h('input', {type: 'checkbox', 'aria-label': 'Checkbox label'})),
          h('input', {'aria-label': 'First Name'}),
        ]),
      ]),
    )
    await nextTick()
    const main = role('main')
    const region = role('region')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(region)
  })

  it('can F6 to a nested landmark region that is last', async function () {
    mountTree(() =>
      h('div', [
        h(Main, null, () => [
          h('input', {'aria-label': 'First Name'}),
          h(Region, null, () => h('input', {type: 'checkbox', 'aria-label': 'Checkbox label'})),
        ]),
      ]),
    )
    await nextTick()
    const main = role('main')
    const region = role('region')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(region)
  })

  it('goes in dom order with two nested landmarks', async function () {
    mountTree(() =>
      h('div', [
        h(Main, null, () => [
          h(Region, {'aria-label': 'Region 1'}, () =>
            h('input', {type: 'checkbox', 'aria-label': 'Checkbox label 1'}),
          ),
          h('input', {'aria-label': 'First Name'}),
          h(Region, {'aria-label': 'Region 2'}, () =>
            h('input', {type: 'checkbox', 'aria-label': 'Checkbox label 2'}),
          ),
          h('input', {'aria-label': 'Last Name'}),
        ]),
      ]),
    )
    await nextTick()
    const main = role('main')
    const [region1, region2] = roles('region')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region1)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region2)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(region2)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(region1)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)
  })

  it('can F6 to the next landmark region', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const main = role('main')

    tab()
    expect(document.activeElement!).toBe(links()[0])

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)
  })

  it('landmark navigation forward wraps', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const main = role('main')

    tab()
    expect(document.activeElement!).toBe(links()[0])

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(links()[0])
  })

  it('can shift+tab into a landmark region', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()

    tab({shift: true})
    expect(document.activeElement!).toBe(textbox())

    tab({shift: true})
    expect(document.activeElement!).toBe(links()[2])
  })

  it('can shift+F6 to a landmark region', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const navigation = role('navigation')
    const main = role('main')

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(navigation)
  })

  it('can shift+F6 to the previous landmark region', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()

    tab()
    tab()
    tab()
    tab()
    expect(document.activeElement!).toBe(textbox())

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(links()[2])
  })

  it('landmark navigation backward wraps', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const main = role('main')

    tab()
    expect(document.activeElement!).toBe(links()[0])

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)
  })

  it('F6 should focus the last focused element in a landmark region', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()

    tab()
    tab()
    tab()
    tab()
    expect(document.activeElement!).toBe(textbox())

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(links()[2])
  })

  it('components that already handle focus management, should handle focus themselves', async function () {
    // Official uses Spectrum ActionGroup + TableView. Reproduce the same
    // lastFocused restoration with ToggleButtonGroup + GridList.
    mountTree(() =>
      h('div', [
        h(Navigation, null, () =>
          h(
            ToggleButtonGroup as any,
            {selectionMode: 'multiple', 'aria-label': 'Actions'},
            () => [
              h(ToggleButton as any, {id: 'one'}, () => 'One'),
              h(ToggleButton as any, {id: 'two'}, () => 'Two'),
              h(ToggleButton as any, {id: 'three'}, () => 'Three'),
            ],
          ),
        ),
        h(Main, null, () =>
          h(GridList as any, {'aria-label': 'Table', selectionMode: 'single'}, () => [
            h(GridListItem as any, {id: 'r1'}, () => 'Foo 1'),
            h(GridListItem as any, {id: 'r2'}, () => 'Foo 2'),
            h(GridListItem as any, {id: 'r3'}, () => 'Foo 3'),
          ]),
        ),
      ]),
    )
    await nextTick()
    const buttons = [...document.querySelectorAll('.react-aria-ToggleButton')] as HTMLElement[]
    const table = document.querySelector('[role="grid"]') as HTMLElement
    const rows = [...table.querySelectorAll('[role="row"]')] as HTMLElement[]

    moveFocus(buttons[0])
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true}),
    )
    await nextTick()
    expect(document.activeElement!).toBe(buttons[1])

    // GridList rows use tabindex=-1; focus them like the collection's own manager would.
    moveFocus(rows[0])
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true, cancelable: true}),
    )
    await nextTick()
    const lastInGrid = document.activeElement as HTMLElement
    expect(lastInGrid).toBe(rows[1])

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(buttons[1])

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(lastInGrid)
  })

  it('Should allow 2+ landmarks with same role if they are labelled.', function () {
    const spyWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    mountTree(() =>
      h('div', [
        h(Navigation, {ariaLabel: 'First nav'}, () => navLinks()),
        h(Navigation, {ariaLabel: 'Second nav'}, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )

    expect(spyWarn).not.toHaveBeenCalled()
  })

  it('Should warn if 2+ landmarks with same role are used but not labelled.', async function () {
    const spyWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()

    const navs = roles('navigation')

    expect(spyWarn).toHaveBeenCalledWith(
      "Page contains more than one landmark with the 'navigation' role. If two or more landmarks on a page share the same role, all must be labeled with an aria-label or aria-labelledby attribute: ",
      navs,
    )
  })

  it('Should warn if 2+ landmarks with same role and same label', async function () {
    const spyWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    mountTree(() =>
      h('div', [
        h(Navigation, {ariaLabel: 'First nav'}, () => navLinks()),
        h(Navigation, {ariaLabel: 'First nav'}, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const navs = roles('navigation')

    expect(spyWarn).toHaveBeenCalledWith(
      "Page contains more than one landmark with the 'navigation' role and 'First nav' label. If two or more landmarks on a page share the same role, they must have unique labels: ",
      navs,
    )
  })

  it('Should not navigate to a landmark that has been removed from the DOM', async function () {
    const showRegion = ref(true)
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        showRegion.value
          ? h(Region, null, () => h('input', {'aria-label': 'First Name'}))
          : null,
        h(Main, null, () => h('input', {'aria-label': 'Last Name'})),
      ]),
    )
    await nextTick()

    const navigation = role('navigation')
    const region = role('region')
    const main = role('main')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(navigation)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    showRegion.value = false
    await nextTick()

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(navigation)
  })

  it('Should navigate to a landmark that has been added to the DOM', async function () {
    const showRegion = ref(false)
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'Last Name'})),
        showRegion.value
          ? h(Region, null, () => h('input', {'aria-label': 'First Name'}))
          : null,
      ]),
    )
    await nextTick()
    const navigation = role('navigation')
    const main = role('main')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(navigation)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    showRegion.value = true
    await nextTick()

    const region = role('region')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region)
  })

  it('Should navigate to a landmark that has been added as a child to an existing landmark.', async function () {
    const showRegion = ref(false)
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => [
          h('input', {'aria-label': 'Last Name'}),
          showRegion.value
            ? h(Region, null, () => h('input', {'aria-label': 'First Name'}))
            : null,
        ]),
      ]),
    )
    await nextTick()

    showRegion.value = true
    await nextTick()
    const main = role('main')
    const navigation = role('navigation')
    const region = role('region')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(navigation)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region)
  })

  it('Should navigate to a landmark that has been added as a parent to an existing landmark.', async function () {
    const wrapInMain = ref(false)
    const Contained = defineComponent({
      setup(_, {slots}) {
        return () =>
          h('div', [
            h(Navigation, null, () => navLinks()),
            h(Region, null, () => h('input', {'aria-label': 'Last Name'})),
            slots.default?.(),
          ])
      },
    })

    mountTree(() =>
      wrapInMain.value
        ? h(Main, null, () => [
            h('input', {'aria-label': 'Last Name'}),
            h(Contained),
          ])
        : h(Contained),
    )
    await nextTick()

    wrapInMain.value = true
    await nextTick()

    const main = role('main')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)
  })

  it('can alt+F6 to main landmark', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Region, null, () => h('input', {'aria-label': 'Last Name'})),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const navigation = role('navigation')
    const main = role('main')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(navigation)

    pressF6({altKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6({altKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(navigation)
  })

  it('alt+F6 does nothing if no main landmark', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Region, null, () => h('input', {'aria-label': 'Last Name'})),
      ]),
    )
    await nextTick()
    const navigation = role('navigation')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(navigation)

    pressF6({altKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(navigation)
  })

  it('can alt+F6 to main landmark if main is the only landmark', async function () {
    mountTree(() => h('div', [h(Main, null, () => h('input', {'aria-label': 'First Name'}))]))
    await nextTick()
    const main = role('main')

    pressF6({altKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6({altKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)
  })

  it('landmark has tabIndex="-1" when focused', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const navigation = role('navigation')
    const main = role('main')
    expectAttr(navigation, 'tabindex')
    expectAttr(main, 'tabindex')

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(navigation)
    expectAttr(navigation, 'tabindex', '-1')
    expectAttr(main, 'tabindex')

    pressF6()
    await nextTick()
    expectAttr(main, 'tabindex', '-1')
    expectAttr(navigation, 'tabindex')
  })

  it('cannot focus landmark with mouse', function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    const navigation = role('navigation')

    navigation.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}))
    navigation.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}))

    expect(document.activeElement!).toBe(document.body)
  })

  it('focuses the landmark again after toggling browser tabs', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const nav = role('navigation')

    pressF6()
    await nextTick()
    expectAttr(nav, 'tabindex', '-1')
    expect(document.activeElement!).toBe(nav)

    toggleBrowserTabs()

    expect(document.activeElement!).toBe(nav)
    expectAttr(nav, 'tabindex', '-1')
  })

  it('focuses the landmark again after toggling browser windows', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const nav = role('navigation')

    pressF6()
    await nextTick()
    expectAttr(nav, 'tabindex', '-1')
    expect(document.activeElement!).toBe(nav)

    toggleBrowserWindow()

    expect(document.activeElement!).toBe(nav)
    expectAttr(nav, 'tabindex', '-1')
  })

  it('loses the tabIndex=-1 if something else is focused', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const nav = role('navigation')

    pressF6()
    await nextTick()
    expectAttr(nav, 'tabindex', '-1')
    expect(document.activeElement!).toBe(nav)

    tab()
    await nextTick()

    expect(document.activeElement!).toBe(links()[0])
    expectAttr(nav, 'tabindex')
  })

  it('cleans up event listeners if all landmarks are unmounted', async function () {
    const onKeyDown = vi.fn()
    const showNav = ref(true)
    mountTree(() =>
      h('div', [
        h(
          'button',
          {
            onKeydown: onKeyDown,
          },
          'Focusable',
        ),
        showNav.value ? h(Navigation, null, () => navLinks()) : null,
      ]),
    )
    await nextTick()
    let nav = role('navigation')
    let button = document.querySelector('button') as HTMLElement

    button.focus()
    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(nav)

    expect(onKeyDown).not.toHaveBeenCalled()

    showNav.value = false
    await nextTick()
    button = document.querySelector('button') as HTMLElement

    button.focus()
    pressF6()

    expect(onKeyDown).toHaveBeenCalled()
  })

  it('updates the landmark if the label changes', async function () {
    const spyWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const secondLabel = ref('nav label 2')
    mountTree(() =>
      h('div', [
        h(Navigation, {ariaLabel: 'nav label 1'}, () => navLinks()),
        h(Navigation, {ariaLabel: secondLabel.value}, () =>
          h('ul', [
            h('li', [h('a', {href: '/product'}, 'Product')]),
            h('li', [h('a', {href: '/support'}, 'Support')]),
          ]),
        ),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const navs = roles('navigation')

    expect(spyWarn).not.toHaveBeenCalled()
    secondLabel.value = 'nav label 1'
    await nextTick()
    expect(spyWarn).toHaveBeenCalledWith(
      "Page contains more than one landmark with the 'navigation' role and 'nav label 1' label. If two or more landmarks on a page share the same role, they must have unique labels: ",
      navs,
    )
  })

  it('focus restores to previously focused landmark after blur and F6.', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const nav = role('navigation')

    pressF6()
    await nextTick()
    expectAttr(nav, 'tabindex', '-1')
    expect(document.activeElement).toBe(nav)

    ;(document.activeElement as HTMLElement).blur()
    await nextTick()
    expect(nav.getAttribute('tabindex')).not.toBe('-1')
    expect(document.activeElement!).toBe(document.body)

    pressF6()
    await nextTick()
    expectAttr(nav, 'tabindex', '-1')
    expect(document.activeElement!).toBe(nav)
  })

  it('landmark navigation fires custom event when wrapping forward', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()
    const main = role('main')

    const onLandmarkNavigation = vi.fn().mockImplementation((e: Event) => e.preventDefault())
    window.addEventListener(LANDMARK_NAVIGATION_EVENT, onLandmarkNavigation)

    tab()
    expect(document.activeElement!).toBe(links()[0])

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()

    expect(document.activeElement!).toBe(main)

    expect(onLandmarkNavigation).toHaveBeenCalledTimes(1)
    expect((onLandmarkNavigation.mock.calls[0][0] as CustomEvent).detail).toEqual({
      direction: 'forward',
    })

    window.removeEventListener(LANDMARK_NAVIGATION_EVENT, onLandmarkNavigation)
  })

  it('landmark navigation fires custom event when wrapping backward', async function () {
    mountTree(() =>
      h('div', [
        h(Navigation, null, () => navLinks()),
        h(Main, null, () => h('input', {'aria-label': 'First Name'})),
      ]),
    )
    await nextTick()

    const onLandmarkNavigation = vi.fn().mockImplementation((e: Event) => e.preventDefault())
    window.addEventListener(LANDMARK_NAVIGATION_EVENT, onLandmarkNavigation)

    tab()
    expect(document.activeElement!).toBe(links()[0])

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(links()[0])

    expect(onLandmarkNavigation).toHaveBeenCalledTimes(1)
    expect((onLandmarkNavigation.mock.calls[0][0] as CustomEvent).detail).toEqual({
      direction: 'backward',
    })

    window.removeEventListener(LANDMARK_NAVIGATION_EVENT, onLandmarkNavigation)
  })

  it('skips over aria-hidden landmarks', async function () {
    mountTree(() =>
      h('div', [
        h(Main, null, () => [
          h('div', {'aria-hidden': 'true'}, [
            h(Region, {'aria-label': 'Region 1'}, () =>
              h('input', {type: 'checkbox', 'aria-label': 'Checkbox label 1'}),
            ),
          ]),
          h('input', {'aria-label': 'First Name'}),
          h(Region, {'aria-label': 'Region 2'}, () =>
            h('input', {type: 'checkbox', 'aria-label': 'Checkbox label 2'}),
          ),
          h('input', {'aria-label': 'Last Name'}),
        ]),
      ]),
    )
    await nextTick()
    const main = role('main')
    // testing-library getAllByRole skips aria-hidden; mirror that here.
    const region2 = roles('region').find((el) => !el.closest('[aria-hidden="true"]'))!

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(region2)

    pressF6()
    await nextTick()
    expect(document.activeElement!).toBe(main)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(region2)

    pressF6({shiftKey: true})
    await nextTick()
    expect(document.activeElement!).toBe(main)
  })

  describe('LandmarkController', function () {
    it('should ensure keyboard listeners are active', async function () {
      const onLandmarkNavigation = vi.fn().mockImplementation((e: Event) => e.preventDefault())
      window.addEventListener(LANDMARK_NAVIGATION_EVENT, onLandmarkNavigation)

      pressF6()
      expect(onLandmarkNavigation).not.toHaveBeenCalled()

      const controller = UNSTABLE_createLandmarkController()

      pressF6()
      expect(onLandmarkNavigation).toHaveBeenCalledTimes(1)

      controller.dispose()
      onLandmarkNavigation.mockReset()

      pressF6()
      expect(onLandmarkNavigation).not.toHaveBeenCalled()

      window.removeEventListener(LANDMARK_NAVIGATION_EVENT, onLandmarkNavigation)
    })

    it('should navigate forward', async function () {
      mountTree(() =>
        h('div', [
          h(Navigation, null, () => navLinks()),
          h(Main, null, () => h('input', {'aria-label': 'First Name'})),
        ]),
      )
      await nextTick()

      tab()
      expect(document.activeElement).toBe(links()[0])

      const controller = UNSTABLE_createLandmarkController()

      controller.focusNext()
      await nextTick()
      expect(document.activeElement).toBe(role('main'))

      controller.navigate('forward')
      await nextTick()
      expect(document.activeElement).toBe(links()[0])

      controller.dispose()
    })

    it('should navigate backward', async function () {
      mountTree(() =>
        h('div', [
          h(Navigation, null, () => navLinks()),
          h(Main, null, () => h('input', {'aria-label': 'First Name'})),
        ]),
      )
      await nextTick()

      textbox().focus()

      const controller = UNSTABLE_createLandmarkController()

      controller.focusPrevious()
      await nextTick()
      expect(document.activeElement).toBe(role('navigation'))

      controller.navigate('backward')
      await nextTick()
      expect(document.activeElement).toBe(textbox())

      controller.dispose()
    })

    it('should focus main', async function () {
      mountTree(() =>
        h('div', [
          h(Navigation, null, () => navLinks()),
          h(Main, null, () => h('input', {'aria-label': 'First Name'})),
        ]),
      )
      await nextTick()

      textbox().focus()

      const controller = UNSTABLE_createLandmarkController()

      controller.focusMain()
      await nextTick()
      expect(document.activeElement).toBe(role('main'))

      controller.dispose()
    })
  })

  describe('singleton', function () {
    it('should store the landmark manager on the document', function () {
      // ensure a manager exists.
      const controller = UNSTABLE_createLandmarkController()
      const manager = (document as any)[LANDMARK_SYMBOL]
      expect(manager).toBeDefined()
      expect(typeof manager.version).toBe('number')
      expect(typeof manager.createLandmarkController).toBe('function')
      expect(typeof manager.registerLandmark).toBe('function')
      controller.dispose()
    })

    it('should replace the singleton with a new version', async function () {
      const wrapper = mountTree(() =>
        h('div', [h(Main, null, () => h('input', {'aria-label': 'First Name'}))]),
      )
      await nextTick()

      const controller = UNSTABLE_createLandmarkController()
      const newController = {
        navigate: vi.fn(),
        focusNext: vi.fn(),
        focusPrevious: vi.fn(),
        focusMain: vi.fn(),
        dispose: vi.fn(),
      }

      const manager = (document as any)[LANDMARK_SYMBOL]
      const unregister = vi.fn()
      const testLandmarkManager = {
        version: manager.version + 1,
        createLandmarkController: vi.fn().mockReturnValue(newController),
        registerLandmark: vi.fn().mockReturnValue(unregister),
      }

      ;(document as any)[LANDMARK_SYMBOL] = testLandmarkManager
      document.dispatchEvent(new CustomEvent(MANAGER_CHANGE_EVENT))
      await nextTick()

      expect(testLandmarkManager.registerLandmark).toHaveBeenCalledTimes(1)
      expect(testLandmarkManager.createLandmarkController).toHaveBeenCalledTimes(1)

      // Controller should now proxy to the new version.
      controller.navigate('forward')
      expect(newController.navigate).toHaveBeenCalledTimes(1)
      expect(newController.navigate).toHaveBeenCalledWith('forward', undefined)

      controller.focusNext()
      expect(newController.focusNext).toHaveBeenCalledTimes(1)

      controller.focusPrevious()
      expect(newController.focusPrevious).toHaveBeenCalledTimes(1)

      controller.focusMain()
      expect(newController.focusMain).toHaveBeenCalledTimes(1)

      controller.dispose()
      expect(newController.dispose).toHaveBeenCalledTimes(1)

      // Component should now point to the new manager.
      wrapper.unmount()
      expect(unregister).toHaveBeenCalledTimes(1)
    })
  })
})
