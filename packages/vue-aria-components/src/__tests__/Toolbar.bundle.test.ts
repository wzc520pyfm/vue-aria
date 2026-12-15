/**
 * Imports the built package root and the built Toolbar, ToggleButton,
 * ToggleButtonGroup, and Tabs entries from one clean `pnpm build`. Vitest
 * aliases point at source, so this runs in a separate Node process against
 * `dist/*.js`.
 */
import {describe, expect, it} from 'vitest'
import {acquireBundleBuildLock} from './bundleBuildLock'

const nodeChild = 'node:child_process'
const nodeFs = 'node:fs'
const nodePath = 'node:path'
const [{execFileSync}, {rmSync}, {join}] = await Promise.all([
  import(nodeChild) as Promise<{execFileSync: (file: string, args: string[], options: Record<string, unknown>) => string}>,
  import(nodeFs) as Promise<{rmSync: (path: string, options: {recursive: boolean; force: boolean}) => void}>,
  import(nodePath) as Promise<{join: (...parts: string[]) => string}>,
])
const proc = (globalThis as unknown as {process: {cwd: () => string; execPath: string}}).process
const repoRoot = proc.cwd()

const consumer = `
import {JSDOM} from 'jsdom'
import {pathToFileURL} from 'node:url'
const dom = new JSDOM('<!doctype html><html><body></body></html>', {url: 'http://localhost/'})
const w = dom.window
globalThis.window = w
globalThis.document = w.document
globalThis.HTMLElement = w.HTMLElement
globalThis.Element = w.Element
globalThis.Node = w.Node
globalThis.SVGElement = w.SVGElement
globalThis.MutationObserver = w.MutationObserver
globalThis.getComputedStyle = w.getComputedStyle.bind(w)
globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0)
globalThis.cancelAnimationFrame = (id) => clearTimeout(id)
const root = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/index.js').href
const sub = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Toolbar.js').href
const {createApp, h, nextTick, provide} = await import('vue')
const rootMod = await import(root)
const {DEFAULT_SLOT, ToggleButtonContext, ToggleGroupStateContext, ToggleButton: RootButton, TabsContext, TabListStateContext, GridListContext, GridListHeaderContext, ListStateContext, TagGroupContext, TagListContext, LabelContext, LinkContext, BreadcrumbsContext} = rootMod
const {Toolbar, ToolbarContext} = await import(sub)
const buttonEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/ToggleButton.js').href
const groupEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/ToggleButtonGroup.js').href
const tabsEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Tabs.js').href
const gridListEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/GridList.js').href
const useGridListEntry = pathToFileURL(process.cwd() + '/packages/vue-aria/dist/useGridList.js').href
const tagGroupEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/TagGroup.js').href
const useTagGroupEntry = pathToFileURL(process.cwd() + '/packages/vue-aria/dist/useTagGroup.js').href
const labelEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Label.js').href
const textEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Text.js').href
const buttonRacEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Button.js').href
const inputEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Input.js').href
const groupRacEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Group.js').href
const sliderEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Slider.js').href
const colorFieldEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/ColorField.js').href
const colorSliderEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/ColorSlider.js').href
const linkEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Link.js').href
const breadcrumbsEntry = pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/Breadcrumbs.js').href
const useLinkEntry = pathToFileURL(process.cwd() + '/packages/vue-aria/dist/useLink.js').href
const useBreadcrumbsEntry = pathToFileURL(process.cwd() + '/packages/vue-aria/dist/useBreadcrumbs.js').href
const buttonMod = await import(buttonEntry)
const groupMod = await import(groupEntry)
const tabsMod = await import(tabsEntry)
const gridListMod = await import(gridListEntry)
const useGridListMod = await import(useGridListEntry)
const tagGroupMod = await import(tagGroupEntry)
const useTagGroupMod = await import(useTagGroupEntry)
const labelMod = await import(labelEntry)
const textMod = await import(textEntry)
const buttonRacMod = await import(buttonRacEntry)
const inputMod = await import(inputEntry)
const groupRacMod = await import(groupRacEntry)
const sliderMod = await import(sliderEntry)
const colorFieldMod = await import(colorFieldEntry)
const colorSliderMod = await import(colorSliderEntry)
const linkMod = await import(linkEntry)
const breadcrumbsMod = await import(breadcrumbsEntry)
const useLinkMod = await import(useLinkEntry)
const useBreadcrumbsMod = await import(useBreadcrumbsEntry)
let message = ''
const host = document.createElement('div')
document.body.appendChild(host)
createApp({
  setup() {
    provide(ToolbarContext, {
      slots: {
        [DEFAULT_SLOT]: {
          'aria-label': 'From default',
          orientation: 'vertical',
          className: 'from-default',
        },
      },
      'aria-label': 'Flat should not apply',
    })
    return () => h(Toolbar, {}, () => 'child')
  },
  errorCaptured(err) {
    message = err instanceof Error ? err.message : String(err)
    return false
  },
}).mount(host)
const el = host.querySelector('[role="toolbar"]')
let missing = ''
const host2 = document.createElement('div')
document.body.appendChild(host2)
createApp({
  setup() {
    provide(ToolbarContext, {slots: {test: {'aria-label': 'Named'}}})
    return () => h(Toolbar, {slot: 'absent'})
  },
  errorCaptured(err) {
    missing = err instanceof Error ? err.message : String(err)
    return false
  },
}).mount(host2)
const tokenHost = document.createElement('div')
document.body.appendChild(tokenHost)
let tokenError = ''
createApp({
  setup() {
    provide(ToggleButtonContext, {
      slots: {
        [DEFAULT_SLOT]: {'aria-label': 'Token', className: 'from-token'},
      },
    })
    return () => h(buttonMod.ToggleButton, {}, () => 'Tok')
  },
  errorCaptured(err) {
    tokenError = err instanceof Error ? err.message : String(err)
    return false
  },
}).mount(tokenHost)
const tokenButton = tokenHost.querySelector('button')
let groupState = null
let buttonState = null
const pickHost = document.createElement('div')
document.body.appendChild(pickHost)
createApp({
  setup() {
    return () => h(groupMod.ToggleButtonGroup, {'aria-label': 'Pick'}, {
      default: (groupValues) => {
        groupState = groupValues.state
        return [
          h(RootButton, {id: 'a'}, {
            default: (buttonValues) => {
              buttonState = buttonValues.state
              return 'A'
            },
          }),
          h(groupMod.ToggleButton, {id: 'b'}, () => 'B'),
        ]
      },
    })
  },
}).mount(pickHost)
const choice = pickHost.querySelector('button')
choice.click()
await nextTick()
const choices = [...pickHost.querySelectorAll('button')]
const tabsHost = document.createElement('div')
document.body.appendChild(tabsHost)
createApp({
  setup() {
    return () => h(tabsMod.Tabs, {'aria-label': 'Bundle'}, () => [
      h(tabsMod.TabList, {}, () => [
        h(tabsMod.Tab, {id: 'a'}, () => 'A'),
        h(tabsMod.Tab, {id: 'b'}, () => 'B'),
      ]),
      h(tabsMod.TabPanel, {id: 'a'}, () => 'PA'),
      h(tabsMod.TabPanel, {id: 'b'}, () => 'PB'),
    ])
  },
}).mount(tabsHost)
await nextTick()
const tabsList = tabsHost.querySelector('[role="tablist"]')
const tabsSelected = tabsHost.querySelector('[aria-selected="true"]')
const crossHost = document.createElement('div')
document.body.appendChild(crossHost)
createApp({
  setup() {
    provide(TabsContext, {orientation: 'vertical', 'aria-label': 'From root ctx'})
    return () => h(tabsMod.Tabs, {}, () => [
      h(tabsMod.TabList, {}, () => [h(tabsMod.Tab, {id: 'x'}, () => 'X')]),
      h(tabsMod.TabPanel, {id: 'x'}, () => 'PX'),
    ])
  },
}).mount(crossHost)
await nextTick()
const crossList = crossHost.querySelector('[role="tablist"]')
const gridHost = document.createElement('div')
document.body.appendChild(gridHost)
createApp({
  setup() {
    return () => h(gridListMod.GridList, {'aria-label': 'Bundle'}, () => [
      h(gridListMod.GridListItem, {id: 'a'}, () => 'A'),
    ])
  },
}).mount(gridHost)
await nextTick()
const gridEl = gridHost.querySelector('[role="grid"]')
const gridCrossHost = document.createElement('div')
document.body.appendChild(gridCrossHost)
createApp({
  setup() {
    provide(GridListContext, {'aria-label': 'From root grid ctx', className: 'from-root-grid'})
    return () => h(gridListMod.GridList, {}, () => [
      h(gridListMod.GridListItem, {id: 'x'}, () => 'X'),
    ])
  },
}).mount(gridCrossHost)
await nextTick()
const gridCross = gridCrossHost.querySelector('[role="grid"]')
const tagHost = document.createElement('div')
document.body.appendChild(tagHost)
createApp({
  setup() {
    return () => h(tagGroupMod.TagGroup, {}, () => [
      h(labelMod.Label, {}, () => 'Bundle tags'),
      h(tagGroupMod.TagList, {}, () => [
        h(tagGroupMod.Tag, {id: 'a', textValue: 'A'}, {
          default: (v) => ['A', v.allowsRemoving ? h(buttonRacMod.Button, {slot: 'remove'}, () => 'x') : null],
        }),
      ]),
      h(textMod.Text, {slot: 'description'}, () => 'Desc'),
    ])
  },
}).mount(tagHost)
await nextTick()
const tagGrid = tagHost.querySelector('[role="grid"]')
const tagLabel = tagHost.querySelector('.react-aria-Label')
const tagDesc = tagHost.querySelector('.react-aria-Text')
const tagCrossHost = document.createElement('div')
document.body.appendChild(tagCrossHost)
createApp({
  setup() {
    provide(TagGroupContext, {'aria-label': 'From root tag ctx', className: 'from-root-tag'})
    return () => h(tagGroupMod.TagGroup, {}, () => [
      h(tagGroupMod.TagList, {}, () => [
        h(tagGroupMod.Tag, {id: 'x', textValue: 'X'}, () => 'X'),
      ]),
    ])
  },
}).mount(tagCrossHost)
await nextTick()
const tagCross = tagCrossHost.querySelector('[role="grid"]')
// Cross-entry LabelContext: TagGroup subpath provides, Label subpath consumes.
const labelCtxSame = LabelContext === labelMod.LabelContext
// Input / Group / Slider Symbol.for identity across root vs Color* / own subpaths.
const inputCtxSame = rootMod.InputContext === inputMod.InputContext
const inputCtxFor = inputMod.InputContext === Symbol.for('vue-aria-components.InputContext')
const groupCtxSame = rootMod.GroupContext === groupRacMod.GroupContext
const groupCtxFor = groupRacMod.GroupContext === Symbol.for('vue-aria-components.GroupContext')
const sliderStateSame = rootMod.SliderStateContext === sliderMod.SliderStateContext
const sliderStateFor = sliderMod.SliderStateContext === Symbol.for('vue-aria-components.SliderStateContext')
const sliderTrackSame = rootMod.SliderTrackContext === sliderMod.SliderTrackContext
const sliderTrackFor = sliderMod.SliderTrackContext === Symbol.for('vue-aria-components.SliderTrackContext')
const sliderOutputSame = rootMod.SliderOutputContext === sliderMod.SliderOutputContext
const sliderOutputFor = sliderMod.SliderOutputContext === Symbol.for('vue-aria-components.SliderOutputContext')
const colorFieldCtxFor = colorFieldMod.ColorFieldContext === Symbol.for('vue-aria-components.ColorFieldContext')
const colorSliderCtxFor = colorSliderMod.ColorSliderContext === Symbol.for('vue-aria-components.ColorSliderContext')
const colorFieldOmitsInput = colorFieldMod.Input === undefined
const colorFieldOmitsFieldError = colorFieldMod.FieldError === undefined
const colorSliderOmitsTrack = colorSliderMod.SliderTrack === undefined
const colorSliderOmitsOutput = colorSliderMod.SliderOutput === undefined
const linkHost = document.createElement('div')
document.body.appendChild(linkHost)
createApp({
  setup() {
    return () => h(linkMod.Link, {href: '/bundle'}, () => 'Bundle link')
  },
}).mount(linkHost)
await nextTick()
const linkEl = linkHost.querySelector('a')
const crumbsHost = document.createElement('div')
document.body.appendChild(crumbsHost)
createApp({
  setup() {
    return () => h(breadcrumbsMod.Breadcrumbs, {}, () => [
      h(breadcrumbsMod.Breadcrumb, {id: 'a'}, () => h(breadcrumbsMod.Link, {href: '/'}, () => 'A')),
      h(breadcrumbsMod.Breadcrumb, {id: 'b'}, () => h(breadcrumbsMod.Link, {}, () => 'B')),
    ])
  },
}).mount(crumbsHost)
await nextTick()
const crumbsOl = crumbsHost.querySelector('ol')
const crumbsCrossHost = document.createElement('div')
document.body.appendChild(crumbsCrossHost)
createApp({
  setup() {
    provide(BreadcrumbsContext, {'aria-label': 'From root crumbs ctx', className: 'from-root-crumbs'})
    return () => h(breadcrumbsMod.Breadcrumbs, {}, () => [
      h(breadcrumbsMod.Breadcrumb, {id: 'x'}, () => h(linkMod.Link, {}, () => 'X')),
    ])
  },
}).mount(crumbsCrossHost)
await nextTick()
const crumbsCross = crumbsCrossHost.querySelector('ol')
const linkCtxSame = LinkContext === linkMod.LinkContext
const linkCtxFor = linkMod.LinkContext === Symbol.for('vue-aria-components.LinkContext')
const breadcrumbsCtxSame = BreadcrumbsContext === breadcrumbsMod.BreadcrumbsContext
const breadcrumbsCtxFor = breadcrumbsMod.BreadcrumbsContext === Symbol.for('vue-aria-components.BreadcrumbsContext')
// tsup splitting:false inlines per entry, so component function identity is not
 // shared across Link.js vs Breadcrumbs.js — only Symbol.for context identity is.
const breadcrumbsReexportsLink = typeof breadcrumbsMod.Link === 'object' || typeof breadcrumbsMod.Link === 'function'
const linkOmitsBreadcrumbs = linkMod.Breadcrumbs === undefined
const linkOmitsCollection = linkMod.Collection === undefined
const breadcrumbsOmitsCollection = breadcrumbsMod.Collection === undefined
const breadcrumbsOmitsDefaultSlot = breadcrumbsMod.DEFAULT_SLOT === undefined
const breadcrumbsOmitsButton = breadcrumbsMod.Button === undefined
const breadcrumbsOmitsLabel = breadcrumbsMod.Label === undefined
const breadcrumbsOmitsText = breadcrumbsMod.Text === undefined
console.log(JSON.stringify({
  ariaLabel: el && el.getAttribute('aria-label'),
  orientation: el && el.getAttribute('aria-orientation'),
  dataOrientation: el && el.getAttribute('data-orientation'),
  className: el && el.className,
  text: el && el.textContent,
  error: message,
  missing,
  tokenError,
  tokenLabel: tokenButton && tokenButton.getAttribute('aria-label'),
  tokenClass: tokenButton && tokenButton.className,
  stateSame: ToggleGroupStateContext === groupMod.ToggleGroupStateContext,
  buttonCtxSame: ToggleButtonContext === buttonMod.ToggleButtonContext,
  groupOmitsContext: groupMod.ToggleButtonContext === undefined,
  groupOmitsIndicator: groupMod.SelectionIndicator === undefined,
  choiceRole: choice && choice.getAttribute('role'),
  choiceChecked: choice && choice.getAttribute('aria-checked'),
  otherChecked: choices[1] && choices[1].getAttribute('aria-checked'),
  groupHasA: !!(groupState && groupState.selectedKeys.has('a')),
  buttonSelected: !!(buttonState && buttonState.isSelected),
  sameSelectionObject: !!(groupState && buttonState && groupState.selectedKeys === buttonState),
  tabsRole: tabsList && tabsList.getAttribute('role'),
  tabsSelected: tabsSelected && tabsSelected.textContent,
  tabsCtxSame: TabsContext === tabsMod.TabsContext,
  tabsStateSame: TabListStateContext === tabsMod.TabListStateContext,
  tabsOmitsIndicator: tabsMod.SelectionIndicator === undefined,
  tabsOmitsDefaultSlot: tabsMod.DEFAULT_SLOT === undefined,
  tabsCrossOrientation: crossList && crossList.getAttribute('aria-orientation'),
  rootExportsTabPanels: rootMod.TabPanels != null,
  gridRole: gridEl && gridEl.getAttribute('role'),
  gridCtxSame: GridListContext === gridListMod.GridListContext,
  gridHeaderCtxSame: GridListHeaderContext === gridListMod.GridListHeaderContext,
  gridListStateSame: ListStateContext === gridListMod.ListStateContext,
  gridOmitsIndicator: gridListMod.SelectionIndicator === undefined,
  gridOmitsDefaultSlot: gridListMod.DEFAULT_SLOT === undefined,
  gridCrossLabel: gridCross && gridCross.getAttribute('aria-label'),
  rootExportsGridList: rootMod.GridList != null,
  useGridListHook: typeof useGridListMod.useGridList === 'function',
  useGridListItemHook: typeof useGridListMod.useGridListItem === 'function',
  useGridListSectionHook: typeof useGridListMod.useGridListSection === 'function',
  useGridListSelectionCheckboxHook: typeof useGridListMod.useGridListSelectionCheckbox === 'function',
  tagRole: tagGrid && tagGrid.getAttribute('role'),
  tagGroupFn: typeof tagGroupMod.TagGroup === 'object' || typeof tagGroupMod.TagGroup === 'function',
  tagListFn: typeof tagGroupMod.TagList === 'object' || typeof tagGroupMod.TagList === 'function',
  tagFn: typeof tagGroupMod.Tag === 'object' || typeof tagGroupMod.Tag === 'function',
  tagGroupCtxSame: TagGroupContext === tagGroupMod.TagGroupContext,
  tagListCtxSame: TagListContext === tagGroupMod.TagListContext,
  tagGroupCtxFor: tagGroupMod.TagGroupContext === Symbol.for('vue-aria-components.TagGroupContext'),
  tagListCtxFor: tagGroupMod.TagListContext === Symbol.for('vue-aria-components.TagListContext'),
  tagOmitsIndicator: tagGroupMod.SelectionIndicator === undefined,
  tagOmitsDefaultSlot: tagGroupMod.DEFAULT_SLOT === undefined,
  tagOmitsCollection: tagGroupMod.Collection === undefined,
  tagOmitsButton: tagGroupMod.Button === undefined,
  tagOmitsLabel: tagGroupMod.Label === undefined,
  tagOmitsText: tagGroupMod.Text === undefined,
  tagCrossLabel: tagCross && tagCross.getAttribute('aria-label'),
  rootExportsTagGroup: rootMod.TagGroup != null,
  useTagGroupHook: typeof useTagGroupMod.useTagGroup === 'function',
  useTagHook: typeof useTagGroupMod.useTag === 'function',
  labelCtxSame,
  tagLabelText: tagLabel && tagLabel.textContent,
  tagDescribed: !!(tagGrid && tagGrid.getAttribute('aria-labelledby')),
  tagDescText: tagDesc && tagDesc.textContent,
  tagLabelledByMatches: !!(tagGrid && tagLabel && tagGrid.getAttribute('aria-labelledby') === tagLabel.id),
  inputCtxSame,
  inputCtxFor,
  groupCtxSame,
  groupCtxFor,
  sliderStateSame,
  sliderStateFor,
  sliderTrackSame,
  sliderTrackFor,
  sliderOutputSame,
  sliderOutputFor,
  colorFieldCtxFor,
  colorSliderCtxFor,
  colorFieldOmitsInput,
  colorFieldOmitsFieldError,
  colorSliderOmitsTrack,
  colorSliderOmitsOutput,
  rootExportsColorField: rootMod.ColorField != null,
  rootExportsColorSlider: rootMod.ColorSlider != null,
  linkHref: linkEl && linkEl.getAttribute('href'),
  linkClass: linkEl && linkEl.className,
  linkCtxSame,
  linkCtxFor,
  crumbsRole: crumbsOl && crumbsOl.getAttribute('role'),
  crumbsLabel: crumbsOl && crumbsOl.getAttribute('aria-label'),
  crumbsClass: crumbsOl && crumbsOl.className,
  crumbsCurrent: !!(crumbsOl && crumbsOl.querySelector('[data-current="true"]')),
  breadcrumbsCtxSame,
  breadcrumbsCtxFor,
  breadcrumbsReexportsLink,
  linkOmitsBreadcrumbs,
  linkOmitsCollection,
  breadcrumbsOmitsCollection,
  breadcrumbsOmitsDefaultSlot,
  breadcrumbsOmitsButton,
  breadcrumbsOmitsLabel,
  breadcrumbsOmitsText,
  crumbsCrossLabel: crumbsCross && crumbsCross.getAttribute('aria-label'),
  rootExportsLink: rootMod.Link != null,
  rootExportsBreadcrumbs: rootMod.Breadcrumbs != null,
  useLinkHook: typeof useLinkMod.useLink === 'function',
  useBreadcrumbsHook: typeof useBreadcrumbsMod.useBreadcrumbs === 'function',
  useBreadcrumbItemHook: typeof useBreadcrumbsMod.useBreadcrumbItem === 'function',
}))
`

