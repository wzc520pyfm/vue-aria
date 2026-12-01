/*
 * Port of `react-aria-components@1.22.1` Calendar
 * (`packages/react-aria-components/src/Calendar.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted to Vue. Includes CalendarHeading / CalendarMonthPicker /
 * CalendarYearPicker. The RangeCalendar follows the official implementation
 * and shares the Grid/Cell family.
 */

import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  provide,
  reactive,
  ref,
  toValue,
  type InjectionKey,
  type PropType,
  type Ref,
} from 'vue'
import {
  createCalendar as createDefaultCalendar,
  endOfMonth,
  isSameDay,
  isSameMonth,
  isToday,
  type CalendarDate,
  type DateDuration,
} from '@internationalized/date'
import {useCalendarState, type CalendarSelectionMode, type CalendarState, type DateValue} from 'vue-stately/useCalendarState'
import {useRangeCalendarState, type RangeCalendarState} from 'vue-stately/useRangeCalendarState'
import {
  useCalendar,
  useCalendarHeading,
  useCalendarMonthPicker,
  useCalendarYearPicker,
  type CalendarHeadingProps as AriaCalendarHeadingProps,
  type CalendarMonthPickerProps as AriaCalendarMonthPickerProps,
  type CalendarMonthPickerAria,
  type CalendarYearPickerProps as AriaCalendarYearPickerProps,
  type CalendarYearPickerAria,
} from 'vue-aria/useCalendar'
import {useRangeCalendar} from 'vue-aria/useRangeCalendar'
import {useCalendarGrid} from 'vue-aria/useCalendarGrid'
import {useCalendarCell} from 'vue-aria/useCalendarCell'
import {useLocale} from 'vue-aria/I18nProvider'
import {VisuallyHidden} from 'vue-aria/VisuallyHidden'
import {mergeProps, useFocusVisible, useHover} from 'vue-aria'
import {ButtonContextKey, HeadingContextKey, TextContextKey} from './context'
import {Heading, type HeadingProps} from './Heading'

export interface CalendarRenderProps<M extends CalendarSelectionMode = 'single'> {
  isDisabled: boolean
  state: CalendarState<M>
  isInvalid: boolean
}

export interface CalendarProps<T extends DateValue, M extends CalendarSelectionMode = 'single'> {
  value?: any
  defaultValue?: any
  onChange?: (value: any) => void
  minValue?: DateValue | null
  maxValue?: DateValue | null
  isDisabled?: boolean
  isReadOnly?: boolean
  autoFocus?: boolean
  focusedValue?: DateValue | null
  defaultFocusedValue?: DateValue | null
  onFocusChange?: (date: CalendarDate) => void
  isInvalid?: boolean
  validationState?: 'valid' | 'invalid'
  errorMessage?: unknown
  pageBehavior?: 'single' | 'visible'
  firstDayOfWeek?: 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'
  selectionAlignment?: 'start' | 'center' | 'end'
  weeksInMonth?: number
  selectionMode?: M
  isDateUnavailable?: (date: DateValue) => boolean
  visibleDuration?: DateDuration
  createCalendar?: (identifier: any) => any
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  id?: string
  slot?: string
  class?: any
  style?: any
}

export const CalendarContext: InjectionKey<any> = Symbol('CalendarContext')
export const CalendarStateContext: InjectionKey<CalendarState<CalendarSelectionMode> | null> = Symbol('CalendarStateContext')
export const RangeCalendarContext: InjectionKey<any> = Symbol('RangeCalendarContext')
export const RangeCalendarStateContext: InjectionKey<RangeCalendarState<any> | null> = Symbol('RangeCalendarStateContext')

interface InternalCalendarGridContextValue {
  headerProps: Record<string, any>
  weekDays: string[]
  startDate: {value: CalendarDate}
  weeksInMonth: number
}
const InternalCalendarGridContext: InjectionKey<InternalCalendarGridContextValue | null> = Symbol('InternalCalendarGridContext')

function getRenderProps(renderProps: any, values: any, defaultClassName: string) {
  const className = typeof renderProps.class === 'function' ? renderProps.class(values) : renderProps.class
  const style = typeof renderProps.style === 'function' ? renderProps.style(values) : renderProps.style
  return {class: className ?? defaultClassName, style}
}

interface ContextMerge {
  hasLocal: (key: string) => boolean
  ctxOf: (key: string) => any
  eff: (key: string, local: () => any) => any
}

// A date picker provides its calendar props through a context
// (value/onChange/min/max/isDateUnavailable/pageBehavior/firstDayOfWeek, …).
// Local explicit props win over the context; a boolean default of `false`
// must not shadow a context `true`, so explicitness is detected from the
// vnode rather than from the resolved prop value.
function createContextMerge(ctx: Record<string, any> | null): ContextMerge {
  const instance = getCurrentInstance()
  const vnodeProps = (instance?.vnode.props ?? {}) as Record<string, any>
  const kebab = (key: string) => key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)
  const hasLocal = (key: string) =>
    vnodeProps[key] !== undefined || vnodeProps[kebab(key)] !== undefined

  // Context values are plain values or zero-arg getters from the provider;
  // callbacks (onChange, isDateUnavailable, createCalendar, …) have arity >= 1
  // and are kept raw.
  const ctxOf = (key: string): any => {
    const v = ctx?.[key]
    return typeof v === 'function' ? (v.length === 0 ? v() : v) : v
  }
  const eff = (key: string, local: () => any): any =>
    hasLocal(key) ? local() : ctxOf(key) !== undefined ? ctxOf(key) : local()

  return {hasLocal, ctxOf, eff}
}

