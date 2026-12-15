import {defineComponent, isRef, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import {
  BehaviorElement,
  behaviorAdapter,
  chain,
  HiddenSelect,
  mergeProps,
  toHeroDataAttrs,
  useButton,
  useCheckbox,
  useCheckboxGroup,
  useCheckboxGroupItem,
  useDialog,
  useFocusScope,
  useFocusVisible,
  useHiddenSelect,
  useHover,
  useInteractOutside,
  useInvalid,
  useListBox,
  useListBoxSection,
  useOption,
  ListKeyboardDelegate,
  useModal,
  useModalOverlay,
  useOverlayTrigger,
  usePlacement,
  usePopover,
  usePresenceState,
  usePress,
  usePreventScroll,
  useRadio,
  useRadioGroup,
  useSelect,
  useSelectable,
  useSwitch,
  useToolbar,
  useTooltip,
  useTooltipTrigger,
} from 'vue-aria'
import type {
  AriaHiddenSelectOptions,
  AriaHiddenSelectProps,
  AriaSelectOptions,
  AriaSelectProps,
  AriaToolbarProps,
  HiddenSelectAria,
  HiddenSelectProps,
  SelectAria,
  ToolbarAria,
} from 'vue-aria'
import type {ToolbarProps, ToolbarRenderProps} from 'vue-aria-components'
import {useToolbar as useToolbarSubpath} from 'vue-aria/useToolbar'
import {useClipboard as useClipboardSubpath} from 'vue-aria/useClipboard'
import {useFocusRing as useFocusRingSubpath} from 'vue-aria/useFocusRing'
import {FocusRing as FocusRingSubpath} from 'vue-aria/FocusRing'
import {useFocusVisible as useFocusVisibleSubpath, setInteractionModality as setInteractionModalitySubpath} from 'vue-aria/useFocusVisible'
import {Toolbar as ToolbarSubpath, ToolbarContext as ToolbarContextSubpath} from 'vue-aria-components/Toolbar'
import {DEFAULT_SLOT} from 'vue-aria-components'
import * as ToolbarEntry from 'vue-aria-components/Toolbar'
import * as vueAriaRoot from 'vue-aria'
import * as vueAriaComponentsRoot from 'vue-aria-components'
import * as vueStatelyRoot from 'vue-stately'
import {
  useCheckboxGroupState,
  useOverlayTriggerState,
  useRadioGroupState,
  useToggleState,
  useTooltipTriggerState,
} from 'vue-stately'

describe('vue-aria main entry', () => {
  it('re-exports the first-batch public surface and overlay hooks', () => {
    expect(typeof usePress).toBe('function')
    expect(typeof useHover).toBe('function')
    expect(typeof useFocusVisible).toBe('function')
    expect(typeof useButton).toBe('function')
    expect(typeof useSelectable).toBe('function')
    expect(typeof usePresenceState).toBe('function')
    expect(typeof useInvalid).toBe('function')
    expect(typeof usePlacement).toBe('function')
    expect(typeof toHeroDataAttrs).toBe('function')
    expect(typeof mergeProps).toBe('function')
    expect(typeof chain).toBe('function')
    expect(BehaviorElement).toBeDefined()
    expect(behaviorAdapter.name).toBe('vue-aria')
    expect(typeof useOverlayTrigger).toBe('function')
    expect(typeof useDialog).toBe('function')
    expect(typeof useModal).toBe('function')
    expect(typeof useModalOverlay).toBe('function')
    expect(typeof usePopover).toBe('function')
    expect(typeof useTooltip).toBe('function')
    expect(typeof useTooltipTrigger).toBe('function')
    expect(typeof usePreventScroll).toBe('function')
    expect(typeof useFocusScope).toBe('function')
    expect(typeof useInteractOutside).toBe('function')
    expect(typeof useListBox).toBe('function')
    expect(typeof useOption).toBe('function')
    expect(typeof useListBoxSection).toBe('function')
    expect(typeof ListKeyboardDelegate).toBe('function')
    expect(typeof useSelect).toBe('function')
    expect(typeof useHiddenSelect).toBe('function')
    expect(HiddenSelect).toBeDefined()
    // Type-level presence check (compile-time): the official root re-exports
    // these types, and so must the vue-aria root.
    const typeProbe = (
      _selectProps: AriaSelectProps | null,
      _selectOptions: AriaSelectOptions | null,
      _selectAria: SelectAria | null,
      _hiddenProps: AriaHiddenSelectProps | null,
      _hiddenOptions: AriaHiddenSelectOptions | null,
      _hiddenPropsFull: HiddenSelectProps | null,
      _hiddenAria: HiddenSelectAria | null,
    ) => [_selectProps, _selectOptions, _selectAria, _hiddenProps, _hiddenOptions, _hiddenPropsFull, _hiddenAria]
    expect(typeof typeProbe).toBe('function')
    expect(typeof useToolbar).toBe('function')
    expect(useToolbarSubpath).toBe(useToolbar)
    expect(typeof vueAriaRoot.useToggleButton).toBe('function')
    expect(typeof vueAriaRoot.useToggleButtonGroup).toBe('function')
    expect(typeof vueAriaRoot.useToggleButtonGroupItem).toBe('function')
    expect(typeof vueStatelyRoot.useToggleGroupState).toBe('function')
    expect(vueAriaComponentsRoot).toHaveProperty('ToggleButton')
    expect(vueAriaComponentsRoot).toHaveProperty('ToggleButtonContext')
    expect(vueAriaComponentsRoot).toHaveProperty('ToggleButtonGroup')
    expect(vueAriaComponentsRoot).toHaveProperty('ToggleButtonGroupContext')
    expect(vueAriaComponentsRoot).toHaveProperty('ToggleGroupStateContext')
    expect(vueAriaComponentsRoot).not.toHaveProperty('SelectionIndicator')
    expect(vueAriaComponentsRoot).not.toHaveProperty('SelectionIndicatorContext')
    expect(vueAriaComponentsRoot).not.toHaveProperty('SharedElementTransition')
    expect(ToolbarSubpath).toBe((vueAriaComponentsRoot as Record<string, unknown>).Toolbar)
    expect(ToolbarContextSubpath).toBe((vueAriaComponentsRoot as Record<string, unknown>).ToolbarContext)
    const toolbarOptions: AriaToolbarProps = {orientation: 'vertical', 'aria-label': 'Tools'}
    const toolbarStyle: ToolbarProps = {
      orientation: 'horizontal',
      className: (values) => values.defaultClassName ?? values.orientation,
      style: (values) => values.defaultStyle,
    }
    const toolbarRender: ToolbarRenderProps = {orientation: 'vertical'}
    const toolbarProbe = (_aria: ToolbarAria | null, _props: ToolbarProps | null) => toolbarRender.orientation
    expect(toolbarStyle.className).toBeTypeOf('function')
    expect(toolbarStyle.style).toBeTypeOf('function')
    expect(toolbarOptions.orientation).toBe('vertical')
    expect(toolbarOptions['aria-label']).toBe('Tools')
    expect(toolbarProbe(null, toolbarStyle)).toBe('vertical')
    expect(typeof DEFAULT_SLOT).toBe('symbol')
    expect(vueAriaComponentsRoot.DEFAULT_SLOT).toBe(DEFAULT_SLOT)
    expect(ToolbarEntry).not.toHaveProperty('DEFAULT_SLOT')
    expect(ToolbarEntry).not.toHaveProperty('Provider')
    expect(ToolbarEntry).not.toHaveProperty('useContextProps')
    expect(ToolbarEntry).not.toHaveProperty('useSlottedContext')
  })

  it('keeps all three interaction *Props objects unwrapped', () => {
    let pressProps: ReturnType<typeof usePress>['pressProps'] | undefined
    let hoverProps: ReturnType<typeof useHover>['hoverProps'] | undefined
    let focusProps: ReturnType<typeof useFocusVisible>['focusProps'] | undefined

    const Probe = defineComponent({
      setup() {
        pressProps = usePress().pressProps
        hoverProps = useHover().hoverProps
        focusProps = useFocusVisible().focusProps
        return () => null
      },
    })
    mount(Probe)

    expect(isRef(pressProps)).toBe(false)
    expect(isRef(hoverProps)).toBe(false)
    expect(isRef(focusProps)).toBe(false)
    expect(typeof pressProps?.onPointerdown).toBe('function')
    expect(typeof hoverProps?.onPointerenter).toBe('function')
    expect(typeof focusProps?.onFocus).toBe('function')
  })

  it('keeps new overlay *Props objects unwrapped (not ComputedRef)', () => {
    let triggerProps: ReturnType<typeof useOverlayTrigger>['triggerProps'] | undefined
    let overlayProps: ReturnType<typeof useOverlayTrigger>['overlayProps'] | undefined
    let dialogProps: ReturnType<typeof useDialog>['dialogProps'] | undefined
    let titleProps: ReturnType<typeof useDialog>['titleProps'] | undefined
    let modalProps: ReturnType<typeof useModal>['modalProps'] | undefined
    let modalOverlayProps: ReturnType<typeof useModalOverlay>['modalProps'] | undefined
    let popoverProps: ReturnType<typeof usePopover>['popoverProps'] | undefined
    let tooltipProps: ReturnType<typeof useTooltip>['tooltipProps'] | undefined
    let tooltipTriggerProps: ReturnType<typeof useTooltipTrigger>['triggerProps'] | undefined

    const Probe = defineComponent({
      setup() {
        const overlayState = useOverlayTriggerState()
        const tooltipState = useTooltipTriggerState()
        const overlayRef = ref<HTMLElement | null>(null)
        const triggerRef = ref<Element | null>(null)
        const popoverRef = ref<HTMLElement | null>(null)
        const overlay = useOverlayTrigger({type: 'dialog'}, overlayState)
        triggerProps = overlay.triggerProps
        overlayProps = overlay.overlayProps
        dialogProps = useDialog({role: 'dialog'}).dialogProps
        titleProps = useDialog({role: 'dialog'}).titleProps
        modalProps = useModal({ref: overlayRef}).modalProps
        modalOverlayProps = useModalOverlay({}, overlayState, overlayRef).modalProps
        popoverProps = usePopover({triggerRef, popoverRef}, overlayState).popoverProps
        tooltipProps = useTooltip({}, tooltipState).tooltipProps
        tooltipTriggerProps = useTooltipTrigger({}, tooltipState, triggerRef).triggerProps
        return () => null
      },
    })
    mount(Probe)

    expect(isRef(triggerProps)).toBe(false)
    expect(isRef(overlayProps)).toBe(false)
    expect(isRef(dialogProps)).toBe(false)
    expect(isRef(titleProps)).toBe(false)
    expect(isRef(modalProps)).toBe(false)
    expect(isRef(modalOverlayProps)).toBe(false)
    expect(isRef(popoverProps)).toBe(false)
    expect(isRef(tooltipProps)).toBe(false)
    expect(isRef(tooltipTriggerProps)).toBe(false)
    expect(typeof triggerProps?.onPress).toBe('function')
    expect(typeof dialogProps?.role).toBe('string')
    expect(tooltipProps?.role).toBe('tooltip')
  })

  it('keeps ListBox hook *Props objects unwrapped (not ComputedRef)', async () => {
    const {useListState} = await import('vue-stately')
    let listBoxProps: any
    let optionProps: any
    let labelProps: any
    let descriptionProps: any
    let sectionItemProps: any
    let sectionHeadingProps: any
    let sectionGroupProps: any

    const Probe = defineComponent({
      setup() {
        const state = useListState({
          selectionMode: 'single',
          items: [{id: 'a', name: 'A'}],
        } as any)
        const refEl = ref<HTMLElement | null>(null)
        listBoxProps = useListBox({'aria-label': 'x'}, state as any, refEl).listBoxProps
        const opt = useOption({key: 'a'} as any, state as any, refEl)
        optionProps = opt.optionProps
        labelProps = opt.labelProps
        descriptionProps = opt.descriptionProps
        const sec = useListBoxSection({heading: 'H'})
        sectionItemProps = sec.itemProps
        sectionHeadingProps = sec.headingProps
        sectionGroupProps = sec.groupProps
        return () => null
      },
    })
    mount(Probe)

    expect(isRef(listBoxProps)).toBe(false)
    expect(isRef(optionProps)).toBe(false)
    expect(isRef(labelProps)).toBe(false)
    expect(isRef(descriptionProps)).toBe(false)
    expect(isRef(sectionItemProps)).toBe(false)
    expect(isRef(sectionHeadingProps)).toBe(false)
    expect(isRef(sectionGroupProps)).toBe(false)
    expect(listBoxProps.role).toBe('listbox')
    expect(optionProps.role).toBe('option')
  })

  it('exposes the Checkbox / Radio / Switch hook slice and its state hooks', () => {
    expect(typeof useCheckbox).toBe('function')
    expect(typeof useCheckboxGroup).toBe('function')
    expect(typeof useCheckboxGroupItem).toBe('function')
    expect(typeof useRadio).toBe('function')
    expect(typeof useRadioGroup).toBe('function')
    expect(typeof useSwitch).toBe('function')
    expect(typeof useToggleState).toBe('function')
    expect(typeof useCheckboxGroupState).toBe('function')
    expect(typeof useRadioGroupState).toBe('function')
    expect(typeof vueStatelyRoot.useToggleState).toBe('function')
    expect(typeof vueStatelyRoot.useCheckboxGroupState).toBe('function')
    expect(typeof vueStatelyRoot.useRadioGroupState).toBe('function')
  })

  it('exposes the Checkbox / Radio / Switch components and contexts', () => {
    const names = [
      'Checkbox',
      'CheckboxGroup',
      'CheckboxField',
      'CheckboxButton',
      'CheckboxContext',
      'CheckboxFieldContext',
      'CheckboxGroupContext',
      'CheckboxGroupStateContext',
      'RadioGroup',
      'Radio',
      'RadioField',
      'RadioButton',
      'RadioGroupContext',
      'RadioContext',
      'RadioFieldContext',
      'RadioGroupStateContext',
      'Switch',
      'SwitchField',
      'SwitchButton',
      'SwitchContext',
      'SwitchFieldContext',
    ]
    for (const name of names) {
      expect((vueAriaComponentsRoot as Record<string, unknown>)[name], name).toBeDefined()
    }
  })

  it('keeps internal and deferred names off the public surface', () => {
    // Must-not-export list from the checkbox/radio/switch slice brief, plus
    // the previously established deferred names.
    const vueAriaAbsent = [
      'useToggle',
      'useToggleGroupState',
      'useFocusable',
      'Focusable',
      'FocusableProvider',
      'filterDOMProps',
      'useFormValidation',
      'useFormValidationState',
      'FormValidationContext',
      'Form',
      'FormContext',
      'FieldError',
      'FieldErrorContext',
      'useEvent',
      'SelectionIndicator',
      'SharedElementTransition',
      'getFocusableTreeWalker',
      'createFocusManager',
      'isFocusable',
      'isElementVisible',
      'isTabbable',
      'ShadowTreeWalker',
      'createShadowTreeWalker',
      'focusableNext',
      'focusablePrevious',
      'focusableFirst',
      'focusableLast',
      'ToggleButton',
      'ToggleButtonGroup',
      'Tabs',
      'TabList',
      'TabPanel',
      'TabPanels',
      'TabsKeyboardDelegate',
      'tabsIds',
      'generateId',
      'useHasTabbableChild',
      'useSelectableList',
      'useSelectableCollection',
      'useSelectableItem',
      'useGridSelectionAnnouncement',
      'useHighlightSelectionDescription',
      'useDescription',
      'RouterProvider',
      'openSyntheticLink',
      'Link',
      'Breadcrumbs',
      'Breadcrumb',
      'useMove',
      'hookData',
      'DEFAULT_SLOT',
      'Provider',
      'useContextProps',
      'useSlottedContext',
      'isFocusVisible',
      'useFocusVisibleListener',
      'addWindowFocusTracking',
      'getInteractionModality',
      'useInteractionModality',
      'getPointerType',
      'changeHandlers',
      'hasSetupGlobalListeners',
      'useEvent',
      'DIRECTORY_DRAG_TYPE',
      'isTextDropItem',
      'isFileDropItem',
      'isDirectoryDropItem',
      'useDrag',
      'useDrop',
      'DropZone',
      'SSRProvider',
    ]
    for (const name of vueAriaAbsent) {
      expect(vueAriaRoot as Record<string, unknown>, name).not.toHaveProperty(name)
    }

    // Tabs hooks are public on vue-aria; components stay on vue-aria-components.
    expect(vueAriaRoot).toHaveProperty('useTabList')
    expect(vueAriaRoot).toHaveProperty('useTab')
    expect(vueAriaRoot).toHaveProperty('useTabPanel')
    expect(vueAriaRoot).toHaveProperty('useGridList')
    expect(vueAriaRoot).toHaveProperty('useGridListItem')
    expect(vueAriaRoot).toHaveProperty('useGridListSection')
    expect(vueAriaRoot).toHaveProperty('useGridListSelectionCheckbox')
    expect(vueAriaRoot).toHaveProperty('useTagGroup')
    expect(vueAriaRoot).toHaveProperty('useTag')
    expect(vueAriaRoot).toHaveProperty('useLink')
    expect(vueAriaRoot).toHaveProperty('useBreadcrumbs')
    expect(vueAriaRoot).toHaveProperty('useBreadcrumbItem')
    expect(vueAriaRoot).toHaveProperty('useCollator')
    expect(vueAriaRoot).toHaveProperty('useListFormatter')
    expect(vueAriaRoot).toHaveProperty('useLandmark')
    expect(vueAriaRoot).toHaveProperty('useClipboard')
    expect(useClipboardSubpath).toBe(vueAriaRoot.useClipboard)
    expect(vueAriaRoot).toHaveProperty('useFocusVisible')
    expect(vueAriaRoot).toHaveProperty('setInteractionModality')
    expect(vueAriaRoot).toHaveProperty('useFocusRing')
    expect(vueAriaRoot).toHaveProperty('FocusRing')
    expect(useFocusVisibleSubpath).toBe(vueAriaRoot.useFocusVisible)
    expect(setInteractionModalitySubpath).toBe(vueAriaRoot.setInteractionModality)
    expect(useFocusRingSubpath).toBe(vueAriaRoot.useFocusRing)
    expect(FocusRingSubpath).toBe(vueAriaRoot.FocusRing)
    expect(vueAriaRoot).not.toHaveProperty('CollatorOptions')
    expect(vueAriaRoot).not.toHaveProperty('ListFormatterOptions')
    expect(vueAriaRoot).not.toHaveProperty('UNSTABLE_createLandmarkController')
    expect(vueAriaRoot).not.toHaveProperty('Landmark')
    expect(vueAriaRoot).not.toHaveProperty('LandmarkManager')
    expect(vueAriaRoot).not.toHaveProperty('hookData')
    expect(vueAriaRoot).not.toHaveProperty('useFocusable')
    expect(vueAriaRoot).not.toHaveProperty('RouterProvider')
    expect(vueAriaRoot).not.toHaveProperty('DIRECTORY_DRAG_TYPE')
    expect(vueAriaRoot).not.toHaveProperty('isTextDropItem')
    expect(vueAriaRoot).not.toHaveProperty('isFileDropItem')
    expect(vueAriaRoot).not.toHaveProperty('isDirectoryDropItem')
    expect(vueAriaRoot).not.toHaveProperty('useDrag')
    expect(vueAriaRoot).not.toHaveProperty('useDrop')
    expect(vueStatelyRoot).toHaveProperty('useTabListState')
    expect(vueStatelyRoot).toHaveProperty('useSingleSelectListState')
    expect(vueStatelyRoot).not.toHaveProperty('useCollator')
    expect(vueStatelyRoot).not.toHaveProperty('useListFormatter')
    expect(vueStatelyRoot).not.toHaveProperty('useLandmark')
    expect(vueStatelyRoot).not.toHaveProperty('useClipboard')
    expect(vueStatelyRoot).not.toHaveProperty('useFocusRing')
    expect(vueStatelyRoot).not.toHaveProperty('FocusRing')
    expect(vueStatelyRoot).not.toHaveProperty('setInteractionModality')
    expect(vueStatelyRoot).not.toHaveProperty('useFocusVisible')
    expect(vueStatelyRoot).not.toHaveProperty('UNSTABLE_useFilteredListState')
    expect(vueAriaComponentsRoot).not.toHaveProperty('useCollator')
    expect(vueAriaComponentsRoot).not.toHaveProperty('useListFormatter')
    expect(vueAriaComponentsRoot).not.toHaveProperty('useLandmark')
    expect(vueAriaComponentsRoot).not.toHaveProperty('useClipboard')
    expect(vueAriaComponentsRoot).not.toHaveProperty('useFocusRing')
    expect(vueAriaComponentsRoot).not.toHaveProperty('FocusRing')
    expect(vueAriaComponentsRoot).not.toHaveProperty('setInteractionModality')
    expect(vueAriaComponentsRoot).not.toHaveProperty('useFocusVisible')
    expect(vueAriaComponentsRoot).not.toHaveProperty('UNSTABLE_createLandmarkController')

    const vueStatelyAbsent = ['useToggle', 'useFormValidationState', 'useEvent']
    for (const name of vueStatelyAbsent) {
      expect(vueStatelyRoot as Record<string, unknown>, name).not.toHaveProperty(name)
    }

    const componentsAbsent = [
      'useToggle',
      'useFocusable',
      'Focusable',
      'FocusableProvider',
      'filterDOMProps',
      'useFormValidation',
      'useFormValidationState',
      'FormValidationContext',
      'useEvent',
      'SelectionIndicator',
      'SharedElementTransition',
      'getFocusableTreeWalker',
      'createFocusManager',
      'isFocusable',
      'isElementVisible',
      'ShadowTreeWalker',
      'createShadowTreeWalker',
      'focusableNext',
      'useToggleButton',
      'useToggleButtonGroup',
      'useToggleButtonGroupItem',
      'useToggleGroupState',
      'useTabList',
      'useTab',
      'useTabPanel',
      'TabsKeyboardDelegate',
      'SelectionIndicator',
      'SharedElementTransition',
      'useMove',
      'useToolbar',
      'useLink',
      'useBreadcrumbs',
      'useBreadcrumbItem',
      'RouterProvider',
      'openSyntheticLink',
      'Provider',
      'useContextProps',
      'useSlottedContext',
      'composeRenderProps',
      'useRenderProps',
    ]
    for (const name of componentsAbsent) {
      expect(vueAriaComponentsRoot as Record<string, unknown>, name).not.toHaveProperty(name)
    }

    expect(vueAriaComponentsRoot).toHaveProperty('Tabs')
    expect(vueAriaComponentsRoot).toHaveProperty('TabList')
    expect(vueAriaComponentsRoot).toHaveProperty('Tab')
    expect(vueAriaComponentsRoot).toHaveProperty('TabPanel')
    expect(vueAriaComponentsRoot).toHaveProperty('TabPanels')
    expect(vueAriaComponentsRoot).toHaveProperty('TabsContext')
    expect(vueAriaComponentsRoot).toHaveProperty('TabListStateContext')
    expect(vueAriaComponentsRoot).toHaveProperty('GridList')
    expect(vueAriaComponentsRoot).toHaveProperty('GridListItem')
    expect(vueAriaComponentsRoot).toHaveProperty('GridListSection')
    expect(vueAriaComponentsRoot).toHaveProperty('GridListHeader')
    expect(vueAriaComponentsRoot).toHaveProperty('Form')
    expect(vueAriaComponentsRoot).toHaveProperty('FormContext')
    expect(vueAriaComponentsRoot).toHaveProperty('FieldError')
    expect(vueAriaComponentsRoot).toHaveProperty('FieldErrorContext')
    expect(vueAriaComponentsRoot).toHaveProperty('GridListLoadMoreItem')
    expect(vueAriaComponentsRoot).toHaveProperty('GridListContext')
    expect(vueAriaComponentsRoot).toHaveProperty('GridListHeaderContext')
    expect(vueAriaComponentsRoot).toHaveProperty('TagGroup')
    expect(vueAriaComponentsRoot).toHaveProperty('TagList')
    expect(vueAriaComponentsRoot).toHaveProperty('Tag')
    expect(vueAriaComponentsRoot).toHaveProperty('TagGroupContext')
    expect(vueAriaComponentsRoot).toHaveProperty('TagListContext')
    expect(vueAriaComponentsRoot).toHaveProperty('Link')
    expect(vueAriaComponentsRoot).toHaveProperty('LinkContext')
    expect(vueAriaComponentsRoot).toHaveProperty('Breadcrumbs')
    expect(vueAriaComponentsRoot).toHaveProperty('BreadcrumbsContext')
    expect(vueAriaComponentsRoot).toHaveProperty('Breadcrumb')
    expect(vueAriaComponentsRoot).not.toHaveProperty('TagSection')
    expect(vueAriaComponentsRoot).not.toHaveProperty('RouterProvider')
  })
})

