/*
 * Port of `react-aria-components@1.22.1` `ColorField`
 * (`packages/react-aria-components/src/ColorField.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Channel field when `channel` is set, else hex field.
 * Contexts use Symbol.for so ColorField / Input / Group / Label / Text
 * entry bundles share one identity. Provides FieldErrorContext with live
 * validation getters. Per official, does not read FormContext and does not
 * inherit Form's validationBehavior.
 */

import {
  defineComponent,
  Fragment,
  h,
  inject,
  isVNode,
  provide,
  ref,
  type InjectionKey,
  type PropType,
  type Ref,
  type VNode,
  type VNodeChild,
} from 'vue'
import {mergeProps} from 'vue-aria'
import {useLocale} from 'vue-aria/I18nProvider'
import {useColorChannelField, useColorField} from 'vue-aria/useColorField'
import type {Color, ColorChannel, ColorSpace} from 'vue-stately/Color'
import {
  useColorChannelFieldState,
  useColorFieldState,
  type ColorChannelFieldState,
  type ColorFieldState,
} from 'vue-stately/useColorFieldState'
import {GroupContextKey} from './Group'
import {InputContextKey, LabelContextKey, TextContextKey} from './context'
import {FieldErrorContextKey} from './FieldError'
import {
  bindDom,
  localClassValue,
  mergeClassNames,
  mergeRenderStyle,
  pick,
  readAriaProp,
  readSlotContext,
} from './toolbarDom'

export type ColorFieldStateValue = ColorFieldState | ColorChannelFieldState

export interface ColorFieldRenderProps {
  /** Whether the color field is disabled. @selector [data-disabled] */
  isDisabled: boolean
  /** Whether the color field is invalid. @selector [data-invalid] */
  isInvalid: boolean
  /** Whether the color field is read only. @selector [data-readonly] */
  isReadOnly: boolean
  /** Whether the color field is required. @selector [data-required] */
  isRequired: boolean
  /**
   * The color channel that this field edits, or "hex" if no `channel` prop is set.
   * @selector [data-channel="hex | hue | saturation | ..."]
   */
  channel: ColorChannel | 'hex'
  /** State of the color field. */
  state: ColorFieldStateValue
}

export interface ColorFieldProps {
  value?: string | Color | null
  defaultValue?: string | Color | null
  onChange?: (color: Color | null) => void
  channel?: ColorChannel
  colorSpace?: ColorSpace
  isDisabled?: boolean
  isReadOnly?: boolean
  isRequired?: boolean
  isInvalid?: boolean
  /** @deprecated Use `isInvalid` instead. */
  validationState?: 'valid' | 'invalid'
  /** @default 'native' */
  validationBehavior?: 'aria' | 'native'
  name?: string
  form?: string
  autoFocus?: boolean
  isWheelDisabled?: boolean
  placeholder?: string
  id?: string
  label?: unknown
  description?: unknown
  errorMessage?: unknown
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  onKeyDown?: (e: KeyboardEvent) => void
  onKeyUp?: (e: KeyboardEvent) => void
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  onFocusChange?: (v: boolean) => void
  slot?: string
  className?: string | ((values: ColorFieldRenderProps) => string)
  style?: any
}

export const ColorFieldContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.ColorFieldContext',
)
export {ColorFieldContextKey as ColorFieldContext}

export const ColorFieldStateContextKey: InjectionKey<ColorFieldStateValue | null> = Symbol.for(
  'vue-aria-components.ColorFieldStateContext',
)
export {ColorFieldStateContextKey as ColorFieldStateContext}

function flatten(v: VNodeChild): VNode[] {
  if (v == null || typeof v === 'boolean') return []
  if (Array.isArray(v)) return v.flatMap(flatten)
  if (isVNode(v)) {
    if (v.type === Fragment) return flatten(v.children as VNodeChild)
    return [v]
  }
  return []
}

function componentName(v: VNode) {
  const type = v.type as {name?: string; __name?: string} | string
  if (!type || typeof type === 'string') return null
  return type.name || type.__name || null
}

function hasLabelNode(v: VNodeChild): boolean {
  return flatten(v).some((node) => componentName(node) === 'Label')
}

function liveCopy(source: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {}
  for (const key of Object.keys(source)) {
    if (typeof source[key] === 'function') {
      Object.defineProperty(out, key, {
        value: source[key],
        enumerable: true,
        configurable: true,
        writable: true,
      })
      continue
    }
    Object.defineProperty(out, key, {
      get: () => source[key],
      set: (value: any) => {
        Object.defineProperty(out, key, {value, enumerable: true, configurable: true})
      },
      enumerable: true,
      configurable: true,
    })
  }
  return out
}