export const Calendar = defineComponent({
  name: 'Calendar',
  inheritAttrs: false,
  props: {
    value: {default: undefined},
    defaultValue: {default: undefined},
    minValue: {default: undefined},
    maxValue: {default: undefined},
    isDisabled: {type: Boolean, default: false},
    isReadOnly: {type: Boolean, default: false},
    autoFocus: {type: Boolean, default: false},
    focusedValue: {default: undefined},
    defaultFocusedValue: {default: undefined},
    isInvalid: {type: Boolean, default: undefined},
    validationState: {type: String as PropType<'valid' | 'invalid' | undefined>, default: undefined},
    errorMessage: {default: undefined},
    pageBehavior: {type: String as PropType<'single' | 'visible' | undefined>, default: undefined},
    firstDayOfWeek: {type: String as PropType<any>, default: undefined},
    selectionAlignment: {type: String as PropType<'start' | 'center' | 'end' | undefined>, default: undefined},
    weeksInMonth: {type: Number, default: undefined},
    selectionMode: {type: String as PropType<CalendarSelectionMode>, default: 'single'},
    isDateUnavailable: {type: Function as PropType<(date: DateValue) => boolean>, default: undefined},
    visibleDuration: {type: Object as PropType<DateDuration>, default: undefined},
    createCalendar: {type: Function as PropType<(identifier: any) => any>, default: undefined},
    id: {type: String, default: undefined},
    slot: {type: String, default: undefined},
  },
  emits: ['change', 'focuschange'],
  setup(props, {slots, attrs, emit}) {
    const locale = useLocale()
    const ctx = inject(CalendarContext, null) as Record<string, any> | null
    const {hasLocal, ctxOf, eff} = createContextMerge(ctx)

    const localOnChangeExplicit = hasLocal('onChange')
    const contextOnChange = ctxOf('onChange') as ((value: any) => void) | undefined

    // Pass live getters rather than spreading Vue props: spreading snapshots
    // controlled inputs (value/defaultValue/focusedValue/min/max/etc.) at setup,
    // so later parent updates would never reach the state.
    const state = useCalendarState({
      value: () => eff('value', () => props.value),
      defaultValue: () => eff('defaultValue', () => props.defaultValue),
      focusedValue: () => eff('focusedValue', () => props.focusedValue),
      defaultFocusedValue: () => eff('defaultFocusedValue', () => props.defaultFocusedValue),
      minValue: () => eff('minValue', () => props.minValue),
      maxValue: () => eff('maxValue', () => props.maxValue),
      isDisabled: () => eff('isDisabled', () => props.isDisabled),
      isReadOnly: () => eff('isReadOnly', () => props.isReadOnly),
      isInvalid: () => eff('isInvalid', () => props.isInvalid),
      validationState: () => eff('validationState', () => props.validationState),
      pageBehavior: () => eff('pageBehavior', () => props.pageBehavior),
      firstDayOfWeek: () => eff('firstDayOfWeek', () => props.firstDayOfWeek),
      selectionAlignment: () => eff('selectionAlignment', () => props.selectionAlignment),
      weeksInMonth: () => eff('weeksInMonth', () => props.weeksInMonth),
      selectionMode: () => eff('selectionMode', () => props.selectionMode),
      // `useCalendarState` calls this directly (not via `toValue`), so forward
      // through a function that reads the current effective value on every call.
      isDateUnavailable: (date: DateValue) =>
        (hasLocal('isDateUnavailable')
          ? props.isDateUnavailable?.(date)
          : ctxOf('isDateUnavailable')?.(date)) ?? false,
      visibleDuration: () => eff('visibleDuration', () => props.visibleDuration),
      autoFocus: () => eff('autoFocus', () => props.autoFocus),
      errorMessage: () => eff('errorMessage', () => props.errorMessage),
      locale: () => locale.locale,
      createCalendar: () => eff('createCalendar', () => props.createCalendar) || createDefaultCalendar,
      // A context onChange (e.g. a DatePicker's `setDateValue`) is called exactly
      // once per change; the component's own `change` emit is preserved — no
      // context+local double call.
      onChange: (value: any) => {
        if (!localOnChangeExplicit && typeof contextOnChange === 'function') {
          contextOnChange(value)
        }
        emit('change', value)
      },
      onFocusChange: (date: CalendarDate) => emit('focuschange', date),
    } as any)

    const ariaProps = {
      ...props,
      get id() { return (attrs.id ?? eff('id', () => props.id)) as string | undefined },
      get 'aria-label'() { return (attrs['aria-label'] ?? (props as any)['aria-label'] ?? ctxOf('aria-label')) as string | undefined },
      get 'aria-labelledby'() { return (attrs['aria-labelledby'] ?? (props as any)['aria-labelledby'] ?? ctxOf('aria-labelledby')) as string | undefined },
      get 'aria-describedby'() { return (attrs['aria-describedby'] ?? (props as any)['aria-describedby'] ?? ctxOf('aria-describedby')) as string | undefined },
      get 'aria-details'() { return (attrs['aria-details'] ?? (props as any)['aria-details'] ?? ctxOf('aria-details')) as string | undefined },
      get errorMessage() { return eff('errorMessage', () => props.errorMessage) },
      isDisabled: () => eff('isDisabled', () => props.isDisabled),
      isInvalid: () => eff('isInvalid', () => props.isInvalid),
      validationState: () => eff('validationState', () => props.validationState),
      minValue: () => eff('minValue', () => props.minValue),
      maxValue: () => eff('maxValue', () => props.maxValue),
    }

    const calendarAria = useCalendar(ariaProps as any, state as any)
    const {calendarProps, prevButtonProps, nextButtonProps} = calendarAria

    const buttonCtx = reactive({
      slots: {
        previous: {} as any,
        next: {} as any,
      },
    })
    const headingCtx = reactive({'aria-hidden': true as const, level: 2 as const, children: '' as any})

    provide(CalendarStateContext, state as any)
    // Children (CalendarGrid) read calendar-scoped props such as
    // firstDayOfWeek through CalendarContext — provide the effective
    // (context-merged, local-wins) view rather than the raw local props.
    const effectiveCalendarProps: Record<string, any> = {}
    for (const key of [
      'value',
      'defaultValue',
      'focusedValue',
      'defaultFocusedValue',
      'minValue',
      'maxValue',
      'isDisabled',
      'isReadOnly',
      'isInvalid',
      'validationState',
      'pageBehavior',
      'firstDayOfWeek',
      'selectionAlignment',
      'weeksInMonth',
      'selectionMode',
      'errorMessage',
      'visibleDuration',
      'autoFocus',
      'hourCycle',
      'granularity',
      'createCalendar',
      'isDateUnavailable',
      'id',
      'aria-label',
      'aria-labelledby',
      'aria-describedby',
      'aria-details',
    ]) {
      Object.defineProperty(effectiveCalendarProps, key, {
        get: () => eff(key, () => (props as any)[key]),
        enumerable: true,
        configurable: true,
      })
    }
    provide(CalendarContext, effectiveCalendarProps)
    provide(ButtonContextKey, buttonCtx)
    provide(HeadingContextKey, headingCtx)

    return () => {
      buttonCtx.slots.previous = prevButtonProps
      buttonCtx.slots.next = nextButtonProps
      headingCtx.children = calendarAria.title

      const values = {
        state,
        isDisabled: Boolean(eff('isDisabled', () => props.isDisabled)) || false,
        isInvalid: state.isValueInvalid,
      }
      const renderProps = getRenderProps({class: attrs.class, style: attrs.style}, values, 'react-aria-Calendar')
      const ariaLabel = (calendarProps as any)['aria-label']
      return h(
        'div',
        mergeProps(attrs, calendarProps, {
          slot: props.slot || undefined,
          class: renderProps.class,
          style: renderProps.style,
          'data-disabled': eff('isDisabled', () => props.isDisabled) ? 'true' : undefined,
          'data-invalid': state.isValueInvalid ? 'true' : undefined,
        }),
        [
          h(VisuallyHidden, null, {default: () => h('h2', ariaLabel)}),
          slots.default?.(values),
          h(VisuallyHidden, null, {
            default: () =>
              h('button', {
                'aria-label': nextButtonProps['aria-label'],
                disabled: nextButtonProps.isDisabled || undefined,
                onClick: () => state.focusNextPage(),
                tabindex: -1,
                type: 'button',
              }),
          }),
        ],
      )
    }
  },
})

