# vue-aria

Vue 3 port of [React Aria](https://react-spectrum.adobe.com/react-aria/) as three monopackages, matching the current official layout (not the older `@react-aria/*` split packages).

| Package | Official counterpart | Role |
| --- | --- | --- |
| `vue-aria` | `react-aria@3.53.1` | Interaction and component hooks |
| `vue-stately` | `react-stately@3.51.0` | State hooks |
| `vue-aria-components` | `react-aria-components@1.22.1` | Styled-agnostic Vue components |

```ts
import {usePress, useButton} from 'vue-aria'
import {usePress as usePressSubpath} from 'vue-aria/usePress'
import {Button} from 'vue-aria-components'
import {Button as ButtonSubpath} from 'vue-aria-components/Button'
```

## Status

The first batch covers the monorepo scaffold, `usePress` / `useHover` / `useFocusVisible`, Button hooks, the `vue-aria-components` `Button`, and a Hero UI Vue behavior-layer contract.

The overlays batch adds:

- `vue-stately`: `useOverlayTriggerState`, `useTooltipTriggerState` (official delays 1500 / 500)
- `vue-aria`: `useOverlayTrigger`, `useDialog`, `useModal`, `useModalOverlay`, `usePopover`, `useTooltip` / `useTooltipTrigger`, `usePreventScroll`, `useFocusScope`, `useInteractOutside`
- `vue-aria-components`: `Dialog`, `DialogTrigger`, `Modal`, `ModalOverlay`, `Popover`, `OverlayArrow`, `Tooltip`, `TooltipTrigger`, and a minimal `Heading` (`slot="title"`)

This collections batch adds the collection foundation and a usable `ListBox`:

- `vue-stately`: `useMultipleSelectionState`, `useListState`, `Selection`, `SelectionManager`, `ListCollection`, `equalSets`
- `vue-aria`: `useListBox`, `useOption`, `useListBoxSection`, `ListKeyboardDelegate`
- `vue-aria-components`: `ListBox`, `ListBoxItem`, `ListBoxSection`, `Collection`, `Header`, `Text`

This Menu batch adds a usable Menu slice, including SubmenuTrigger:

- `vue-stately`: `useMenuTriggerState` (root menu trigger state and submenu stack), `useSubmenuTriggerState`
- `vue-aria`: `useMenu`, `useMenuItem`, `useMenuSection`, `useMenuTrigger`, `useSubmenuTrigger`, `useSeparator`, `useKeyboard`
- `vue-aria-components`: `Menu`, `MenuItem`, `MenuSection`, `MenuTrigger`, `SubmenuTrigger`, `Separator`, `Keyboard` (and Collection support in menus)

SubmenuTrigger hoists its trigger MenuItem into the parent list collection and renders its Popover as the submenu. `useSafelyMouseToSubmenu` is internal (not exported). RTL arrow behavior follows element/document direction (`dir`), not a full I18nProvider.

This Select batch adds:

- `vue-stately`: `useSelectState`
- `vue-aria`: `useSelect`, `useHiddenSelect`, `HiddenSelect`, `useField`
- `vue-aria-components`: `Select`, `SelectValue`, `SelectContext`, `SelectValueContext`, `SelectStateContext`, `Label`, `LabelContext`

This ComboBox batch adds:

- `vue-stately`: `useComboBoxState`
- `vue-aria`: `useComboBox`, `useFilter`, `useTextField`
- `vue-aria-components`: `ComboBox`, `ComboBoxValue`, `ComboBoxContext`, `ComboBoxStateContext`, `ComboBoxValueContext`, `Input`, `InputContext` (and `useFilter` re-exported from the root / ComboBox entry)

Generated collection keys for id-less items/sections are path-based: `$$va-item-<path>` and `$$va-section-<path>` (with path segments reflecting nesting and indices).

This dates slice adds the first usable `Calendar` vertical:

- `vue-stately`: `useCalendarState`
- `vue-aria`: `I18nProvider`, `useLocale`, `isRTL`, `useDateFormatter`, `useLocalizedStringFormatter`, `useLocalizedStringDictionary`, `useCalendar`, `useCalendarGrid`, `useCalendarCell`, `VisuallyHidden`, `useVisuallyHidden`
- `vue-aria-components`: `Calendar`, `CalendarGrid`, `CalendarGridHeader`, `CalendarGridBody`, `CalendarHeaderCell`, `CalendarCell`, `CalendarContext`, `CalendarStateContext`, plus re-exports of `I18nProvider` / `useLocale` / `isRTL`

This DateField slice adds the first usable `DateField` / `TimeField` vertical (segments, placeholders, `IncompleteDate`):

- `vue-stately`: `useDateFieldState`, `useTimeFieldState`
- `vue-aria`: `useDateField`, `useDateSegment`, `useTimeField`, `useFocusWithin`
- `vue-aria-components`: `DateField`, `TimeField`, `DateInput`, `DateSegment`, `DateFieldContext`, `TimeFieldContext`, `DateFieldStateContext`, `TimeFieldStateContext`, plus a minimal exported `Group` / `GroupContext`; each `DateField` / `TimeField` entry also re-exports `Label` and `Text`; `TimeField` uses a hidden input for the `timeValue` string and renders no `HiddenDateInput`

This DatePicker slice adds the single-value `DatePicker` (date and date+time), composed from a `DateField`-style inner field, a calendar popover, and a trigger button:

- `vue-stately`: `useDatePickerState`
- `vue-aria`: `useDatePicker`
- `vue-aria-components`: `DatePicker`, `DatePickerContext`, `DatePickerStateContext`; reuses `DateField` / `DateInput` / `DateSegment` / `Group` / `Button` / `Popover` / `Dialog` / `Calendar` / `Label` / `Text`

Scope: single-value DatePicker only (date and date+time). Selecting a date from the calendar and typing in the segments stay in sync, the popover commits a pending date (plus a placeholder time) on close when a time has not been chosen, and `shouldCloseOnSelect` accepts a boolean, getter, ref, or callback and is re-read on every selection. Form, `FieldError`, and their context stubs remain deferred and are not exported.

This RangeCalendar slice adds:

- `vue-stately`: `useRangeCalendarState`
- `vue-aria`: `useRangeCalendar`
- `vue-aria-components`: `RangeCalendar`, `RangeCalendarContext`, `RangeCalendarStateContext`; reuses `CalendarGrid` / `CalendarGridBody` / `CalendarCell` from the Calendar slice; Grid/Cell also fall back to `RangeCalendarStateContext` when no single `CalendarStateContext` is present

Scope: RangeCalendar only. Range selection works by two clicks or by mouse drag (touch drags are delayed 200 ms); keyboard selection (Enter/Space) uses `focusNearestAvailableDate`; dragging the start or end of the highlighted range adjusts the existing range; `commitBehavior` defaults to `'select'` when a pointer is released outside the calendar or focus leaves it, and is not triggered by the previous/next month buttons; `isDateUnavailable(date, anchorDate)` receives the live anchor date on every call; `allowsNonContiguousRanges` tightens the available range to the nearest unavailable date on each side when `false`; emitted dates keep the input calendar system (otherwise Gregorian) and preserve time. Form, `FieldError`, and their context stubs remain deferred and are not exported.

This DateRangePicker slice adds the two-value `DateRangePicker` (date and date+time), composed from two `DateField`-style inner fields, a range calendar popover, and a trigger button:

- `vue-stately`: `useDateRangePickerState`
- `vue-aria`: `useDateRangePicker`
- `vue-aria-components`: `DateRangePicker`, `DateRangePickerContext`, `DateRangePickerStateContext`; reuses `DateField` / `DateInput` / `DateSegment` / `Group` / `Button` / `Popover` / `Dialog` / `RangeCalendar` / `Label` / `Text`

Scope: DateRangePicker only (date and date+time). Two standalone `DateInput slot="start"` / `slot="end"` resolve the start/end field contexts provided by the picker (the flat DateField context is kept for the single-value `DatePicker`); hidden inputs carry `startName` / `endName` and the popover is anchored to the group while focus restores to the trigger button on close; `shouldCloseOnSelect` accepts a boolean, getter, ref, or callback and is re-read on every selection; closing the popover with a complete range and `hasTime` commits a placeholder time; `isDateUnavailable(date, anchorDate)` receives the live anchor date on every call and `allowsNonContiguousRanges` flows to the calendar; reversed ranges surface `rangeReversed` and start/end validation errors are merged. Form, `FieldError`, and a public `useEvent` remain deferred and are not exported. Calendar heading / month / year pickers are covered in the Calendar heading slice below.

This NumberField slice adds:

- `vue-stately`: `useNumberFieldState`
- `vue-aria`: `useNumberField`, `useNumberFormatter`, `useFocus`
- `vue-aria-components`: `NumberField`, `NumberFieldContext`, `NumberFieldStateContext`; reuses `Group` / `Input` / `Label` / `Button` / `Text`

Scope: NumberField only. Controlled/uncontrolled values, typing, blur commit/format, `commitBehavior` (`snap` default vs `validate`), increment/decrement buttons with press-and-hold, keyboard and wheel stepping, min/max/step, format options and locale, validation, and an optional hidden input for form submission. Form, `FieldError`, and their context stubs remain deferred and are not exported.

This TextField slice adds:

- `vue-stately`: `useSearchFieldState`
- `vue-aria`: completed `useTextField` (controlled/uncontrolled values, full native/ARIA form-validation machinery via the internal `useFormValidationState` / `useFormValidation` / `useFormReset`, live `inputElementType` for `Input` / `TextArea`) and new `useSearchField` (`Escape` clears a non-empty value and emits lowercase `clear`; `Enter` submits only when `onSubmit` is provided, otherwise the native form submit proceeds)
- `vue-aria-components`: `TextField` / `TextFieldContext`, `TextArea` / `TextAreaContext`, `SearchField` / `SearchFieldContext`; reuses `Group` / `Input` / `TextArea` / `Label` / `Button` (clear button via `ButtonContext`, `aria-label` "Clear search") / `Text`

Scope: TextField / TextArea / SearchField only. `TextField` supports both `Input` and `TextArea` (detected via the input ref; a textarea never receives `type` / `pattern`); controlled and uncontrolled values; typing with a lowercase Vue `change` event; label / description / errorMessage; `form` / `name` / `id` (`id` only on the input); outer `data-disabled` / `data-invalid` / `data-readonly` / `data-required` / `data-empty` (SearchField) as the string `"true"` or omitted; custom `data-*` only on the outer element; hover / focus data-* still work on the input / textarea. `*Props` and contexts are plain objects with live getters. `isRequired` with the default `'native'` validationBehavior renders `required` (not `aria-required`) at the component level; the hook default is `'aria'`. Official has no `TextFieldStateContext` / `SearchFieldStateContext` — none are provided. Form, `FieldError`, and their context stubs remain deferred and are not exported; `FieldErrorContext` is not backfilled into existing field components, and RAC cases that rely on `FieldError` are covered with native validity + `Text slot="errorMessage"` / `isInvalid` instead.

This Checkbox / Radio / Switch slice adds the toggle-family components and hooks:

- `vue-stately`: `useToggleState`, `useCheckboxGroupState`, `useRadioGroupState`
- `vue-aria`: internal `useToggle` (not exported), `useCheckbox`, `useCheckboxGroup`, `useCheckboxGroupItem`, `useRadio`, `useRadioGroup`, `useSwitch`
- `vue-aria-components`: `CheckboxGroup` / `CheckboxGroupStateContext` / `CheckboxGroupContext` / `CheckboxFieldContext`, `CheckboxField`, deprecated `Checkbox` / `CheckboxContext`, `CheckboxButton`; `RadioGroup` / `RadioGroupStateContext` / `RadioGroupContext` / `RadioFieldContext`, `RadioField`, deprecated `Radio` / `RadioContext`, `RadioButton`; `SwitchField` / `SwitchFieldContext`, deprecated `Switch` / `SwitchContext`, `SwitchButton`; each entry re-exports `Label` and `Text`

Scope: Checkbox / CheckboxGroup / Radio / RadioGroup / Switch only. Because Vue setup cannot conditionally call `useCheckbox` vs `useCheckboxGroupItem`, the field/wrapper components split into inner components that each call exactly one hook set; group items register per-item validity through the group state and roving tabIndex with arrow-key navigation (RTL-aware) follows the official radio group. `*Props` and contexts are plain objects with live getters; `data-*` booleans render the string `"true"` or are omitted; change events are lowercase Vue `change`; `isRequired` with the component-default `'native'` validationBehavior renders `required` (not `aria-required`) while the hook default stays `'aria'`. Form, `FieldError`, and their context stubs remain deferred and are not exported; `FieldErrorContext` is not backfilled into existing field components, and RAC cases that rely on `FieldError` are covered with native validity + `Text slot="errorMessage"` / `isInvalid` instead.

This Disclosure slice adds `Disclosure` / `DisclosureGroup` / `DisclosurePanel`:

- `vue-stately`: `useDisclosureState`, `useDisclosureGroupState` (live `allowsMultipleExpanded` / `isDisabled` / `expandedKeys`, plus `toggleKey` / `setExpandedKeys`)
- `vue-aria`: `useDisclosure` (`buttonProps` / `panelProps` are plain objects with live getters; `buttonProps` are behavior options for `Button` / `useButton`, not DOM `onPress` bindings)
- `vue-aria-components`: `Disclosure`, `DisclosurePanel`, `DisclosureGroup`, `DisclosureContext`, `DisclosureStateContext`, `DisclosureGroupStateContext`

Scope: Disclosure only. Standalone and grouped disclosures support controlled and uncontrolled expansion, single-expand accordions that may collapse fully, `allowsMultipleExpanded`, numeric keys, and nested isolation. Disabled blocks user input only. The trigger toggles on pointer `press` and keyboard `pressstart` (release does not toggle twice; arrow keys do not navigate). Panels use `hidden="until-found"` (not `display: none`), including `beforematch`, the SSR boolean `hidden`, and the no-WAAPI / measure-then-auto / hidden-after-collapse lifecycle. `data-focus-visible-within` follows descendant focus via local `focusin` / `focusout`. The component event is lowercase `expandedchange`; the hook option remains `onExpandedChange`. There is no `DisclosurePanel` subpath, no `useDisclosureGroup`, and no `DisclosureGroupContext`. Form and `FieldError` remain deferred.

This Slider slice adds single-value and multi-thumb sliders:

- `vue-stately`: `useSliderState`
- `vue-aria`: `useSlider`, `useSliderThumb` (both from the root and from `vue-aria/useSlider`; there is no `useSliderThumb` subpath)
- `vue-aria-components`: `Slider`, `SliderOutput`, `SliderTrack`, `SliderThumb`, `SliderFill`, plus `SliderContext`, `SliderOutputContext`, `SliderTrackContext`, `SliderFillContext`, and `SliderStateContext`. The `Slider` entry also re-exports `Label`. There is no `SliderThumb` or `SliderFill` subpath and no `SliderThumbContext`.

Scope: Slider only. Defaults are min 0, max 100, step 1, and horizontal. An omitted value is an array callback; a numeric `value` or `defaultValue` stays scalar. Thumbs do not cross, track clicks move the nearest thumb (an equal distance selects the end thumb), and drags commit `change` then lowercase `changeend` (`onChange` / `onChangeend` on the component, `onChange` / `onChangeEnd` on the hooks). A visually hidden native `input[type=range]` keeps focus, name, form submission, reset, and the accessible value. Horizontal RTL and vertical axes, Arrow / Shift+Arrow / Home / End / PageUp / PageDown (including key repeat), per-thumb disabled, localized range output, and fill offsets are included. `className` accepts a string or a state function. A string `style` is kept together with the default thumb, track, and fill position. Context values are the default and local values override them, including an explicit `false`. `data-*` booleans render `"true"` or are omitted; `data-orientation` is the orientation string. Form, `FieldError`, and a public `useMove` remain deferred and are not exported. ColorSlider is covered in the Color family core slice below.

This ProgressBar and Meter slice adds read-only progress and meter:

- `vue-aria`: `useProgressBar` (root and `vue-aria/useProgressBar`) and `useMeter` (root and `vue-aria/useMeter`). `useMeter` reuses `useProgressBar` and overrides the role to `meter` while keeping the progress prop getters live.
- `vue-aria-components`: `ProgressBar`, `ProgressBarContext`, `Meter`, and `MeterContext` from the package root. `vue-aria-components/ProgressBar` also exports `Meter` and does not export `MeterContext`. `vue-aria-components/Meter` exports `Meter` and `Label` and does not export `MeterContext`.

Scope: ProgressBar and Meter only. Defaults are value 0, min 0, and max 100. Values are clamped. A zero-width range formats as 0%. Percent formatting uses the normalized 0–1 ratio; other formats use the actual value. A falsy `valueLabel` falls back to that formatted value. Determinate progress exposes a 0–100 `percentage` plus `aria-valuenow` and `aria-valuetext`. Indeterminate progress omits those two attributes, keeps min and max, and passes `percentage` and `valueText` as `undefined`. Meter stays determinate and its render props are only `percentage` and `valueText`. The label is a `span` with no `for`. There is no track, fill, `aria-live`, input, tabindex, keyboard handling, form participation, or added window listener. Context values are the defaults and local props override them, including an explicit `isIndeterminate` of `false`. A string context `style` is kept when the local style is a function. `className` may be a string or a render-state function. An explicit empty `className` (string or function result) is preserved instead of restoring the default class, matching `computedClassName ?? defaultClassName` in the official sources.

This slice is not complete RAC parity. Pin omissions that remain undocumented elsewhere: the official `dom.div` DOM render customization (including the `render` prop that replaces the rendered element) is not ported, the `data-rac` attribute emitted by official components for CSS targeting is not rendered, and the official development-mode warning for a missing accessible name (`If you do not provide a visible label, you must specify an aria-label or aria-labelledby attribute...`) is not implemented.

This Toolbar slice adds arrow-key focus navigation for a toolbar:

- `vue-aria`: `useToolbar` (root and `vue-aria/useToolbar`), with `AriaToolbarProps` and `ToolbarAria`. `toolbarProps` is a plain object with live getters.
- `vue-aria-components`: `Toolbar` and `ToolbarContext` from the package root and from `vue-aria-components/Toolbar`, with `ToolbarProps` and `ToolbarRenderProps`. The Toolbar subpath does not export `Label` or `DEFAULT_SLOT`. The package root also exports `DEFAULT_SLOT` for the default entry of a `slots` object. The built root and `Toolbar` bundles share that token through `Symbol.for('vue-aria-components.DEFAULT_SLOT')`, because `splitting: false` would otherwise inline a distinct `Symbol('default')` in each entry. `Provider`, `useContextProps`, and `useSlottedContext` are not exported.

Scope: Toolbar focus navigation and composition only. The default orientation is horizontal. Horizontal arrow keys move between focusable descendants; vertical orientation uses Up and Down. RTL reverses horizontal arrows only. Arrow navigation does not wrap and does not implement Home, End, roving tabindex, or a tabindex on the toolbar root. Recognized arrows are captured on the toolbar, call `preventDefault` and `stopPropagation` before the focused child sees them, and leave other keys alone. Tab records the previously focused child and moves focus to the absolute last focusable descendant (the absolute first when Shift is held) without cancelling the browser default. jsdom does not perform the browser's subsequent Tab exit or Shift+Tab reentry; tests move focus outside and back in and check restoration. A real browser's Tab exit and reentry was not verified. External reentry restores the remembered child. Arrow moves inside the toolbar do not restore, and a remembered child that was removed is not focused. Focusable targets include `tabindex="-1"` and exclude disabled controls, the `hidden` attribute, CSS `display: none` / `visibility: hidden` / `collapse`, `inert` subtrees, `data-react-aria-prevent-focus`, and non-summary content inside a closed `details`. The walker is rebuilt from the current root on each key. Nested toolbars render `role="toolbar"` on the server and on the first client render, then the inner toolbar becomes `role="group"` after mount and does not install navigation capture. Ancestor `role`, orientation, locale, and root replacement update the active toolbar and drop listeners, remembered focus, and observers from the previous root. Native inputs, links, and the existing Button and Checkbox compose without changes to those components. A non-null `aria-label` suppresses `aria-labelledby`; description and details attributes remain. There is no label slot or label registration. A context without a `slots` object is flat. A `slots` object resolves `slots[slot]` or, when `slot` is omitted, `slots[DEFAULT_SLOT]` using the symbol exported from `vue-aria-components`. A missing entry throws instead of inheriting the flat props. `slot={null}` still opts out completely, including after a named slot, and restoring the slot brings that slot's context back. Context and local DOM listeners each run once. `className` and `style` accept a string, object, or function of `{orientation, defaultClassName}` / `{orientation, defaultStyle}`. An explicit empty class string or function result stays empty. `ToolbarRenderProps` is orientation only.

This Toolbar slice is not complete RAC parity. The official `dom.div` DOM render customization, including the `render` prop that replaces the rendered element, is not implemented. The `data-rac` attribute is not rendered. The official development warning for a missing accessible name is not implemented. Experimental shadow DOM traversal (`ShadowTreeWalker` and the shadowDOM flag, which official builds disable by default) is not implemented; traversal uses an ordinary DOM TreeWalker scoped to the current root.

This ToggleButton slice adds selection and interaction for toggle buttons:

- `vue-stately`: `useToggleGroupState` (root and `vue-stately/useToggleGroupState`), with `ToggleGroupProps` and `ToggleGroupState`. `toggleKey` / `setSelected` / `setSelectedKeys` follow the pinned helpers: they do not normalize empty selection, they do not consult `isDisabled`, and they do not mutate the caller's `Set`. A controlled parent that ignores `onSelectionChange` keeps that public set as the base for the next operation. The shared `useControlledState` helper stores values in `ref()`, which wraps a `Set` in a deep proxy, so this hook keeps the raw `Set` in a `shallowRef` while using the same control rules.
- `vue-aria`: `useToggleButton` (root and `vue-aria/useToggleButton`) and `useToggleButtonGroup` / `useToggleButtonGroupItem` (root and `vue-aria/useToggleButtonGroup`). Returned props are plain objects with live getters. The existing Hero `useButton` is not modified and is not used here, because it has no ref, autofocus, or keyboard callbacks; this path composes the existing `usePress` and `useFocusable` instead.
- `vue-aria-components`: `ToggleButton`, `ToggleButtonContext`, `ToggleButtonGroup`, `ToggleButtonGroupContext`, and `ToggleGroupStateContext` from the package root. `vue-aria-components/ToggleButton` exports the button, its context, and `ToggleState`. `vue-aria-components/ToggleButtonGroup` exports the group, both group contexts, `ToggleButton`, the button prop types, `ToggleGroupState`, and `Key`. It does not export `ToggleButtonContext`. The three contexts use `Symbol.for('vue-aria-components.ToggleButtonContext' | 'ToggleButtonGroupContext' | 'ToggleGroupStateContext')` so the root bundle and the subpath bundles share one identity. `DEFAULT_SLOT` stays the existing root `Symbol.for('vue-aria-components.DEFAULT_SLOT')`.

Scope: selection and press behavior only. The default mode is single. Single mode is `role="radiogroup"` with `role="radio"` and `aria-checked`, and no `aria-pressed`. Multiple mode keeps toolbar container semantics and `aria-pressed`. A button participates in the group only when a group is present and `id != null` (`0` participates; a missing id stays a standalone `aria-pressed` button). The group item id is not written as a DOM id; a standalone id is stringified onto the button. Group `isDisabled` wins over an item `isDisabled` of `false`. Arrow keys move focus only, do not change selection, do not wrap, and do not implement Home, End, or selected-only Tab. RTL reverses horizontal arrows. Vertical orientation uses Up and Down. Recognized arrows are captured. Tab still follows `useToolbar`: jsdom does not perform the browser's subsequent Tab exit or Shift+Tab reentry, and a real browser's Tab exit was not verified. Nested multiple groups render `role="toolbar"` on the server and become `role="group"` after mount when they sit inside a toolbar; nested single groups stay `radiogroup`. A native button's `type` is `button`. Pointer, Space, and Enter select once; a virtual click that follows that press in the same task does not select again. Cancelling the pointer, disabling during the press, replacing the host, or unmounting does not apply a late selection. The hook also supports a non-native `elementType`. `slot={null}` opts out of the props context only. A `slots` object resolves `DEFAULT_SLOT` or the named slot and throws when the entry is missing. `className` and `style` accept a string, object, or function. An explicit empty class stays empty. Render props for the button are the button interaction fields plus `isSelected` and `ToggleState`, without `isPending`. The component events are lowercase (`change`, `press`, `pressstart`, `pressend`, `pressup`, `presschange`, `selectionchange`).

This ToggleButton slice is not complete RAC parity. The official `dom.button` / `dom.div` render customization, including the `render` prop that replaces the rendered element, is not implemented; a toggle button is always a native `button` and a group is always a `div`. The `data-rac` attribute is not rendered. The official development warning for a missing accessible name is not implemented. Experimental shadow DOM traversal is not implemented. `SelectionIndicator`, `SelectionIndicatorContext`, `SharedElement`, `SharedElementTransition`, and the animation types are not implemented and are not given a non-animated stand-in. The official `ToggleButtonGroup` subpath exports `SelectionIndicator` and `SelectionIndicatorProps`; this slice omits both on purpose. There is no `Form`, `FieldError`, hidden form input, or reset behavior.

This Tabs selection and keyboard navigation slice adds:

- `vue-stately`: `useSingleSelectListState` (root and `vue-stately/useSingleSelectListState`) and `useTabListState` (root and `vue-stately/useTabListState`), with `SingleSelectListProps` / `SingleSelectListState` and `TabListProps` / `TabListStateOptions` / `TabListState`. `useTabListState` composes `useSingleSelectListState` with `selectionMode: 'single'` and `disallowEmptySelection: true`. Duplicate `onSelectionChange` notifications for the same key are preserved.
- `vue-aria`: `useTab`, `useTabList`, and `useTabPanel` from the package root and from `vue-aria/useTabList`, with the corresponding Aria/Aria options and return types. Official `vue-aria/useTabList` also exports `Orientation`; this reuses the existing `Orientation` type from `useSlider` instead of defining a second conflicting type. There are no `useTab` or `useTabPanel` subpaths.
- `vue-aria-components`: `Tabs`, `TabList`, `Tab`, `TabPanel`, `TabPanels`, `TabsContext`, and `TabListStateContext` from the package root, plus `TabListState` re-exported as a type. `vue-aria-components/Tabs` exports the same components, both contexts, the corresponding prop/render-prop types, `Key`, and `TabListState`. The two contexts use `Symbol.for('vue-aria-components.TabsContext' | 'TabListStateContext')` so the root bundle and the Tabs subpath share identity. `Key` remains the existing root export. `DEFAULT_SLOT` stays a root-only export.

Scope: Tabs selection and keyboard navigation only — not full animation-family parity and not full RAC parity. Defaults are `orientation="horizontal"` and `keyboardActivation="automatic"`. `Tab` and `TabPanel` must share the same `id` (user-provided, or the same key from dynamic `items`) to pair; the user-supplied `id` is the collection key, not the DOM id. DOM ids follow the official formula `${baseId}-tab-${key}` / `${baseId}-tabpanel-${key}` (whitespace stripped from string keys). Without a `Tabs` parent, `TabList` degrades to rendering children only (like official `Collection`) and does not install navigation. Automatic activation selects on focus moves; manual activation moves focus with arrows and selects on Space / Enter / press. Horizontal arrows use Left/Right; vertical uses Up/Down. `getKeyLeftOf` / `getKeyRightOf` flip by locale text direction independent of orientation (in RTL ArrowLeft always advances). Home / End and wrapping skip disabled items. By default only the selected panel mounts; `shouldForceMount` keeps unselected panels in the DOM with `inert` and `data-inert="true"` without selected-state panel props. Nested Tabs inside a `TabPanel` get independent contexts (`TabsContext` / `TabListStateContext` set to `null`). A Tab with `href` renders a native `<a>` and preserves link DOM attributes; selection defaults to press up. Component events are lowercase (`selectionchange`, plus existing press / hover / focus events). `className` follows `computedClassName ?? defaultClassName` with defaults `react-aria-Tabs` / `react-aria-TabList` / `react-aria-Tab` / `react-aria-TabPanel` / `react-aria-TabPanels`. Boolean data attributes render `"true"` or are omitted; `data-rac` is not rendered.

This Tabs slice is not complete RAC parity. Intentional omissions (not faked):

- `SelectionIndicator` / `SelectionIndicatorProps` (official `vue-aria-components/Tabs` / RAC `Tabs` subpath exports these; omitted on purpose)
- Official router integration (`RouterProvider` / client `navigate` with Link); native `<a href>` works
- Size / enter / exit animation (`--tab-panel-width` / `--tab-panel-height`, `useEnterAnimation` / `useExitAnimation`) and `isEntering` / `isExiting` on `TabPanelRenderProps`
- `SharedElementTransition` around the TabList collection
- Fake `SelectionIndicatorContext` on `Tab`
- Private helpers not exported: `TabsKeyboardDelegate`, `tabsIds`, `generateId`, `useHasTabbableChild`
- Newly publicizing `useEvent`, `useSelectableCollection`, `useSelectableItem`, `useFocusRing`, `useLink`, or `RouterProvider` (not done)
- Official `dom.*` / `render` prop DOM customization; `data-rac`; accessible-name development warning

Form, `FieldError`, a public `useEvent`, SSR I18nProvider, Sheet, Storybook, and Netlify remain deferred. SelectionIndicator, SharedElement, and SharedElementTransition remain deferred. Calendar heading / month / year pickers are covered in the Calendar heading slice below. Official i18n formatter hooks (`useCollator` / `useListFormatter`) are covered in the i18n formatter hooks slice below.

This GridList selection and keyboard-navigation slice adds:

- `vue-aria`: `useGridList`, `useGridListItem`, `useGridListSection`, and `useGridListSelectionCheckbox` from the package root and from `vue-aria/useGridList`, with the corresponding Aria options and return types. Private grid helpers stay internal. There are no separate `useGridListItem` / `useGridListSection` subpaths.
- `vue-aria-components`: `GridList`, `GridListItem`, `GridListSection`, `GridListHeader`, `GridListLoadMoreItem`, `GridListContext`, and `GridListHeaderContext` from the package root and from `vue-aria-components/GridList`. The GridList subpath also re-exports `ListStateContext` (same identity as ListBox) plus the related prop/render-prop types and `Key` / `Selection` / `SelectionMode` / `ListState`. The two GridList contexts use `Symbol.for('vue-aria-components.GridListContext' | 'GridListHeaderContext')`. `DEFAULT_SLOT` stays a root-only export. Official duplicate Collection / Button / Checkbox / Text re-exports on the GridList subpath are omitted (those keep their own subpaths).

Scope: GridList selection, keyboard navigation, sections, selection checkboxes, and LoadMore — not full RAC GridList parity and not TagGroup or any later slice. Defaults follow the pin (`layout="stack"`, `orientation="vertical"`, selection off until configured). Component events are lowercase (`selectionchange`, plus press / hover / focus / action / loadmore). `className` follows `computedClassName ?? defaultClassName` with defaults `react-aria-GridList` / `react-aria-GridListItem` / `react-aria-GridListSection` / `react-aria-GridListHeader` / `react-aria-GridListLoadMoreItem`. Boolean data attributes render `"true"` or are omitted; `data-rac` is not rendered. Selection checkboxes connect through the existing `Checkbox` API via `slot="selection"` and `CheckboxContext` / `CheckboxFieldContext` (no public Checkbox API change). `GridListLoadMoreItem` uses an `IntersectionObserver` sentinel.

This GridList slice is not complete RAC parity. Intentional omissions (not faked):

- `SelectionIndicator` / `SelectionIndicatorProps` (official `vue-aria-components/GridList` subpath exports these; omitted on purpose — no non-animated stand-in)
- `SharedElement` / `SharedElementTransition`
- Official router integration (`RouterProvider` / client `navigate` and full Link); native `<a href>` on items is available
- DnD: `dragAndDropHooks`, `DropIndicator`, `useDragAndDrop`, and DnD types on the official subpath
- Autocomplete composition (`SelectableCollectionContext` / `FieldInputContext` / `UNSTABLE_useFilteredListState`)
- Official `dom.*` / `render` prop DOM customization; `data-rac`; accessible-name development warning
- Newly publicizing `useEvent`, `useSelectableList`, `useSelectableCollection`, `useSelectableItem`, `useFocusRing`, `useLink`, `useHasTabbableChild`, or `RouterProvider` (not done)

Form, `FieldError`, public `useEvent`, remaining i18n, Sheet, Storybook, Netlify, full Link / Breadcrumbs, SelectionIndicator / SharedElement, Table, Tree, Toast, Virtualizer, TokenField, and DnD remain deferred (Color is covered in the Color family core slice below; Calendar heading / month / year pickers are covered in the Calendar heading slice below).

This TagGroup selection, keyboard-navigation, labeling, and remove/close core slice adds:

- `vue-aria`: `useTagGroup` and `useTag` from the package root and from `vue-aria/useTagGroup` (no separate `vue-aria/useTag` subpath), with types `TagGroupAria`, `AriaTagGroupProps`, `AriaTagGroupOptions`, `AriaTagProps`, and `TagAria`. Reuses `useListState` / `ListState` / `SelectionManager` and hard-depends on the existing `useGridList` / `useGridListItem`. Private `hookData` stays private. Tag i18n strings live under `packages/vue-aria/intl/tag/` with an internal `tagStrings.ts`.
- `vue-aria-components`: `TagGroup`, `TagList`, `Tag`, `TagGroupContext`, and `TagListContext` from the package root and from `vue-aria-components/TagGroup`, plus the related Props / RenderProps types and `Key` / `Selection` / `SelectionMode`. Contexts use `Symbol.for('vue-aria-components.TagGroupContext' | 'TagListContext')`. Reuses the existing `ListStateContext` identity (`Symbol.for('vue-aria-components.ListStateContext')`). Private identity wiring: `LabelContext` / `TextContext` / `ButtonContext` use `Symbol.for('vue-aria-components.…')` so TagGroup / Label / Text / Button entry bundles share one identity (public APIs unchanged).

Scope: TagGroup selection, keyboard navigation, labeling, and remove/close — not full RAC TagGroup parity. Defaults follow the pin (`selectionBehavior: 'toggle'`, horizontal keyboard delegate, `shouldFocusWrap`, `linkBehavior: 'override'`, `keyboardNavigationBehavior: 'tab'`). Component events are lowercase (`remove`, `selectionchange`, `action`, plus press / hover / focus families). `className` follows `computedClassName ?? defaultClassName` with defaults `react-aria-TagGroup` / `react-aria-TagList` / `react-aria-Tag`. Boolean data attributes render `"true"` or are omitted; `data-rac` is not rendered. No `TagSection`. No new public vue-stately hook.

This TagGroup slice is not complete RAC parity. Intentional omissions (not faked):

- `SelectionIndicator` / `SelectionIndicatorProps` (official TagGroup subpath exports these; omitted on purpose — no stand-in). This subpath also does not re-export `Collection` / `Button` / `Label` / `Text` / `DEFAULT_SLOT` (those keep their own subpaths)
- `SharedElement` / `SharedElementTransition`
- Official router integration (`RouterProvider` / client `navigate` / full Link); Tag `href` / `data-href` and native navigation are available
- Autocomplete composition (`SelectableCollectionContext` / `UNSTABLE_useFilteredListState` / `FieldInputContext`) — this TagGroup does not implement filtered list state
- Official `dom.*` / `render` prop DOM customization; `data-rac`; accessible-name development warning (same as GridList / Tabs)
- No `TagSection`; no newly public `hookData`, `useEvent`, selectable helpers, `useFocusRing`, `useLink`, `useHasTabbableChild`, announcement helpers, or `RouterProvider`

Later slices still deferred (do not start in this PR): Autocomplete, Form / FieldError, Table, Tree, Toast, DnD, Virtualizer, TokenField, Sheet, full Link / Breadcrumbs, SelectionIndicator / SharedElement. Calendar heading / month / year pickers are covered in the Calendar heading slice below.

This Color family core slice adds:

- `vue-stately`: `parseColor` / `getColorChannels` / Color types, `useColorFieldState` / `useColorChannelFieldState`, `useColorSliderState`, `useColorAreaState`, `useColorWheelState`, `useColorPickerState`
- `vue-aria`: `useColorField` / `useColorChannelField`, `useColorSlider`, `useColorArea`, `useColorWheel`, `useColorSwatch` from the package root and from their official subpaths
- `vue-aria-components`: `ColorField` / `ColorFieldContext` / `ColorFieldStateContext`, `ColorSlider` / `ColorSliderContext` / `ColorSliderStateContext`, `ColorThumb` (own subpath; also re-exported from ColorSlider / ColorArea / ColorWheel), `ColorArea` / `ColorAreaContext` / `ColorAreaStateContext`, `ColorWheel` / `ColorWheelContext` / `ColorWheelTrack` / `ColorWheelTrackContext` / `ColorWheelStateContext`, `ColorSwatch` / `ColorSwatchContext`, `ColorSwatchPicker` / `ColorSwatchPickerItem` / `ColorSwatchPickerContext`, `ColorPicker` / `ColorPickerContext` / `ColorPickerStateContext`, plus related Props / RenderProps / *State types and `parseColor` / `getColorChannels` / Color types from those Color subpaths. Contexts use `Symbol.for('vue-aria-components.…')`. Private identity wiring: `InputContext` / `GroupContext` / `SliderStateContext` / `SliderTrackContext` / `SliderOutputContext` / `InternalColorThumbContext` use `Symbol.for` so Color* / Input / Group / Slider entry bundles share one identity (public APIs unchanged). ColorSwatchPicker composes existing `ListBox` / `ListBoxItem`. ColorSlider composes existing `SliderTrack` / `SliderOutput`. ColorSwatchPicker default aria-label uses an internal intl aggregator over `packages/vue-aria-components/intl/*.json` (colorSwatchPicker key only — not Select / Table / DropZone).

Scope: Color family core — not full RAC Color parity. Channel ColorField when `channel` is set, else hex. ColorPicker syncs `value` + `onChange` / `onChangeEnd` across children via live getters. Component events are lowercase (`change` / `changeend`). `className` follows `computedClassName ?? defaultClassName` with defaults `react-aria-ColorField` / `ColorSlider` / `ColorThumb` / `ColorArea` / `ColorWheel` / `ColorWheelTrack` / `ColorSwatch` / `ColorSwatchPicker` / `ColorSwatchPickerItem` / `ColorPicker`. Boolean data attributes render `"true"` or are omitted; `data-rac` is not rendered. Hidden native range / hidden inputs for focus, name, and form submit are in scope.

This Color family slice is not complete RAC parity. Intentional omissions (not faked):

- ColorField subpath does not re-export `Input` / `Label` / `Text` / `FieldError` / `DEFAULT_SLOT` (those keep their own subpaths; FieldError remains unexported). ColorSlider subpath does not re-export `SliderOutput` / `SliderTrack` (they stay on Slider). No `FieldErrorContext` backfill — use native validity + Text `slot="errorMessage"` / `isInvalid`
- `SelectionIndicator` / `SharedElement` / `SharedElementTransition`
- Official router integration (`RouterProvider` / client `navigate` / full Link)
- Official `dom.*` / `render` prop DOM customization; `data-rac`; accessible-name development warning
- Do not newly publicize `useMove`, `useSpinButton`, `useScrollWheel`, `useFormattedTextField`, `useEvent`, `useLabels`, `focusWithoutScrolling`, `useColorAreaGradient`, `useColorPicker` hook, or `RouterProvider`

Forced deviations (Vue composition constraints; not claimed as official RAC parity):

- `ColorSwatchPickerItem` is a declarative marker child: `ColorSwatchPicker` reads its props/slots and renders them through existing `ListBox` / `ListBoxItem` (the collection walker only recognizes `ListBoxItem` by name). ListBox source is unchanged. The ListBox root may still carry its own `react-aria-ListBox` class alongside `react-aria-ColorSwatchPicker`.

This Link / Breadcrumbs core slice adds:

- `vue-aria`: `useLink` (root and `vue-aria/useLink`) with types `LinkProps` / `AriaLinkProps` / `AriaLinkOptions` / `LinkAria`; `useBreadcrumbs` and `useBreadcrumbItem` from the package root and from `vue-aria/useBreadcrumbs` (no separate `vue-aria/useBreadcrumbItem` subpath), with types `AriaBreadcrumbsProps` / `BreadcrumbsAria` / `BreadcrumbItemProps` / `AriaBreadcrumbItemProps` / `BreadcrumbItemAria`. Official breadcrumbs i18n (`packages/vue-aria/intl/breadcrumbs/*.json`, 34 locales) is copied byte-identically from the pin for the default `aria-label`. Reuses existing `usePress`, internal `useFocusable`, `useHover`, `filterDOMProps`, and `useLocalizedStringFormatter`. Native `<a href>` click navigation only (official default `RouterContext.isNative === true`).
- `vue-aria-components`: `Link` / `LinkContext` and `LinkProps` / `LinkRenderProps` from the package root and `vue-aria-components/Link`. `Breadcrumbs` / `BreadcrumbsContext` / `Breadcrumb` and corresponding Props / RenderProps from the package root and `vue-aria-components/Breadcrumbs`. The Breadcrumbs subpath also re-exports `Link` / `LinkProps` / `LinkRenderProps`; the Link subpath does not re-export Breadcrumbs. Contexts use `Symbol.for('vue-aria-components.LinkContext' | 'BreadcrumbsContext')`. Breadcrumbs composes the existing `Collection` and collects `Breadcrumb` children by component name (last item is current). Does not re-export `Collection` / `Button` / `Label` / `Text` / `DEFAULT_SLOT` from these subpaths.

Scope: Link + Breadcrumbs core (native href, collection breadcrumbs, current page, onAction) — not full RAC Link / client-router parity. Link with `href` and not disabled renders `<a>`; otherwise a `<span role="link">`. Disabled Link and the Link inside the current Breadcrumb are not navigable. Breadcrumbs apply `useBreadcrumbs` `navProps` (default or custom `aria-label`) onto the official `<ol>`; last item is `data-current` / `aria-current="page"` and provides `LinkContext` to that item's children; `onAction` fires with that item's key only when a non-current item is pressed. Component events are lowercase (`press` / `hover` / `action`, matching existing Button / Tag). `className` follows `computedClassName ?? defaultClassName` with defaults `react-aria-Link` / `react-aria-Breadcrumbs` / `react-aria-Breadcrumb`. Boolean data attributes render `"true"` or are omitted; `data-rac` is not rendered. Focus-visible / focused data attributes reuse the existing public `useFocusVisible` (no new public `useFocusRing`).

This Link / Breadcrumbs slice is not complete RAC parity. Intentional omissions (not faked):

- `RouterProvider` / client `navigate` / `useHref` and full official router integration. Existing collection-item `href` / `data-href` native navigation stays unchanged
- `SelectionIndicator` / `SharedElement` / `SharedElementTransition`
- Official `dom.*` / `render` host replacement, `data-rac`, and missing-accessible-name dev warnings (same as Slider / GridList / TagGroup / Color)
- Do not newly publicize `useFocusRing`, `useFocusable`, `useEvent`, `openSyntheticLink`, `filterDOMProps`, `useMove`, or `RouterProvider`
- Do not rewrite Button's public API, and do not rewrite Button as a link in this slice

Deferred after Link / Breadcrumbs (do not start in that PR): Autocomplete, Form / FieldError backfill, Table, Tree, Toast, DnD, Virtualizer, TokenField, Sheet, full RouterProvider, SelectionIndicator / SharedElement, FileTrigger. Calendar heading / month / year pickers are covered in the Calendar heading slice below.

This Calendar heading / month / year pickers core slice adds:

- `vue-aria`: `useCalendarHeading`, `useCalendarMonthPicker`, and `useCalendarYearPicker` from the package root and from both official entries `vue-aria/useCalendar` and `vue-aria/useRangeCalendar` (no dedicated `useCalendarHeading` / month / year picker subpaths). Types: `CalendarHeadingProps` / `CalendarHeadingFormatOptions` / `CalendarMonthPickerProps` / `CalendarMonthPickerAria` / `CalendarMonthPickerItem` / `CalendarYearPickerProps` / `CalendarYearPickerFormatOptions` / `CalendarYearPickerAria` / `CalendarYearPickerItem`. Reuses already-on-main `useDateFormatter`, `useLocale`, and existing calendar state (`visibleRange` / `visibleDuration` / `focusedDate` / `setFocusedDate` / `timeZone` / `minValue` / `maxValue`). Default month/year `aria-label` uses `Intl.DisplayNames`. No new calendar i18n JSON and no new `vue-stately` hook.
- `vue-aria-components`: `CalendarHeading` / `CalendarMonthPicker` / `CalendarYearPicker` and corresponding Props (plus official-barrel re-exported `CalendarMonthPickerAria` / `CalendarYearPickerAria`) from the package root and from `vue-aria-components/Calendar` and `vue-aria-components/RangeCalendar`. Those Calendar / RangeCalendar barrels also re-export official-also-exported `Button` / `Heading` / `Text` (components unchanged). They do not re-export `Collection` / `ListBox` / `Select` / `DEFAULT_SLOT`.

Scope: Calendar heading / month / year pickers core (formatted title, month and year jumping, usable in Calendar and RangeCalendar) — not full RAC Calendar parity, and not a DatePicker rewrite / heading animation / router integration. `CalendarHeading` composes the existing `Heading` with default class `react-aria-CalendarHeading`, supports `offset` / `format`, and works inside both Calendar and RangeCalendar. Month / year pickers officially provide only aria / items (`aria-label` / `value` / `onChange` / `items`) via scoped slots / render-props, with no built-in Select or ListBox UI; callers may compose existing Select / ListBox or a native `<select>`. Month picker lists each month of that year in the current calendar. Year picker defaults to `visibleYears=20` and clamps by `minValue` / `maxValue`. `onChange` calls `state.setFocusedDate`. Vue props use live getters; vnode prop bags are fresh plain objects. Boolean `data-*` still render `"true"` or are omitted; `data-rac` is not rendered.

This Calendar heading slice is not complete RAC Calendar or DatePicker parity. Intentional omissions (not faked):

- This slice is Calendar heading / month / year pickers core only — not full RAC Calendar parity, and not DatePicker / heading animation / router integration
- Month / year pickers officially provide only aria / items, with no built-in Select or ListBox UI; callers may compose existing Select / ListBox
- Intentionally omitted: `RouterProvider` / client `navigate` / `useHref`
- Intentionally omitted: `SelectionIndicator` / `SharedElement` / `SharedElementTransition`
- Intentionally omitted: official `dom.*` / `render` host replacement, `data-rac`, and dev-time missing accessible-name warnings (same as Slider / GridList / TagGroup / Color / Link)
- Not newly public: `useFocusRing`, `useFocusable`, `useEvent`, `openSyntheticLink`, `filterDOMProps`, `useMove`, `RouterProvider`
- Still deferred after this slice: Autocomplete, Form / FieldError backfill, Table, Tree, Toast, DnD, Virtualizer, TokenField, Sheet, full RouterProvider, SelectionIndicator / SharedElement, FileTrigger

Forced deviations / Vue adaptations (public API unchanged vs official names; existing Calendar / RangeCalendar / Grid / Cell consumers unchanged):

- `useCalendarHeading` returns a live string box (string coercion / `` `${title}` `` inside a render function) so Vue reactivity tracks `visibleRange` / `offset` / `format` without changing the official `string` return type. Month / year picker aria bags use live getters (same pattern as other vue-aria hooks).

This collection data hooks core slice adds:

- `vue-stately`: `useListData`, `useAsyncList`, and `useTreeData` from the package root and from official subpaths `vue-stately/useListData`, `vue-stately/useAsyncList`, and `vue-stately/useTreeData`. Types: `ListOptions` / `ListData`, `AsyncListOptions` / `AsyncListData` / `AsyncListLoadFunction` / `AsyncListLoadOptions` / `AsyncListStateUpdate`, `TreeOptions` / `TreeData`. Root also exports `SortDescriptor` / `SortDirection` (needed by this slice; not previously on main). `LoadingState` is used by `AsyncListData` and is not given a dedicated subpath. `createListActions` stays private (shared by `useListData` / `useAsyncList` only). The data-hook `ListState` type and `TreeNode` are not publicized (would collide with `useListState`'s `ListState`; callers may use `TreeData<T>['items'][number]`).
- `vue-aria-components`: re-exports the three hooks and types from the package root and from `vue-aria-components/useListData`, `vue-aria-components/useAsyncList`, and `vue-aria-components/useTreeData`, aliasing `ListOptions` as `ListDataOptions` and `TreeOptions` as `TreeDataOptions` (async type names are not aliased). Those subpaths do not re-export `Collection` / `ListBox` / `GridList` / `Tree` / `Table` / `DEFAULT_SLOT`.
- No new `vue-aria` hook and no new RAC visual component. Official `react-aria` root does not export these hooks — they are not added to the `vue-aria` package root or any `vue-aria/*` subpath.

Scope: collection data hooks core only — not RAC Tree / Table / Autocomplete, and not a rewrite of already-landed ListBox / GridList / TagGroup / Menu / Select / ComboBox. Callers may pass `list.items` into existing collection components or render tree nodes themselves. `useTreeData` is not `useTreeState` and does not ship a Tree component.

This collection data hooks slice is not complete RAC collection parity. Intentional omissions (not faked):

- This slice is collection data hooks core (`useListData` / `useAsyncList` / `useTreeData`), not RAC Tree / Table / Autocomplete, and not a rewrite of already-landed ListBox / GridList
- `useTreeData` is not `useTreeState` and does not ship a Tree component; callers may hand data to existing collection components or render it themselves
- Intentionally omitted: `RouterProvider` / client `navigate` / `useHref`
- Intentionally omitted: `SelectionIndicator` / `SharedElement` / `SharedElementTransition`
- Not newly public: `useFocusRing`, `useFocusable`, `useEvent`, `filterDOMProps`, `useMove`, `createListActions`, `RouterProvider`, `Form`, `FieldError`
- Still deferred after this slice: Autocomplete, Form / FieldError backfill, Table, Tree, Toast, DnD, Virtualizer, TokenField, Sheet, full RouterProvider, SelectionIndicator / SharedElement, FileTrigger, PreviewTrigger

Forced deviations / private supplements (public API of already-exported hooks unchanged; existing consumer behavior unchanged):

- `SortDescriptor` / `SortDirection` are defined in the existing `packages/vue-stately/src/collections/types.ts` shared types file (official pulls them from `@react-types/shared`) and exported from the `vue-stately` root so `useAsyncList` matches the official root surface. No change to already-exported hook public APIs or consumer behavior.
- Vue adaptation: returned `items` / `selectedKeys` / `filterText` / `isLoading` / `loadingState` / `error` / `sortDescriptor` are live getters over shallow state (same read style as other vue-stately hooks). `useAsyncList` `loadMore` gates on `loading` / `filtering` / missing cursor and lets the reducer abort duplicate in-flight `loadingMore` (matches official sync multi-`loadMore` behavior under Vue refs).

This i18n formatter hooks core slice adds:

- `vue-aria`: `useCollator` and `useListFormatter` from the package root and from official subpaths `vue-aria/useCollator` and `vue-aria/useListFormatter`. Official barrels export only these two functions — no invented `CollatorOptions` / `ListFormatterOptions` type aliases from the root or as subpaths. Option arguments may accept `MaybeRefOrGetter`, following existing `useDateFormatter` / `useNumberFormatter`.
- Not added to `vue-stately` or `vue-aria-components` (official `react-stately` and RAC roots also do not export them).
- No new RAC visual component and no rewrite of already-landed `useFilter` / field / collection components. `useFilter` keeps its private `getCollator` cache unchanged.

Scope: official i18n formatter hooks core (`useCollator` / `useListFormatter`) — the remaining public product of the already-landed i18n family (`I18nProvider` / `useLocale` / `useDateFormatter` / `useNumberFormatter` / `useFilter`). Not a RAC visual component and not a rewrite of landed field or collection components.

This i18n formatter hooks slice is not complete RAC or full react-aria i18n / interaction parity. Intentional omissions (not faked):

- This slice is official i18n formatter hooks core (`useCollator` / `useListFormatter`), not a RAC visual component, and not a rewrite of already-landed `useFilter` / field / collection components
- Vue adaptation: return a live formatter view (re-read `useLocale().locale` and options at `compare` / `format` / `resolvedOptions`) so `I18nProvider` locale switches are tracked; official return types remain `Intl.Collator` / `Intl.ListFormat`
- Intentionally omitted: `RouterProvider` / client `navigate` / `useHref`
- Intentionally omitted: `SelectionIndicator` / `SharedElement` / `SharedElementTransition`
- Not newly public: `useFocusRing`, `FocusRing`, `useFocusable`, `useEvent`, `filterDOMProps`, `useMove`, `RouterProvider`, `Form`, `FieldError`
- Still deferred after this slice: Autocomplete, Form / FieldError backfill, Table, Tree, Toast, DnD, Virtualizer, TokenField, Sheet, full RouterProvider, SelectionIndicator / SharedElement, FileTrigger, PreviewTrigger, `useFocusRing` / `FocusRing` (landed in the later focus-visible / FocusRing slice below)

This `useLandmark` core slice adds:

- `vue-aria`: `useLandmark` from the package root and from the official subpath `vue-aria/useLandmark`, with official barrel types `AriaLandmarkRole`, `AriaLandmarkProps`, `LandmarkAria`, `LandmarkController`, and `LandmarkControllerOptions`. Official barrels export only this hook and those types — there are no invented `Landmark` / `LandmarkManager` root or subpath exports. `UNSTABLE_createLandmarkController` stays source-module-internal (tests may import it from the source file the same way official tests do) and is not exported from the package root or `vue-aria/useLandmark`.
- Not added to `vue-stately` or `vue-aria-components` (official `react-stately` and RAC roots also do not export them).
- No new RAC visual component. No auto-registration of landmarks on already-landed Dialog / Modal / Popover / Menu.

Scope: official document-level landmark manager core — F6 / Shift+F6 forward/back with wrap, Alt+F6 to `main`, restore last focused element inside a landmark, skip `aria-hidden=true` ancestors, at most one `main` (`console.error` for extras), same-role missing/identical labels (`console.warn`), tear down document listeners when all landmarks unmount, and the user-visible wrap event `react-aria-landmark-navigation` (listeners may `preventDefault()` to stop wrapping).

This `useLandmark` slice is not complete RAC or full react-aria interaction parity. Intentional omissions (not faked):

- This slice is official `useLandmark` core, not a RAC visual component, and not a rewrite of already-landed field / collection / i18n formatter code
- Vue adaptations: `landmarkProps` are live getters (not `ComputedRef`, not a setup-time snapshot); the document singleton uses `Symbol.for('vue-aria.landmark-manager')` and does not occupy the official `react-aria-landmark-manager` slot; the manager-change event is namespaced (`vue-aria.landmark-manager-change`); the user-visible wrap event name remains `react-aria-landmark-navigation`; Vue subscription replaces `use-sync-external-store`; `UNSTABLE_createLandmarkController` is source-module-internal only and is not exported from the package root or official subpath. This is not a Vue provide/inject context and is not a reason to change `I18nContextKey` to `Symbol.for`
- Intentionally omitted: `RouterProvider` / client `navigate` / `useHref`, and `SelectionIndicator` / `SharedElement` / `SharedElementTransition`
- Not newly public: `useFocusRing`, `FocusRing`, `useFocusable`, `useEvent`, `filterDOMProps`, `useMove`, `useLongPress`, `useContextMenu`, `RouterProvider`, `Form`, `FieldError`
- Still deferred after this slice: Autocomplete, Form / FieldError, Table, Tree, TokenField, Toast, Sheet, RouterProvider, FileTrigger, PreviewTrigger, DropZone, NavigationTree (officially hard-depends on Tree / `useTreeState`), `useFocusRing` / `FocusRing` (landed in the later focus-visible / FocusRing slice below), `useLongPress` / `useContextMenu` (constrained by frozen `press.ts`: official `PressEvent` lacks `x` / `y`, and synthesized `pointercancel` default `pointerId` is incompatible with Vue `usePress` validation)

This `useClipboard` core slice adds:

- `vue-aria`: `useClipboard` from the package root and from the official subpath `vue-aria/useClipboard`, with official barrel types `ClipboardProps`, `ClipboardResult`, `DirectoryDropItem`, `DragItem`, `DropItem`, `FileDropItem`, and `TextDropItem`. Official barrels export only this hook and those types — `DIRECTORY_DRAG_TYPE`, `isTextDropItem` / `isFileDropItem` / `isDirectoryDropItem`, `useDrag`, `useDrop`, `DragPreview`, and `ListDropTargetDelegate` are not publicized.
- Not added to `vue-stately` or `vue-aria-components` (official `react-stately` and RAC roots also do not export them).
- No new RAC visual component and no DropZone / DragManager. No rewrite of already-landed field / collection / i18n formatter / `useLandmark` code. After a fresh comparison there is no remaining official core of equal leverage; this is the best remaining landable official public hook if serial core work continues.

Scope: official `useClipboard` core — document-level `beforecopy` / `copy` / `beforecut` / `cut` / `beforepaste` / `paste` when focused; `getItems({action})` writes via an isolated data-transfer helper; `onPaste` receives `DropItem[]`. Not a RAC visual component, not DropZone, and not a rewrite of already-landed field / collection / i18n formatter / `useLandmark` code.

This `useClipboard` slice is not complete RAC or full react-aria interaction parity, and not full DnD / DropZone. Intentional omissions (not faked):

- This slice is official `useClipboard` core, not a RAC visual component, not DropZone, and not a rewrite of already-landed field / collection / i18n formatter / `useLandmark` code
- Vue adaptations: `isDisabled` is `MaybeRefOrGetter`; listeners re-subscribe when the disabled flag changes; `getItems` / `onCopy` / `onCut` / `onPaste` are re-read at event time (official uses `useEffectEvent`; effect depends only on `isDisabled`); `clipboardProps` are live focus handlers from already-landed public `useFocus` (plain object, not `ComputedRef`, not a setup-time snapshot); only an isolated data-transfer helper is ported (`NATIVE_DRAG_TYPES` / `CUSTOM_DRAG_TYPE` / `GENERIC_TYPE` / `writeToDataTransfer` / `readFromDataTransfer` / file-directory factories), not the whole official `dnd/utils.ts`; custom MIME stays `application/vnd.react-aria.items+json` for interoperability with official React Aria; `DIRECTORY_DRAG_TYPE` and `is*DropItem` are not publicized in this slice
- Intentionally omitted: `RouterProvider` / client `navigate` / `useHref`, and `SelectionIndicator` / `SharedElement` / `SharedElementTransition`
- Not newly public (at the clipboard slice): `useFocusRing`, `FocusRing`, `useFocusable`, `useEvent`, `filterDOMProps`, `useMove`, `useLongPress`, `useContextMenu`, `RouterProvider`, `Form`, `FieldError`, `useDrag`, `useDrop`, DropZone
- Still deferred after the clipboard slice: Autocomplete, Form / FieldError, Table / Tree / Virtualizer, TokenField, Toast, Sheet, RouterProvider, FileTrigger, PreviewTrigger, DropZone, NavigationTree (officially hard-depends on Tree / `useTreeState`), `useFocusRing` / `FocusRing` (landed in the later focus-visible / FocusRing slice below), `useLongPress` / `useContextMenu` (constrained by frozen `press.ts`)

This focus-visible modality upgrade + `useFocusRing` / `FocusRing` core slice adds:

- `vue-aria`: official-grade global focus-visible modality (`focusVisible.ts` rewrite), public `setInteractionModality`, public `useFocusRing` / `FocusRing`, from the package root and from official subpaths `vue-aria/useFocusVisible`, `vue-aria/useFocusRing`, and `vue-aria/FocusRing`. Official types `FocusVisibleProps` / `FocusVisibleResult` / `Modality` are exported alongside the preserved Vue types `UseFocusVisibleOptions` / `UseFocusVisibleReturn` / `FocusPropsEl`; the `useFocusVisible` subpath also re-exports `FocusEvents` like official. `FocusVisibleResult` does not overwrite the public Vue hook return shape.
- Not added to `vue-stately` or `vue-aria-components` (even though official RAC barrels re-export `setInteractionModality`).
- This is NOT `useClipboard`, NOT a docs-only slice, and NOT DropZone / `useDrag` / `useDrop`. It only removes DropZone's `useFocusRing` prerequisite; it does not unlock DnD.

Scope: official-level focus-visible modality upgrade and public `useFocusRing` + `FocusRing` for `vue-aria` only.

This focus-visible / FocusRing slice is not complete RAC or full react-aria interaction parity, and not DnD. Intentional omissions and Vue adaptations (not faked):

- Preserved Vue `useFocusVisible` contract: `isDisabled` is `MaybeRefOrGetter`; return `{ isFocused, isFocusVisible, focusProps }` where `focusProps` is a plain object with `onFocus` / `onBlur` (not a `ComputedRef`); element-level `isFocusVisible` means the element is focused AND the global modality allows a visible ring. Additive official `isTextInput` / `autoFocus` only — do not shrink to official `{ isFocusVisible }` global-only.
- `setInteractionModality` updates modality AND notifies `changeHandlers` subscribers (and syncs pointer type), and is exported from the package root and `vue-aria/useFocusVisible`. Initial modality is `null`; `isFocusVisible()` is `currentModality !== 'pointer'` (visible by default, including initial `null`). `getInteractionModality()` returns `Modality | null`.
- Live `focusProps` from `useFocus` / `useFocusWithin`; when `within` is true, keep Vue `onFocusin` / `onFocusout` (do not rename to React-like names).
- Isolated helpers only: `isVirtualClick` and the `ignoreFocusEvent` flag. Do not port whole official `interactions/utils.ts`, `isVirtualEvent.ts` (no `isVirtualPointerEvent`), or `openLink.tsx`. Synthetic link opening reuses existing `openSyntheticLink.isOpening` (no `RouterProvider`).
- Official MIME / clipboard notes are irrelevant here (not this slice).
- Not newly public: `isFocusVisible()`, `useFocusVisibleListener`, `addWindowFocusTracking`, `getInteractionModality`, `useInteractionModality`, `getPointerType`, `changeHandlers`, `hasSetupGlobalListeners`, `useEvent`, `SSRProvider`, incomplete `useFocusable`, private `useMove` / `useOverlay`, `DIRECTORY_DRAG_TYPE`, `is*DropItem`, `useDrag`, `useDrop`, DropZone, Form / FieldError, Autocomplete, NavigationTree.
- Frozen blobs unchanged: `toHeroDataAttrs.ts`, `press.ts`, `HiddenDateInput.ts`. Do not change `useFilter.ts` or `I18nProvider.ts`. `I18nContextKey` remains `Symbol('vue-aria.I18nContext')`.
- Official `useFocusVisible` 20 `it()` titles were reproduced in jsdom with simulated Safari event sequences and iframe helpers (`toggleBrowserTabs` / `toggleBrowserTabsSafari` / `restoreFocus` / `addWindowFocusTracking`). No official title was left unreproduced in this environment. Global-boolean assertions use `isFocusVisible()` / `useFocusVisibleListener` (source-module test seam), not a change of the public Vue hook to global semantics. Window-focus target matching treats non-Node targets as window focus so jsdom Window proxies still arm `hasBlurredWindowRecently` (same official intent).
- Still deferred after this slice: Autocomplete, Form / FieldError, Table / Tree / Virtualizer, TokenField, Toast, Sheet, RouterProvider, FileTrigger, PreviewTrigger, DropZone / `useDrag` / `useDrop`, NavigationTree, `useLongPress` / `useContextMenu` (constrained by frozen `press.ts`), `useEvent`, `SSRProvider`

Versions are `0.0.1`. Packages are not published to npm yet.

This Form / FieldError first slice adds:

- `vue-stately`: restored the private `FormValidationContext` / server-error path in `useFormValidationState` (name string or string array; server errors clear on commit/reset and re-display on validationErrors object reference change). This remains internal (not public).
- `vue-aria-components`: `Form` / `FormContext` and `FieldError` / `FieldErrorContext` (root and subpath entries), wired into `TextField` only (both `Input` and `TextArea`).

Scope: Form / FieldError first slice, TextField wiring only. `Form` renders a `<form>` (default class `react-aria-Form`, user class replaces it), defaults `validationBehavior` to `'native'` (no `novalidate`), sets `novalidate` when `validationBehavior` is not `'native'`, and provides live `FormContext` (resolved `validationBehavior`) plus the private `FormValidationContext` (`validationErrors ?? {}`). `FieldError` reads `FieldErrorContext`, renders nothing when not invalid, defaults to a `<span>` (`elementType="div"` supported), renders through `Text` with `slot="errorMessage"` so the error id wires into `aria-describedby`, and without slot children renders `validationErrors.join(' ')` (or nothing when empty). `TextField` reads `FormContext` for `validationBehavior` in official order (`prop ?? formContext ?? 'native'`) and provides a live `FieldErrorContext` validation result.

Vue adaptations: contexts/props are plain objects with live getters (no setup-time snapshots), injection keys use `Symbol.for` for cross-entry identity (`vue-aria-components.FormContext`, `vue-aria-components.FieldErrorContext`, `vue-aria.FormValidationContext`), there is no React render prop (attrs / slots / class replacement follow landed components), and server errors re-display based on `validationErrors` object reference change (same as official).

Deferred / not wired in this slice: Form / FieldError = first slice landed, wiring other fields still deferred. Other fields/components (NumberField, SearchField, ColorField, DateField/DatePicker/DateRangePicker/TimeField, Checkbox/CheckboxGroup, RadioGroup, Switch, Select, ComboBox, Calendar/RangeCalendar, TagGroup, ToggleButtonGroup, etc.) are not wired to Form / FieldError yet. `FormValidationContext`, `useFormValidationState`, and `useFormValidation` remain non-public. No Autocomplete, DropZone/DnD, press changes, useLongPress/useContextMenu, Toast, Table, Tree.

Deviations from this brief (explicit):
- `packages/vue-aria/src/utils/useId.ts` (`useSlotId`) was changed. When deps change it now re-exposes the generated id synchronously before the post-flush DOM check, matching official react-aria `useSlotId` which yields the id first and then checks the DOM. Without this, a `FieldError` that appears only after the field becomes invalid (e.g. server errors displayed after submit / `checkValidity()`) rendered without the `errorMessage` id on the same update, so `aria-describedby` never referenced it.
- Existing tests `ComboBox.test.ts`, `DateField.test.ts`, `DatePicker.test.ts`, and `DateRangePicker.test.ts` asserted Form / FieldError were not exported; they were updated because this slice makes them public.
- `packages/vue-aria-components/exports/TextField.ts` comment was updated.
- The private `FormValidationContext` value is a live wrapper object with a `validationErrors` getter (official context value is the errors object itself).
- `TextField` `name` prop now also accepts string arrays (needed for server-error lookup parity).

## Form / FieldError second slice (NumberField / SearchField / ColorField backfill)

This slice wires `NumberField`, `SearchField`, and `ColorField` to the existing Form / FieldError surface (no new public exports).

- `NumberField` and `SearchField` read `FormContext` for `validationBehavior` in official order (`prop ?? formContext?.validationBehavior ?? 'native'`) and provide a live `FieldErrorContext` (getters over `isInvalid` / `validationErrors` / `validationDetails`).
- `ColorField` provides a live `FieldErrorContext` for both hex and channel modes (shared field setup), so `FieldError` renders for color fields. Per official `ColorField`, it does **not** read `FormContext` and does **not** inherit Form's `validationBehavior`; it keeps `validationBehavior = prop ?? 'native'`.
- `SearchField` now imports `inject` (it did not previously).
- Still not wired to Form / FieldError: DateField, TimeField, DatePicker, DateRangePicker, Checkbox / CheckboxGroup, RadioGroup, Switch, Select, ComboBox. (Calendar/RangeCalendar, TagGroup, ToggleButtonGroup, etc. also remain not wired, as before.)

Known limitation (pre-existing, not changed in this slice): after a native-constraint error clears, the input's `aria-describedby` may keep referencing the removed `FieldError` id (and ids of slots that never rendered). This also happens for `TextField` and comes from `useSlotId` / `useField`, which this slice leaves unchanged; the tests assert that `FieldError` itself disappears.

Deviations from this brief (explicit):
- No frozen files were modified. `packages/vue-aria/src/utils/useId.ts` and `packages/vue-aria/src/label/useField.ts` are unchanged. No changes to `useFormValidationState.ts`, `Form.ts`, `FieldError.ts`, `TextField.ts`, `Text.ts`, `Input.ts`, other field components, or any `package.json`.
- `packages/vue-aria/src/form/useFormValidation.ts` was changed: an `input` event listener refreshes the pending native validity snapshot after edits, mirroring official react-aria `useFormValidation` which runs this in a `useLayoutEffect` with no dependency array (after every render). Without this, after typing a valid value the Vue port kept the stale invalid `nextValidation` (it only watched `[realtimeValidation.isInvalid, ref, validationBehavior]`), so `commitValidation()` on change/blur re-committed the stale invalid result and `FieldError` never cleared for the native-constraint path. Review fix: the `input` listener no longer calls `applyNativeValidity`, which rewrites the input's custom validity from `realtimeValidation`. It uses a separate `refreshOnInput` that, when realtime validation is valid, clears the input's custom validity only if it is set and the displayed validation is not a numeric constraint (`rangeOverflow` / `rangeUnderflow` / `stepMismatch`), then updates the pending snapshot from the input's native validity. When the displayed validation is a NumberField min/max/step result (`commitBehavior: 'validate'`), the refresh is skipped so the range error and `checkValidity() === false` are kept while the committed value stays out of range, matching `main`. Required-field `FieldError` still clears after typing a valid value. A hook-level regression test in `packages/vue-aria/src/numberfield/__tests__/useNumberField.test.ts` covers the review reproduction (`commitBehavior: 'validate'`, `maxValue: 100`, edit `150` to `150.`).
- `ColorField`'s `FieldErrorContext` is provided inside `provideFieldContexts` (covers hex and channel) using live getters; no new Symbols were created and no validation values are snapshotted at setup.

## Form / FieldError third slice (CheckboxField / CheckboxGroup / SwitchField / RadioGroup backfill)

This slice wires `CheckboxField`, `CheckboxGroup`, `SwitchField`, and `RadioGroup` to the existing Form / FieldError surface (no new public exports).

- `CheckboxGroup` reads `FormContext` for `validationBehavior` in official order (`prop/context ?? formContext?.validationBehavior ?? 'native'`) and provides a live `FieldErrorContext` (getters over `isInvalid` / `validationErrors` / `validationDetails` from `useCheckboxGroup`).
- `CheckboxField` (standalone) reads `FormContext` for `validationBehavior` in the same order and provides a live `FieldErrorContext`. A `CheckboxField` inside a `CheckboxGroup` provides `null` for `FieldErrorContext` (group handles validation; no per-item FieldError), and its item validation behavior keeps passing through to the group item hook.
- The deprecated `Checkbox` (standalone, outside a group) reads `FormContext` for `validationBehavior` but does **not** provide `FieldErrorContext`. The deprecated `Checkbox` inside a `CheckboxGroup` does not provide `FieldErrorContext` either, so it inherits the group's `FieldErrorContext`.
- `SwitchField` reads `FormContext` for `validationBehavior` and provides a live `FieldErrorContext` (only when rendered as `SwitchField` / `as: 'field'`).
- The deprecated `Switch` does **not** inherit Form `validationBehavior` and does **not** provide `FieldErrorContext` (keeps existing behavior).
- No `FormValidationContext` / `useFormValidationState` / `useFormValidation` was made public.

Still not wired to Form / FieldError: DateField, TimeField, DatePicker, DateRangePicker, Select, ComboBox.

Deviations from this brief (explicit):
- `packages/vue-aria/src/toggle/useToggle.ts` was changed (expected by the brief): `useSlotId` for the description/error message ids now receives a deps array `[
  () => toValue(props.description as any) != null,
  () => toValue(props.errorMessage as any) != null,
  () => validationState.displayValidation.isInvalid || toValue(props.validationState) === 'invalid',
  () => toValue(props.validationState),
]`. The third item reads `validationState.displayValidation.isInvalid` (not `props.isInvalid`) so that a native `checkValidity()` / commit-driven invalid transition (where `displayValidation` becomes invalid but the `isInvalid` prop does not change) re-exposes the slot id and the `FieldError` id is referenced by `aria-describedby` on the same update. This is the same class of fix as the `useField.ts` `slotIdDeps` change from PR #35, but the invalidity source differs (`displayValidation` vs prop). No other `useToggle.ts` behavior was changed.
- Added CheckboxField / SwitchField / CheckboxGroup / RadioGroup cross-entry server-error rendering cases to `packages/vue-aria-components/src/__tests__/FormBackfill.bundle.test.ts` (cross-entry dist test across `dist` entries), so the backfill coverage shares a single build. No frozen files were modified.
- The bundle tests (`packages/vue-aria-components/src/__tests__/Toolbar.bundle.test.ts`, `Form.bundle.test.ts`, and `FormBackfill.bundle.test.ts`, including the first two which are outside this slice's allowed file list) now take a shared cross-process lock (`packages/vue-aria-components/src/__tests__/bundleBuildLock.ts`, lock dir in the OS temp dir) around their `dist` clean + `pnpm build` + consumer run. Reason: Vitest runs test files in parallel, so these tests could delete/rebuild `dist` while another was building or importing it, causing flaky TS2307 / `ERR_MODULE_NOT_FOUND` failures on CI (the race also reproduced on the untouched baseline). The lock serializes only these bundle-build tests; their assertions are unchanged.

## Form / FieldError fourth slice (DateField / TimeField backfill)

This slice wires `DateField` and `TimeField` to the existing Form / FieldError surface (no new public exports).

- `DateField` and `TimeField` read `FormContext` for `validationBehavior` in official order (`prop ?? formContext?.validationBehavior ?? 'native'`) and provide a live `FieldErrorContext` at the field root (getters over `isInvalid` / `validationErrors` / `validationDetails` from `useDateField` / `useTimeField`).
- `FieldErrorContext` is **not** provided inside `provideFieldContexts`. That helper is also used by `DateInputStandalone` (the inner field used by DatePicker/DateRangePicker), and this slice does not wire picker FieldError.
- `HiddenDateInput` is unchanged. `DateInput` / `DatePicker` / `DateRangePicker` are not wired in this slice.
- Clicking a reset button clears a required native FieldError for DateField and TimeField.
- Still not wired to Form / FieldError: DatePicker, DateRangePicker, Select, ComboBox.

Known limitations (this slice / existing behavior):
- A required native error does not disappear after filling the segments if the field is only blurred or left with Tab. Clearing needs the named form input to receive `input` and then `change` (Vue's `useFormValidation` refreshes the native validity snapshot on `input`, unlike official react-aria which refreshes after every render). This slice does not change `useFormValidation.ts`.
- After the error disappears, `aria-describedby` may still reference the removed `FieldError` id (same class of pre-existing text-field slot-id residue; `useField.ts` / `useId.ts` unchanged).

Deviations from this brief (explicit):
- No frozen files were modified. No changes to `useFormValidation.ts`, `useId.ts`, `useFormValidationState.ts`, `useField.ts`, `useToggle.ts`, `Form.ts`, `FieldError.ts`, `Text.ts`, `TextField.ts`, `NumberField.ts`, `SearchField.ts`, `ColorField.ts`, `Checkbox.ts`, `Switch.ts`, `RadioGroup.ts`, `DatePicker.ts`, `Select.ts`, `ComboBox.ts`, or any `package.json`.
- Added a `DateField` / `TimeField` cross-entry server-error case to `packages/vue-aria-components/src/__tests__/FormBackfill.bundle.test.ts` (shared bundle build lock). No existing assertions changed.

## Development

Requires [pnpm](https://pnpm.io/) 9.x (see `packageManager` and `engines.pnpm`).

```sh
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

## License

Apache-2.0. See `LICENSE` and `NOTICE`.