function boolAttr(value: boolean) {
  return value ? 'true' : undefined
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

function provideFieldContexts(
  state: ColorFieldStateValue,
  fieldAria: {
    labelProps: Record<string, any>
    inputProps: Record<string, any>
    descriptionProps: Record<string, any>
    errorMessageProps: Record<string, any>
    isInvalid: boolean
    validationErrors?: string[]
    validationDetails?: any
  },
  inputRef: Ref<HTMLInputElement | null>,
  isDisabled: () => boolean,
) {
  provide(ColorFieldStateContextKey, state)

  const inputCtx = liveCopy(fieldAria.inputProps as any)
  inputCtx.ref = inputRef as any
  provide(InputContextKey, inputCtx)

  const labelCtx = liveCopy(fieldAria.labelProps as any)
  labelCtx.ref = ref(null)
  provide(LabelContextKey, labelCtx)

  const groupCtx: Record<string, any> = {role: 'presentation'}
  defineLive(groupCtx, 'isInvalid', () => fieldAria.isInvalid)
  defineLive(groupCtx, 'isDisabled', isDisabled)
  provide(GroupContextKey, groupCtx)

  provide(TextContextKey, {
    slots: {
      description: fieldAria.descriptionProps,
      errorMessage: fieldAria.errorMessageProps,
    },
  })

  const fieldErrorCtx = {
    get isInvalid() { return (fieldAria as any).isInvalid },
    get validationErrors() { return (fieldAria as any).validationErrors },
    get validationDetails() { return (fieldAria as any).validationDetails },
  }
  provide(FieldErrorContextKey, fieldErrorCtx as any)
}

const colorFieldPropDefs = {
  value: {type: null as unknown as PropType<string | Color | null | undefined>, default: undefined},
  defaultValue: {type: null as unknown as PropType<string | Color | null | undefined>, default: undefined},
  channel: {type: String as PropType<ColorChannel | undefined>, default: undefined},
  colorSpace: {type: String as PropType<ColorSpace | undefined>, default: undefined},
  isDisabled: {type: Boolean, default: undefined},
  isReadOnly: {type: Boolean, default: undefined},
  isRequired: {type: Boolean, default: undefined},
  isInvalid: {type: Boolean, default: undefined},
  validationState: {type: String as PropType<'valid' | 'invalid' | undefined>, default: undefined},
  validationBehavior: {type: String as PropType<'aria' | 'native' | undefined>, default: undefined},
  name: {type: String, default: undefined},
  form: {type: String, default: undefined},
  autoFocus: {type: Boolean, default: undefined},
  isWheelDisabled: {type: Boolean, default: undefined},
  placeholder: {type: String, default: undefined},
  id: {type: String, default: undefined},
  label: {default: undefined},
  description: {default: undefined},
  errorMessage: {default: undefined},
  'aria-label': {type: String, default: undefined},
  'aria-labelledby': {type: String, default: undefined},
  'aria-describedby': {type: String, default: undefined},
  'aria-details': {type: String, default: undefined},
  onKeyDown: {type: Function as PropType<(e: KeyboardEvent) => void>, default: undefined},
  onKeyUp: {type: Function as PropType<(e: KeyboardEvent) => void>, default: undefined},
  onFocus: {type: Function as PropType<(e: FocusEvent) => void>, default: undefined},
  onBlur: {type: Function as PropType<(e: FocusEvent) => void>, default: undefined},
  onFocusChange: {type: Function as PropType<(v: boolean) => void>, default: undefined},
  slot: {type: String, default: undefined},
  className: {type: null as unknown as PropType<any>, default: undefined},
  style: {type: null as unknown as PropType<any>, default: undefined},
}

type SetupCtx = {
  props: any
  attrs: Record<string, any>
  slots: any
  emit: (event: 'change' | 'focuschange', ...args: any[]) => void
  resolved: () => Record<string, any> | null
}

function useSharedFieldSetup(ctx: SetupCtx, mode: 'hex' | 'channel') {
  const {props, attrs, slots, emit, resolved} = ctx
  const locale = useLocale()
  const inputRef = ref<HTMLInputElement | null>(null)
  const hasLabel = ref(false)

  const pickLocal = <T,>(key: string): T | undefined =>
    pick((props as any)[key] as T | undefined, resolved(), key)

  const validationBehavior = () =>
    (pickLocal<'aria' | 'native'>('validationBehavior') ?? 'native') as 'aria' | 'native'

  const onChange = (color: Color | null) => {
    resolved()?.onChange?.(color)
    emit('change', color)
  }

  const sharedAria = () => ({
    isDisabled: () => pickLocal('isDisabled'),
    isReadOnly: () => pickLocal('isReadOnly'),
    isRequired: () => pickLocal('isRequired'),
    isInvalid: () => pickLocal('isInvalid'),
    validationState: () => pickLocal('validationState'),
    validationBehavior,
    isWheelDisabled: () => pickLocal('isWheelDisabled'),
    placeholder: () => pickLocal('placeholder'),
    id: () => pickLocal('id'),
    label: () => {
      if (
        readAriaProp(props, attrs, resolved(), 'aria-label') ||
        readAriaProp(props, attrs, resolved(), 'aria-labelledby')
      ) {
        return undefined
      }
      return hasLabel.value || pickLocal('label') || undefined
    },
    'aria-label': () => readAriaProp(props, attrs, resolved(), 'aria-label') as any,
    'aria-labelledby': () => readAriaProp(props, attrs, resolved(), 'aria-labelledby') as any,
    'aria-describedby': () => readAriaProp(props, attrs, resolved(), 'aria-describedby') as any,
    description: () => pickLocal('description'),
    errorMessage: () => pickLocal('errorMessage'),
    onKeyDown: (e: KeyboardEvent) => {
      props.onKeyDown?.(e)
      attrs.onKeydown?.(e)
      attrs.onKeyDown?.(e)
    },
    onKeyUp: (e: KeyboardEvent) => {
      props.onKeyUp?.(e)
      attrs.onKeyup?.(e)
      attrs.onKeyUp?.(e)
    },
    onFocus: (e: FocusEvent) => {
      props.onFocus?.(e)
      attrs.onFocus?.(e)
    },
    onBlur: (e: FocusEvent) => {
      props.onBlur?.(e)
      attrs.onBlur?.(e)
    },
    onFocusChange: (v: boolean) => {
      props.onFocusChange?.(v)
      emit('focuschange', v)
    },
  })

  let state: ColorFieldStateValue
  let fieldAria: ReturnType<typeof useColorField> | ReturnType<typeof useColorChannelField>

  if (mode === 'channel') {
    state = useColorChannelFieldState({
      value: () => pickLocal('value'),
      defaultValue: () => pickLocal('defaultValue'),
      channel: () => pickLocal<ColorChannel>('channel')!,
      colorSpace: () => pickLocal<ColorSpace>('colorSpace'),
      isDisabled: () => pickLocal('isDisabled'),
      isReadOnly: () => pickLocal('isReadOnly'),
      isRequired: () => pickLocal('isRequired'),
      isInvalid: () => pickLocal('isInvalid'),
      validationState: () => pickLocal('validationState'),
      validationBehavior,
      name: () => pickLocal('name'),
      form: () => pickLocal('form'),
      placeholder: () => pickLocal('placeholder'),
      id: () => pickLocal('id'),
      label: () => pickLocal('label'),
      description: () => pickLocal('description'),
      errorMessage: () => pickLocal('errorMessage'),
      locale: () => locale.locale,
      onChange,
    } as any)
    fieldAria = useColorChannelField(
      {
        ...sharedAria(),
        channel: () => pickLocal<ColorChannel>('channel')!,
        colorSpace: () => pickLocal<ColorSpace>('colorSpace'),
      } as any,
      state as ColorChannelFieldState,
      inputRef,
    )
  } else {
    state = useColorFieldState({
      value: () => pickLocal('value'),
      defaultValue: () => pickLocal('defaultValue'),
      isDisabled: () => pickLocal('isDisabled'),
      isReadOnly: () => pickLocal('isReadOnly'),
      isRequired: () => pickLocal('isRequired'),
      isInvalid: () => pickLocal('isInvalid'),
      validationState: () => pickLocal('validationState'),
      validationBehavior,
      name: () => pickLocal('name'),
      form: () => pickLocal('form'),
      placeholder: () => pickLocal('placeholder'),
      id: () => pickLocal('id'),
      label: () => pickLocal('label'),
      description: () => pickLocal('description'),
      errorMessage: () => pickLocal('errorMessage'),
      onChange,
    } as any)
    fieldAria = useColorField(sharedAria() as any, state as ColorFieldState, inputRef)
  }

  provideFieldContexts(state, fieldAria as any, inputRef, () => Boolean(pickLocal('isDisabled')))

  return () => {
    const channel = (pickLocal<ColorChannel>('channel') || 'hex') as ColorChannel | 'hex'
    const isDisabled = Boolean(pickLocal('isDisabled'))
    const isReadOnly = Boolean(pickLocal('isReadOnly'))
    const isRequired = Boolean(pickLocal('isRequired'))
    const isInvalid = Boolean((fieldAria as any).isInvalid)
    const values: ColorFieldRenderProps = {
      state,
      channel,
      isDisabled,
      isInvalid,
      isReadOnly,
      isRequired,
    }
    const children = slots.default?.(values)
    const labelled = hasLabelNode(children)
    if (hasLabel.value !== labelled) hasLabel.value = labelled

    const slotCtx = resolved()
    const className = mergeClassNames(
      slotCtx?.className,
      localClassValue(props, attrs),
      values,
      'react-aria-ColorField',
    )
    const style = mergeRenderStyle(
      slotCtx?.style,
      props.style ?? attrs.style,
      values as unknown as Record<string, unknown>,
    )

    const outerAttrs: Record<string, any> = {...attrs}
    delete outerAttrs.id
    delete outerAttrs.class
    delete outerAttrs.className
    delete outerAttrs.style

    const fieldVNode = h(
      'div',
      bindDom(
        mergeProps(outerAttrs, {
          slot: props.slot || undefined,
          class: className ?? 'react-aria-ColorField',
          style,
          'data-channel': channel,
          'data-disabled': boolAttr(isDisabled),
          'data-invalid': boolAttr(isInvalid),
          'data-readonly': boolAttr(isReadOnly),
          'data-required': boolAttr(isRequired),
        }),
      ),
      children,
    )

    const name = pickLocal<string>('name')
    const hiddenVNode =
      name && mode === 'channel'
        ? h('input', {
            type: 'hidden',
            name,
            form: pickLocal<string>('form'),
            value: isNaN((state as ColorChannelFieldState).numberValue)
              ? ''
              : (state as ColorChannelFieldState).numberValue,
            disabled: isDisabled || undefined,
          })
        : null

    return [fieldVNode, hiddenVNode]
  }
}

const HexColorField = defineComponent({
  name: 'HexColorField',
  inheritAttrs: false,
  props: colorFieldPropDefs,
  emits: ['change', 'focuschange'],
  setup(props, {slots, attrs, emit}) {
    // Context already merged by ColorField; do not re-inject.
    return useSharedFieldSetup(
      {props, attrs: attrs as any, slots, emit, resolved: () => null},
      'hex',
    )
  },
})

const ColorChannelField = defineComponent({
  name: 'ColorChannelField',
  inheritAttrs: false,
  props: colorFieldPropDefs,
  emits: ['change', 'focuschange'],
  setup(props, {slots, attrs, emit}) {
    return useSharedFieldSetup(
      {props, attrs: attrs as any, slots, emit, resolved: () => null},
      'channel',
    )
  },
})

/**
 * A color field allows users to edit a hex color or individual color channel value.
 */
export const ColorField = defineComponent({
  name: 'ColorField',
  inheritAttrs: false,
  props: colorFieldPropDefs,
  emits: ['change', 'focuschange'],
  setup(props, {slots, attrs, emit}) {
    const ctxSource = inject(ColorFieldContextKey, null)
    return () => {
      const slotCtx = readSlotContext(
        ctxSource,
        props.slot ?? ((attrs as any).slot as string | undefined),
      )
      const channel = props.channel ?? slotCtx?.channel
      const forward: Record<string, any> = {}
      for (const key of Object.keys(colorFieldPropDefs)) {
        const local = (props as any)[key]
        forward[key] = local !== undefined ? local : slotCtx?.[key]
      }
      for (const key of Object.keys(attrs)) {
        if (forward[key] === undefined) forward[key] = (attrs as any)[key]
      }
      const onChange = (color: Color | null) => {
        slotCtx?.onChange?.(color)
        emit('change', color)
      }
      const onFocuschange = (v: boolean) => emit('focuschange', v)
      const Comp = channel ? ColorChannelField : HexColorField
      return h(Comp, {...forward, channel, onChange, onFocuschange}, slots)
    }
  },
})