export interface RangeCalendarRenderProps {
  isDisabled: boolean
  state: RangeCalendarState<any>
  isInvalid: boolean
}

export interface RangeCalendarProps {
  value?: any
  defaultValue?: any
  onChange?: (value: any) => void
  minValue?: any
  maxValue?: any
  isDisabled?: boolean
  isReadOnly?: boolean
  autoFocus?: boolean
  focusedValue?: any
  defaultFocusedValue?: any
  onFocusChange?: (date: CalendarDate) => void
  isInvalid?: boolean
  validationState?: 'valid' | 'invalid'
  errorMessage?: unknown
  pageBehavior?: 'single' | 'visible'
  firstDayOfWeek?: 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'
  selectionAlignment?: 'start' | 'center' | 'end'
  weeksInMonth?: number
  isDateUnavailable?: (date: DateValue, anchorDate: CalendarDate | null) => boolean
  /**
   * When combined with `isDateUnavailable`, determines whether non-contiguous ranges,
   * i.e. ranges containing unavailable dates, may be selected.
   */
  allowsNonContiguousRanges?: boolean
  /**
   * Controls the behavior when a pointer is released outside the calendar or a blur occurs mid
   * selection.
   *
   * @default 'select'
   */
  commitBehavior?: 'clear' | 'reset' | 'select'
  visibleDuration?: DateDuration
  createCalendar?: (identifier: any) => any
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  id?: string
  slot?: string
  class?: any
  style?: any
}