describe('built vue-aria-components entries', () => {
  it('uses the root DEFAULT_SLOT with Toolbar from the subpath bundle', {timeout: 300_000}, () => {
    const release = acquireBundleBuildLock()
    try {
      for (const pkg of ['vue-stately', 'vue-aria', 'vue-aria-components']) {
        rmSync(join(repoRoot, 'packages', pkg, 'dist'), {recursive: true, force: true})
      }
      execFileSync('pnpm', ['build'], {cwd: repoRoot, stdio: 'inherit'})
      const output = execFileSync(proc.execPath, ['--input-type=module'], {
        cwd: repoRoot,
        input: consumer,
        encoding: 'utf8',
      })
    const result = JSON.parse(output.trim().split('\n').at(-1)!) as {
      ariaLabel: string | null
      orientation: string | null
      dataOrientation: string | null
      className: string | null
      text: string | null
      error: string
      missing: string
      tokenError: string
      tokenLabel: string | null
      tokenClass: string | null
      stateSame: boolean
      buttonCtxSame: boolean
      groupOmitsContext: boolean
      groupOmitsIndicator: boolean
      choiceRole: string | null
      choiceChecked: string | null
      otherChecked: string | null
      groupHasA: boolean
      buttonSelected: boolean
      sameSelectionObject: boolean
      tabsRole: string | null
      tabsSelected: string | null
      tabsCtxSame: boolean
      tabsStateSame: boolean
      tabsOmitsIndicator: boolean
      tabsOmitsDefaultSlot: boolean
      tabsCrossOrientation: string | null
      rootExportsTabPanels: boolean
      gridRole: string | null
      gridCtxSame: boolean
      gridHeaderCtxSame: boolean
      gridListStateSame: boolean
      gridOmitsIndicator: boolean
      gridOmitsDefaultSlot: boolean
      gridCrossLabel: string | null
      rootExportsGridList: boolean
      useGridListHook: boolean
      useGridListItemHook: boolean
      useGridListSectionHook: boolean
      useGridListSelectionCheckboxHook: boolean
      tagRole: string | null
      tagGroupFn: boolean
      tagListFn: boolean
      tagFn: boolean
      tagGroupCtxSame: boolean
      tagListCtxSame: boolean
      tagGroupCtxFor: boolean
      tagListCtxFor: boolean
      tagOmitsIndicator: boolean
      tagOmitsDefaultSlot: boolean
      tagOmitsCollection: boolean
      tagOmitsButton: boolean
      tagOmitsLabel: boolean
      tagOmitsText: boolean
      tagCrossLabel: string | null
      rootExportsTagGroup: boolean
      useTagGroupHook: boolean
      useTagHook: boolean
      labelCtxSame: boolean
      tagLabelText: string | null
      tagDescribed: boolean
      tagDescText: string | null
      tagLabelledByMatches: boolean
      inputCtxSame: boolean
      inputCtxFor: boolean
      groupCtxSame: boolean
      groupCtxFor: boolean
      sliderStateSame: boolean
      sliderStateFor: boolean
      sliderTrackSame: boolean
      sliderTrackFor: boolean
      sliderOutputSame: boolean
      sliderOutputFor: boolean
      colorFieldCtxFor: boolean
      colorSliderCtxFor: boolean
      colorFieldOmitsInput: boolean
      colorFieldOmitsFieldError: boolean
      colorSliderOmitsTrack: boolean
      colorSliderOmitsOutput: boolean
      rootExportsColorField: boolean
      rootExportsColorSlider: boolean
      linkHref: string | null
      linkClass: string | null
      linkCtxSame: boolean
      linkCtxFor: boolean
      crumbsRole: string | null
      crumbsLabel: string | null
      crumbsClass: string | null
      crumbsCurrent: boolean
      breadcrumbsCtxSame: boolean
      breadcrumbsCtxFor: boolean
      breadcrumbsReexportsLink: boolean
      linkOmitsBreadcrumbs: boolean
      linkOmitsCollection: boolean
      breadcrumbsOmitsCollection: boolean
      breadcrumbsOmitsDefaultSlot: boolean
      breadcrumbsOmitsButton: boolean
      breadcrumbsOmitsLabel: boolean
      breadcrumbsOmitsText: boolean
      crumbsCrossLabel: string | null
      rootExportsLink: boolean
      rootExportsBreadcrumbs: boolean
      useLinkHook: boolean
      useBreadcrumbsHook: boolean
      useBreadcrumbItemHook: boolean
    }
    expect(result.error).toBe('')
    expect(result.ariaLabel).toBe('From default')
    expect(result.orientation).toBe('vertical')
    expect(result.dataOrientation).toBe('vertical')
    expect(result.className).toContain('from-default')
    expect(result.text).toContain('child')
    expect(result.missing).toMatch(/Invalid slot "absent"/)
    expect(result.tokenError).toBe('')
    expect(result.tokenLabel).toBe('Token')
    expect(result.tokenClass).toContain('from-token')
    expect(result.stateSame).toBe(true)
    expect(result.buttonCtxSame).toBe(true)
    expect(result.groupOmitsContext).toBe(true)
    expect(result.groupOmitsIndicator).toBe(true)
    expect(result.choiceRole).toBe('radio')
    expect(result.choiceChecked).toBe('true')
    expect(result.otherChecked).toBe('false')
    expect(result.groupHasA).toBe(true)
    expect(result.buttonSelected).toBe(true)
    expect(result.sameSelectionObject).toBe(false)
    expect(result.tabsRole).toBe('tablist')
    expect(result.tabsSelected).toContain('A')
    expect(result.tabsCtxSame).toBe(true)
    expect(result.tabsStateSame).toBe(true)
    expect(result.tabsOmitsIndicator).toBe(true)
    expect(result.tabsOmitsDefaultSlot).toBe(true)
    expect(result.tabsCrossOrientation).toBe('vertical')
    expect(result.rootExportsTabPanels).toBe(true)
    expect(result.gridRole).toBe('grid')
    expect(result.gridCtxSame).toBe(true)
    expect(result.gridHeaderCtxSame).toBe(true)
    expect(result.gridListStateSame).toBe(true)
    expect(result.gridOmitsIndicator).toBe(true)
    expect(result.gridOmitsDefaultSlot).toBe(true)
    expect(result.gridCrossLabel).toBe('From root grid ctx')
    expect(result.rootExportsGridList).toBe(true)
    expect(result.useGridListHook).toBe(true)
    expect(result.useGridListItemHook).toBe(true)
    expect(result.useGridListSectionHook).toBe(true)
    expect(result.useGridListSelectionCheckboxHook).toBe(true)
    expect(result.tagRole).toBe('grid')
    expect(result.tagGroupFn).toBe(true)
    expect(result.tagListFn).toBe(true)
    expect(result.tagFn).toBe(true)
    expect(result.tagGroupCtxSame).toBe(true)
    expect(result.tagListCtxSame).toBe(true)
    expect(result.tagGroupCtxFor).toBe(true)
    expect(result.tagListCtxFor).toBe(true)
    expect(result.tagOmitsIndicator).toBe(true)
    expect(result.tagOmitsDefaultSlot).toBe(true)
    expect(result.tagOmitsCollection).toBe(true)
    expect(result.tagOmitsButton).toBe(true)
    expect(result.tagOmitsLabel).toBe(true)
    expect(result.tagOmitsText).toBe(true)
    expect(result.tagCrossLabel).toBe('From root tag ctx')
    expect(result.rootExportsTagGroup).toBe(true)
    expect(result.useTagGroupHook).toBe(true)
    expect(result.useTagHook).toBe(true)
    expect(result.labelCtxSame).toBe(true)
    expect(result.tagLabelText).toBe('Bundle tags')
    expect(result.tagDescribed).toBe(true)
    expect(result.tagDescText).toBe('Desc')
    expect(result.tagLabelledByMatches).toBe(true)
    expect(result.inputCtxSame).toBe(true)
    expect(result.inputCtxFor).toBe(true)
    expect(result.groupCtxSame).toBe(true)
    expect(result.groupCtxFor).toBe(true)
    expect(result.sliderStateSame).toBe(true)
    expect(result.sliderStateFor).toBe(true)
    expect(result.sliderTrackSame).toBe(true)
    expect(result.sliderTrackFor).toBe(true)
    expect(result.sliderOutputSame).toBe(true)
    expect(result.sliderOutputFor).toBe(true)
    expect(result.colorFieldCtxFor).toBe(true)
    expect(result.colorSliderCtxFor).toBe(true)
    expect(result.colorFieldOmitsInput).toBe(true)
    expect(result.colorFieldOmitsFieldError).toBe(true)
    expect(result.colorSliderOmitsTrack).toBe(true)
    expect(result.colorSliderOmitsOutput).toBe(true)
    expect(result.rootExportsColorField).toBe(true)
    expect(result.rootExportsColorSlider).toBe(true)
    expect(result.linkHref).toBe('/bundle')
    expect(result.linkClass).toContain('react-aria-Link')
    expect(result.linkCtxSame).toBe(true)
    expect(result.linkCtxFor).toBe(true)
    expect(result.crumbsLabel).toBe('Breadcrumbs')
    expect(result.crumbsClass).toContain('react-aria-Breadcrumbs')
    expect(result.crumbsCurrent).toBe(true)
    expect(result.breadcrumbsCtxSame).toBe(true)
    expect(result.breadcrumbsCtxFor).toBe(true)
    expect(result.breadcrumbsReexportsLink).toBe(true)
    expect(result.linkOmitsBreadcrumbs).toBe(true)
    expect(result.linkOmitsCollection).toBe(true)
    expect(result.breadcrumbsOmitsCollection).toBe(true)
    expect(result.breadcrumbsOmitsDefaultSlot).toBe(true)
    expect(result.breadcrumbsOmitsButton).toBe(true)
    expect(result.breadcrumbsOmitsLabel).toBe(true)
    expect(result.breadcrumbsOmitsText).toBe(true)
    expect(result.crumbsCrossLabel).toBe('From root crumbs ctx')
    expect(result.rootExportsLink).toBe(true)
    expect(result.rootExportsBreadcrumbs).toBe(true)
    expect(result.useLinkHook).toBe(true)
    expect(result.useBreadcrumbsHook).toBe(true)
    expect(result.useBreadcrumbItemHook).toBe(true)
    } finally {
      release()
    }
  })
})