/**
 * A range calendar displays one or more date grids and allows users to select a contiguous range of dates.
 */
export const RangeCalendar = defineComponent({
  name: 'RangeCalendar',
  inheritAttrs: false,
  props: {
    value: {default: undefined},
    defaultValue: {default: undefined},
    minValue: {default: undefined},
    maxValue: {default: undefined},
    isDisabled: {type: Boolean, default: false},
    isReadOnly: {type: Boolean, default: false},
    autoFocus: {type: Boolean, default: false},
    focusedValue: {default: undefined},
    defaultFocusedValue: {default: undefined},
    isInvalid: {type: Boolean, default: undefined},
    validationState: {type: String as PropType<'valid' | 'invalid' | undefined>, default: undefined},
    errorMessage: {default: undefined},
    pageBehavior: {type: String as PropType<'single' | 'visible' | undefined>, default: undefined},
    firstDayOfWeek: {type: String as PropType<any>, default: undefined},
    selectionAlignment: {type: String as PropType<'start' | 'center' | 'end' | undefined>, default: undefined},
    weeksInMonth: {type: Number, default: undefined},
    isDateUnavailable: {type: Function as PropType<(date: DateValue, anchorDate: CalendarDate | null) => boolean>, default: undefined},
    allowsNonContiguousRanges: {type: Boolean, default: false},
    commitBehavior: {type: String as PropType<'clear' | 'reset' | 'select' | undefined>, default: undefined},
    visibleDuration: {type: Object as PropType<DateDuration>, default: undefined},
    createCalendar: {type: Function as PropType<(identifier: any) => any>, default: undefined},
    id: {type: String, default: undefined},
    slot: {type: String, default: undefined},
  },
  emits: ['change', 'focuschange'],
  setup(props, {slots, attrs, emit}) {
    const locale = useLocale()
    const ctx = inject(RangeCalendarContext, null) as Record<string, any> | null
    const {hasLocal, ctxOf, eff} = createContextMerge(ctx)

    const localOnChangeExplicit = hasLocal('onChange')
    const contextOnChange = ctxOf('onChange') as ((value: any) => void) | undefined

    const calendarRef = ref<HTMLElement | null>(null)

    // Pass live getters rather than spreading Vue props, so later parent
    // updates reach the state. The callback and the anchor date argument of
    // `isDateUnavailable` are also read live on every call.
    const state = useRangeCalendarState({
      value: () => eff('value', () => props.value),
      defaultValue: () => eff('defaultValue', () => props.defaultValue),
      focusedValue: () => eff('focusedValue', () => props.focusedValue),
      defaultFocusedValue: () => eff('defaultFocusedValue', () => props.defaultFocusedValue),
      minValue: () => eff('minValue', () => props.minValue),
      maxValue: () => eff('maxValue', () => props.maxValue),
      isDisabled: () => eff('isDisabled', () => props.isDisabled),
      isReadOnly: () => eff('isReadOnly', () => props.isReadOnly),
      isInvalid: () => eff('isInvalid', () => props.isInvalid),
      validationState: () => eff('validationState', () => props.validationState),
      pageBehavior: () => eff('pageBehavior', () => props.pageBehavior),
      firstDayOfWeek: () => eff('firstDayOfWeek', () => props.firstDayOfWeek),
      selectionAlignment: () => eff('selectionAlignment', () => props.selectionAlignment),
      weeksInMonth: () => eff('weeksInMonth', () => props.weeksInMonth),
      allowsNonContiguousRanges: () => eff('allowsNonContiguousRanges', () => props.allowsNonContiguousRanges),
      isDateUnavailable: (date: DateValue, anchorDate: CalendarDate | null) =>
        (hasLocal('isDateUnavailable')
          ? props.isDateUnavailable?.(date, anchorDate)
          : ctxOf('isDateUnavailable')?.(date, anchorDate)) ?? false,
      visibleDuration: () => eff('visibleDuration', () => props.visibleDuration),
      autoFocus: () => eff('autoFocus', () => props.autoFocus),
      errorMessage: () => eff('errorMessage', () => props.errorMessage),
      locale: () => locale.locale,
      createCalendar: () => eff('createCalendar', () => props.createCalendar) || createDefaultCalendar,
      // A context onChange is called exactly once per change; the component's
      // own `change` emit is preserved — no context+local double call.
      onChange: (value: any) => {
        if (!localOnChangeExplicit && typeof contextOnChange === 'function') {
          contextOnChange(value)
        }
        emit('change', value)
      },
      onFocusChange: (date: CalendarDate) => emit('focuschange', date),
    } as any)

    const ariaProps = {
      ...props,
      get id() { return (attrs.id ?? eff('id', () => props.id)) as string | undefined },
      get 'aria-label'() { return (attrs['aria-label'] ?? (props as any)['aria-label'] ?? ctxOf('aria-label')) as string | undefined },
      get 'aria-labelledby'() { return (attrs['aria-labelledby'] ?? (props as any)['aria-labelledby'] ?? ctxOf('aria-labelledby')) as string | undefined },
      get 'aria-describedby'() { return (attrs['aria-describedby'] ?? (props as any)['aria-describedby'] ?? ctxOf('aria-describedby')) as string | undefined },
      get 'aria-details'() { return (attrs['aria-details'] ?? (props as any)['aria-details'] ?? ctxOf('aria-details')) as string | undefined },
      get errorMessage() { return eff('errorMessage', () => props.errorMessage) },
      isDisabled: () => eff('isDisabled', () => props.isDisabled),
      isInvalid: () => eff('isInvalid', () => props.isInvalid),
      validationState: () => eff('validationState', () => props.validationState),
      minValue: () => eff('minValue', () => props.minValue),
      maxValue: () => eff('maxValue', () => props.maxValue),
      commitBehavior: () => eff('commitBehavior', () => props.commitBehavior) ?? 'select',
    }

    const calendarAria = useRangeCalendar(ariaProps as any, state as any, calendarRef as any)
    const {calendarProps, prevButtonProps, nextButtonProps, errorMessageProps} = calendarAria

    const buttonCtx = reactive({
      slots: {
        previous: {} as any,
        next: {} as any,
      },
    })
    const headingCtx = reactive({'aria-hidden': true as const, level: 2 as const, children: '' as any})
    const textCtx = reactive({
      slots: {
        errorMessage: {} as any,
      },
    })

    provide(RangeCalendarStateContext, state as any)
    // Children (CalendarGrid) read calendar-scoped props such as
    // firstDayOfWeek through RangeCalendarContext — provide the effective
    // (context-merged, local-wins) view rather than the raw local props.
    const effectiveCalendarProps: Record<string, any> = {}
    for (const key of [
      'value',
      'defaultValue',
      'focusedValue',
      'defaultFocusedValue',
      'minValue',
      'maxValue',
      'isDisabled',
      'isReadOnly',
      'isInvalid',
      'validationState',
      'pageBehavior',
      'firstDayOfWeek',
      'selectionAlignment',
      'weeksInMonth',
      'errorMessage',
      'visibleDuration',
      'autoFocus',
      'hourCycle',
      'granularity',
      'createCalendar',
      'isDateUnavailable',
      'allowsNonContiguousRanges',
      'commitBehavior',
      'id',
      'aria-label',
      'aria-labelledby',
      'aria-describedby',
      'aria-details',
    ]) {
      Object.defineProperty(effectiveCalendarProps, key, {
        get: () => eff(key, () => (props as any)[key]),
        enumerable: true,
        configurable: true,
      })
    }
    provide(RangeCalendarContext, effectiveCalendarProps)
    provide(ButtonContextKey, buttonCtx)
    provide(HeadingContextKey, headingCtx)
    provide(TextContextKey, textCtx)

    return () => {
      buttonCtx.slots.previous = prevButtonProps
      buttonCtx.slots.next = nextButtonProps
      headingCtx.children = calendarAria.title
      textCtx.slots.errorMessage = errorMessageProps

      const values = {
        state,
        isDisabled: Boolean(eff('isDisabled', () => props.isDisabled)) || false,
        isInvalid: state.isValueInvalid,
      }
      const renderProps = getRenderProps({class: attrs.class, style: attrs.style}, values, 'react-aria-RangeCalendar')
      const ariaLabel = (calendarProps as any)['aria-label']
      return h(
        'div',
        mergeProps(attrs, calendarProps, {
          slot: props.slot || undefined,
          class: renderProps.class,
          style: renderProps.style,
          ref: (el: any) => { calendarRef.value = el },
          'data-disabled': eff('isDisabled', () => props.isDisabled) ? 'true' : undefined,
          'data-invalid': state.isValueInvalid ? 'true' : undefined,
        }),
        [
          h(VisuallyHidden, null, {default: () => h('h2', ariaLabel)}),
          slots.default?.(values),
          h(VisuallyHidden, null, {
            default: () =>
              h('button', {
                'aria-label': nextButtonProps['aria-label'],
                disabled: nextButtonProps.isDisabled || undefined,
                onClick: () => state.focusNextPage(),
                tabindex: -1,
                type: 'button',
              }),
          }),
        ],
      )
    }
  },
})

export interface CalendarGridProps {
  offset?: DateDuration
  weekdayStyle?: 'narrow' | 'short' | 'long'
  class?: string
  style?: any
}

export const CalendarGrid = defineComponent({
  name: 'CalendarGrid',
  inheritAttrs: false,
  props: {
    offset: {type: Object as PropType<DateDuration>, default: undefined},
    weekdayStyle: {type: String as PropType<'narrow' | 'short' | 'long'>, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const state =
      (inject(CalendarStateContext, null) as CalendarState<CalendarSelectionMode> | null) ??
      (inject(RangeCalendarStateContext, null) as RangeCalendarState<any> | null)
    const calendarProps = inject(CalendarContext, null) as any
    const rangeCalendarProps = inject(RangeCalendarContext, null) as any
    if (!state) throw new Error('CalendarGrid must be used within a Calendar')

    const startDate = computed(() => {
      let start = state.visibleRange.start
      if (props.offset) {
        start = start.add(props.offset)
      }
      return start
    })
    const endDate = computed(() => endOfMonth(startDate.value))

    const gridState = useCalendarGrid(
      {
        startDate: () => startDate.value as any,
        endDate: () => endDate.value as any,
        weekdayStyle: () => props.weekdayStyle,
        firstDayOfWeek: () => (calendarProps?.firstDayOfWeek ?? rangeCalendarProps?.firstDayOfWeek),
      },
      state,
    )

    provide(InternalCalendarGridContext, {
      get headerProps() { return gridState.headerProps },
      get weekDays() { return gridState.weekDays },
      startDate,
      get weeksInMonth() { return gridState.weeksInMonth },
    })

    return () => {
      let children: any
      const slot = slots.default
      if (!slot) {
        const header = h(CalendarGridHeader, null, {
          default: (day: string) => h(CalendarHeaderCell, null, {default: () => day}),
        })
        const weeks = gridState.weeksInMonth
        const rows: any[] = []
        for (let weekIndex = 0; weekIndex < weeks; weekIndex++) {
          const dates = state.getDatesInWeek(weekIndex, startDate.value)
          rows.push(
            h('tr', {key: weekIndex}, dates.map((date: CalendarDate | null, i: number) => {
              if (!date) return h('td', {key: i})
              return h(CalendarCell, {key: i, date})
            })),
          )
        }
        children = [header, h('tbody', {class: 'react-aria-CalendarGridBody'}, rows)]
      } else {
        // Try to detect static composition (header/body children).
        const probe = slot()
        const probeNodes = probe == null ? [] : (Array.isArray(probe) ? probe.flat(Infinity) : [probe])
        const typeName = (n: any) => {
          const t = n?.type
          if (typeof t === 'string') return t
          if (typeof t === 'object' && t) return (t as any).name || (t as any).__name
          if (typeof t === 'symbol') return String(t)
          return undefined
        }
        const hasStructure = probeNodes.some((n: any) => {
          const name = typeName(n)
          return name === 'CalendarGridHeader' || name === 'CalendarGridBody' || name === 'thead' || name === 'tbody'
        })
        const looksLikeCellRenderer = !hasStructure && probeNodes.some((n: any) => {
          const name = typeName(n)
          return name === 'CalendarCell' || name === 'td' || n?.props?.role === 'gridcell'
        })

        if (hasStructure) {
          children = probe
        } else if (looksLikeCellRenderer) {
          // Function-as-children: (date) => <CalendarCell />
          const cellRenderer = slot
          const header = h(CalendarGridHeader, null, {
            default: (day: string) => h(CalendarHeaderCell, null, {default: () => day}),
          })
          const weeks = gridState.weeksInMonth
          const rows: any[] = []
          for (let weekIndex = 0; weekIndex < weeks; weekIndex++) {
            const dates = state.getDatesInWeek(weekIndex, startDate.value)
            rows.push(
              h('tr', {key: weekIndex}, dates.map((date: CalendarDate | null, i: number) => {
                if (!date) return h('td', {key: i})
                const rendered = cellRenderer(date)
                if (Array.isArray(rendered)) return rendered.length === 1 ? rendered[0] : rendered
                return rendered
              })),
            )
          }
          children = [header, h('tbody', {class: 'react-aria-CalendarGridBody'}, rows)]
        } else if (slot.length >= 1) {
          // Assume cell renderer
          const cellRenderer = slot
          const header = h(CalendarGridHeader, null, {
            default: (day: string) => h(CalendarHeaderCell, null, {default: () => day}),
          })
          const weeks = gridState.weeksInMonth
          const rows: any[] = []
          for (let weekIndex = 0; weekIndex < weeks; weekIndex++) {
            const dates = state.getDatesInWeek(weekIndex, startDate.value)
            rows.push(
              h('tr', {key: weekIndex}, dates.map((date: CalendarDate | null, i: number) => {
                if (!date) return h('td', {key: i})
                const rendered = cellRenderer(date)
                if (Array.isArray(rendered)) return rendered.length === 1 ? rendered[0] : rendered
                return rendered
              })),
            )
          }
          children = [header, h('tbody', {class: 'react-aria-CalendarGridBody'}, rows)]
        } else {
          // Static children (no structure detected but slot takes no args)
          children = probe
        }
      }
      return h(
        'table',
        mergeProps(attrs, gridState.gridProps, {
          class: attrs.class ?? 'react-aria-CalendarGrid',
          style: attrs.style,
          cellpadding: 0,
        }),
        children,
      )
    }
  },
})

export const CalendarGridHeader = defineComponent({
  name: 'CalendarGridHeader',
  inheritAttrs: false,
  setup(props, {slots, attrs}) {
    const ctx = inject(InternalCalendarGridContext, null)
    if (!ctx) throw new Error('CalendarGridHeader must be used within a CalendarGrid')
    return () =>
      h(
        'thead',
        mergeProps(attrs, ctx.headerProps, {
          class: attrs.class ?? 'react-aria-CalendarGridHeader',
          style: attrs.style,
        }),
        [
          h(
            'tr',
            (ctx.weekDays || []).map((day, key) => {
              const rendered = slots.default?.(day)
              if (Array.isArray(rendered) && rendered.length === 1) return rendered[0]
              if (rendered && !Array.isArray(rendered)) return rendered
              return h(CalendarHeaderCell, {key}, {default: () => rendered ?? day})
            }),
          ),
        ],
      )
  },
})

export const CalendarHeaderCell = defineComponent({
  name: 'CalendarHeaderCell',
  inheritAttrs: false,
  setup(props, {slots, attrs}) {
    return () =>
      h(
        'th',
        mergeProps(attrs, {
          class: attrs.class || 'react-aria-CalendarHeaderCell',
          style: attrs.style,
        }),
        slots.default?.(),
      )
  },
})

export const CalendarGridBody = defineComponent({
  name: 'CalendarGridBody',
  inheritAttrs: false,
  setup(props, {slots, attrs}) {
    const state =
      (inject(CalendarStateContext, null) as any) ??
      (inject(RangeCalendarStateContext, null) as any)
    const ctx = inject(InternalCalendarGridContext, null)
    if (!state || !ctx) throw new Error('CalendarGridBody must be used within a CalendarGrid')
    return () => {
      const weeks = ctx.weeksInMonth
      const rows: any[] = []
      for (let weekIndex = 0; weekIndex < weeks; weekIndex++) {
        const dates = state.getDatesInWeek(weekIndex, ctx.startDate.value)
        rows.push(
          h(
            'tr',
            {key: weekIndex},
            dates.map((date: CalendarDate | null, i: number) => {
              if (!date) return h('td', {key: i})
              const rendered = slots.default?.(date)
              if (Array.isArray(rendered)) {
                if (rendered.length === 1) return rendered[0]
                if (rendered.length === 0) return h(CalendarCell, {key: i, date})
                return rendered
              }
              if (rendered) return rendered
              return h(CalendarCell, {key: i, date})
            }),
          ),
        )
      }
      return h(
        'tbody',
        mergeProps(attrs, {class: attrs.class ?? 'react-aria-CalendarGridBody', style: attrs.style}),
        rows,
      )
    }
  },
})

export interface CalendarCellProps {
  date: CalendarDate
  isDisabled?: boolean
}

export const CalendarCell = defineComponent({
  name: 'CalendarCell',
  inheritAttrs: false,
  props: {
    date: {type: Object as PropType<CalendarDate>, required: true},
    isDisabled: {type: Boolean, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const state =
      (inject(CalendarStateContext, null) as any) ??
      (inject(RangeCalendarStateContext, null) as any)
    const gridCtx = inject(InternalCalendarGridContext, null)
    if (!state) throw new Error('CalendarCell must be used within a Calendar')

    const currentMonth = computed(() => gridCtx?.startDate.value ?? state.visibleRange.start)
    const isOutsideMonth = computed(() => {
      if (!props.date) return false
      if (state.visibleDuration.days || state.visibleDuration.weeks) return false
      return !isSameMonth(currentMonth.value, props.date)
    })
    const isTodayDate = computed(() => (props.date ? isToday(props.date, state.timeZone) : false))

    const buttonRef = ref<HTMLElement | null>(null)
    const {cellProps, buttonProps, isPressed, isFocused, isSelected, isDisabled, isUnavailable, isOutsideVisibleRange, isInvalid, formattedDate} =
      useCalendarCell(
        {
          date: () => props.date,
          isDisabled: () => props.isDisabled,
          isOutsideMonth: () => isOutsideMonth.value,
        },
        state,
        buttonRef,
      )

    const {hoverProps, isHovered} = useHover({
      isDisabled: () => isDisabled.value || isUnavailable.value,
    })
    const {focusProps, isFocusVisible: isFocusVisibleRaw} = useFocusVisible()
    // Official: `isFocusVisible &&= states.isFocused`.
    const isFocusVisible = computed(() => isFocusVisibleRaw.value && isFocused.value)

    const isSelectionStart = computed(() => {
      if ('highlightedRange' in state && state.highlightedRange) {
        return isSameDay(props.date, state.highlightedRange.start)
      }
      return false
    })
    const isSelectionEnd = computed(() => {
      if ('highlightedRange' in state && state.highlightedRange) {
        return isSameDay(props.date, state.highlightedRange.end)
      }
      return false
    })

    return () => {
      const values = {
        date: props.date,
        formattedDate: formattedDate.value,
        isHovered: isHovered.value,
        isPressed: isPressed.value,
        isSelected: isSelected.value,
        isSelectionStart: isSelectionStart.value,
        isSelectionEnd: isSelectionEnd.value,
        isFocused: isFocused.value,
        isFocusVisible: isFocusVisible.value,
        isDisabled: isDisabled.value,
        isOutsideVisibleRange: isOutsideVisibleRange.value,
        isOutsideMonth: isOutsideMonth.value,
        isUnavailable: isUnavailable.value,
        isInvalid: isInvalid.value,
        isToday: isTodayDate.value,
      }
      const renderProps = getRenderProps({class: attrs.class, style: attrs.style}, values, 'react-aria-CalendarCell')

      const dataAttrs = {
        'data-focused': isFocused.value ? 'true' : undefined,
        'data-hovered': isHovered.value ? 'true' : undefined,
        'data-pressed': isPressed.value ? 'true' : undefined,
        'data-unavailable': isUnavailable.value ? 'true' : undefined,
        'data-disabled': isDisabled.value ? 'true' : undefined,
        'data-focus-visible': isFocusVisible.value ? 'true' : undefined,
        'data-outside-visible-range': isOutsideVisibleRange.value ? 'true' : undefined,
        'data-outside-month': isOutsideMonth.value ? 'true' : undefined,
        'data-selected': isSelected.value ? 'true' : undefined,
        'data-selection-start': isSelectionStart.value ? 'true' : undefined,
        'data-selection-end': isSelectionEnd.value ? 'true' : undefined,
        'data-invalid': isInvalid.value ? 'true' : undefined,
        'data-today': isTodayDate.value ? 'true' : undefined,
      }

      return h('td', cellProps, [
        h(
          'div',
          mergeProps(attrs, buttonProps, focusProps, hoverProps, dataAttrs, {
            ref: (el: any) => { buttonRef.value = el },
            class: renderProps.class,
            style: renderProps.style,
          }),
          slots.default ? slots.default(values) : formattedDate.value,
        ),
      ])
    }
  },
})

export interface CalendarYearPickerProps extends AriaCalendarYearPickerProps {}

/**
 * Render-prop / scoped-slot provider for a calendar year picker. Hands
 * `aria-label` / `value` / `onChange` / `items` to children — does not draw
 * Select or ListBox itself.
 */
export const CalendarYearPicker = defineComponent({
  name: 'CalendarYearPicker',
  inheritAttrs: false,
  props: {
    visibleYears: {type: Number, default: undefined},
    format: {type: Object as PropType<AriaCalendarYearPickerProps['format']>, default: undefined},
  },
  setup(props, {slots}) {
    const calendarState = inject(CalendarStateContext, null)
    const rangeCalendarState = inject(RangeCalendarStateContext, null)
    const state = (calendarState || rangeCalendarState)!
    const aria = useCalendarYearPicker(
      {
        get visibleYears() {
          return props.visibleYears
        },
        get format() {
          return props.format as AriaCalendarYearPickerProps['format']
        },
      },
      state,
    )
    return () => slots.default?.(aria as CalendarYearPickerAria) ?? null
  },
})

export interface CalendarMonthPickerProps extends AriaCalendarMonthPickerProps {}

/**
 * Render-prop / scoped-slot provider for a calendar month picker. Hands
 * `aria-label` / `value` / `onChange` / `items` to children — does not draw
 * Select or ListBox itself.
 */
export const CalendarMonthPicker = defineComponent({
  name: 'CalendarMonthPicker',
  inheritAttrs: false,
  props: {
    format: {
      type: String as PropType<'numeric' | '2-digit' | 'long' | 'short' | 'narrow'>,
      default: undefined,
    },
  },
  setup(props, {slots}) {
    const calendarState = inject(CalendarStateContext, null)
    const rangeCalendarState = inject(RangeCalendarStateContext, null)
    const state = (calendarState || rangeCalendarState)!
    const aria = useCalendarMonthPicker(
      {
        get format() {
          return props.format
        },
      },
      state,
    )
    return () => slots.default?.(aria as CalendarMonthPickerAria) ?? null
  },
})

export interface CalendarHeadingProps extends AriaCalendarHeadingProps, HeadingProps {
  /**
   * The CSS class for the element.
   *
   * @default 'react-aria-CalendarHeading'
   */
  class?: any
  className?: any
}

/**
 * Formatted calendar title heading. Works inside both Calendar and RangeCalendar.
 * Composes the existing `Heading` with default class `react-aria-CalendarHeading`.
 */
export const CalendarHeading = defineComponent({
  name: 'CalendarHeading',
  inheritAttrs: false,
  props: {
    offset: {type: Object as PropType<DateDuration>, default: undefined},
    format: {type: Object as PropType<AriaCalendarHeadingProps['format']>, default: undefined},
    level: {type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>, default: undefined},
    slot: {type: String, default: undefined},
    id: {type: String, default: undefined},
  },
  setup(props, {attrs}) {
    const calendarState = inject(CalendarStateContext, null)
    const rangeCalendarState = inject(RangeCalendarStateContext, null)
    const state = (calendarState || rangeCalendarState)!
    const title = useCalendarHeading(
      {
        get offset() {
          return props.offset as AriaCalendarHeadingProps['offset']
        },
        get format() {
          return props.format as AriaCalendarHeadingProps['format']
        },
      },
      state,
    )

    return () => {
      // Fresh plain bag for the vnode — never pass a reactive proxy as DOM props.
      const className =
        attrs.class !== undefined
          ? attrs.class
          : (attrs as any).className !== undefined
            ? (attrs as any).className
            : 'react-aria-CalendarHeading'
      const headingProps: Record<string, any> = {
        class: className,
      }
      if (props.level !== undefined) headingProps.level = props.level
      if (props.slot !== undefined) headingProps.slot = props.slot
      if (props.id !== undefined) headingProps.id = props.id
      return h(Heading, mergeProps(attrs, headingProps), () => `${title}`)
    }
  },
})
