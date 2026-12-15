/*
 * Port of `react-aria-components@1.22.1` `TextField`
 * (`packages/react-aria-components/src/TextField.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue: contexts carry live getters instead of spread snapshots,
 * and the Hero UI data-* attributes are emitted locally as "true" strings.
 * The outer element is the field itself (official renders a `div` hosting the
 * provider, not a `Group`); a `GroupContext` with `role: 'presentation'` is
 * provided for composability. Form / FieldError remain deferred (official
 * TextField only optionally reads `validationBehavior` from FormContext and
 * defaults to `'native'`).
 */

import {
  defineComponent,
  h,
  inject,
  provide,
  ref,
  shallowRef,
  type InjectionKey,
  type PropType,
  type Ref,
} from 'vue'
import {Fragment, isVNode, type VNode, type VNodeChild} from 'vue'
import {useTextField} from 'vue-aria/useTextField'
import {mergeProps} from 'vue-aria'
import {GroupContextKey} from './Group'
import {
  InputContextKey,
  LabelContextKey,
  TextAreaContextKey,
  TextContextKey,
} from './context'

import {FormContextKey} from './Form'
import {FieldErrorContextKey} from './FieldError'

export interface TextFieldRenderProps {
  /** Whether the text field is disabled. @selector [data-disabled] */
  isDisabled: boolean
  /** Whether the value is invalid. @selector [data-invalid] */
  isInvalid: boolean
  /** Whether the text field is read only. @selector [data-readonly] */
  isReadOnly: boolean
  /** Whether the text field is required. @selector [data-required] */
  isRequired: boolean
}

export interface TextFieldProps {
  value?: any
  defaultValue?: any
  onChange?: (value: string) => void
  type?: string
  placeholder?: string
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
  autoComplete?: string
  autoCapitalize?: string
  autoCorrect?: string
  inputMode?: string
  maxLength?: number
  minLength?: number
  pattern?: string
  spellCheck?: string | boolean
  enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send'
  autoFocus?: boolean
  id?: string
  label?: any
  description?: any
  errorMessage?: any
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-activedescendant'?: string
  'aria-autocomplete'?: 'none' | 'inline' | 'list' | 'both'
  'aria-haspopup'?: boolean | 'false' | 'true' | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog'
  'aria-controls'?: string
  onKeyDown?: (e: KeyboardEvent) => void
  onKeyUp?: (e: KeyboardEvent) => void
  slot?: string
  class?: any
  style?: any
}

export const TextFieldContextKey: InjectionKey<Record<string, any> | null> = Symbol(
  'vue-aria-components.TextFieldContext',
)
export {TextFieldContextKey as TextFieldContext}

function flatten(v: VNodeChild): VNode[] {
  if (v == null || typeof v === 'boolean') return []
  if (Array.isArray(v)) return v.flatMap(flatten)
  if (isVNode(v)) {
    if (v.type === Fragment) return flatten(v.children as any)
    return [v]
  }
  return []
}

function getComponentName(v: VNode): string | null {
  const t: any = v.type
  if (!t) return null
  if (typeof t === 'string') return null
  return t.name || t.__name || null
}

function detectLabel(vnodes: Array<VNode>): boolean {
  // Only top-level composition counts: a <Label> directly inside the field.
  for (const vnode of vnodes) {
    if (getComponentName(vnode) === 'Label') return true
  }
  return false
}

/**
 * Live copy of a plain object with getters — never snapshots values.
 * Function values (event handlers) are copied as plain writable values so
 * `mergeProps` can chain them with later handler objects — a getter-only
 * accessor would be silently overwritten by a plain handler instead of
 * chaining.
 */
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
      // Vue's vnode normalization assigns normalized `class`/`style` to the
      // props object — a getter-only accessor would throw there. The setter
      // lets that assignment land without breaking liveness of other keys.
      set: (value: any) => {
        Object.defineProperty(out, key, {value, enumerable: true, configurable: true})
      },
      enumerable: true,
      configurable: true,
    })
  }
  return out
}

function textFieldAriaProps(
  props: any,
  attrs: Record<string, any>,
  validationBehavior: () => 'aria' | 'native',
  hasLabel: boolean,
  inputElementType: Ref<'input' | 'textarea'>,
) {
  return {
    isDisabled: () => props.isDisabled,
    isReadOnly: () => props.isReadOnly,
    isRequired: () => props.isRequired,
    isInvalid: () => props.isInvalid,
    validationState: () => props.validationState,
    validationBehavior,
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    type: () => props.type,
    placeholder: () => props.placeholder,
    autoComplete: () => props.autoComplete,
    autoCapitalize: () => props.autoCapitalize,
    autoCorrect: () => props.autoCorrect,
    inputMode: () => props.inputMode,
    spellCheck: () => props.spellCheck,
    enterKeyHint: () => props.enterKeyHint,
    maxLength: () => props.maxLength,
    minLength: () => props.minLength,
    pattern: () => props.pattern,
    autoFocus: () => props.autoFocus,
    id: () => props.id,
    name: () => props.name,
    form: () => props.form,
    label: () => (hasLabel ? true : undefined),
    description: () => props.description,
    errorMessage: () => props.errorMessage,
    'aria-label': () => props['aria-label'],
    'aria-labelledby': () => props['aria-labelledby'],
    'aria-describedby': () => props['aria-describedby'],
    'aria-errormessage': () => props['aria-errormessage'],
    'aria-activedescendant': () => props['aria-activedescendant'],
    'aria-autocomplete': () => props['aria-autocomplete'],
    'aria-haspopup': () => props['aria-haspopup'],
    'aria-controls': () => props['aria-controls'],
    inputElementType,
    onKeyDown: props.onKeyDown,
    onKeyUp: props.onKeyUp,
    onFocus: (e: FocusEvent) => (attrs as any).onFocus?.(e),
    onBlur: (e: FocusEvent) => (attrs as any).onBlur?.(e),
    onInput: (e: InputEvent) => (attrs as any).onInput?.(e),
    onBeforeInput: (e: InputEvent) => (attrs as any).onBeforeInput?.(e),
    onCopy: (e: ClipboardEvent) => (attrs as any).onCopy?.(e),
    onCut: (e: ClipboardEvent) => (attrs as any).onCut?.(e),
    onPaste: (e: ClipboardEvent) => (attrs as any).onPaste?.(e),
    onSelect: (e: Event) => (attrs as any).onSelect?.(e),
    onCompositionEnd: (e: CompositionEvent) => (attrs as any).onCompositionEnd?.(e),
    onCompositionStart: (e: CompositionEvent) => (attrs as any).onCompositionStart?.(e),
    onCompositionUpdate: (e: CompositionEvent) => (attrs as any).onCompositionUpdate?.(e),
  }
}

/**
 * A text field allows a user to enter a plain text value with a keyboard.
 */
export const TextField = defineComponent({
  name: 'TextField',
  inheritAttrs: false,
  props: {
    value: {default: undefined},
    defaultValue: {default: undefined},
    type: {type: String, default: undefined},
    placeholder: {type: String, default: undefined},
    isDisabled: {type: Boolean, default: undefined},
    isReadOnly: {type: Boolean, default: undefined},
    isRequired: {type: Boolean, default: undefined},
    isInvalid: {type: Boolean, default: undefined},
    validationState: {type: String as PropType<'valid' | 'invalid' | undefined>, default: undefined},
    validationBehavior: {type: String as PropType<'aria' | 'native' | undefined>, default: undefined},
    name: {type: [String, Array] as PropType<string | string[] | undefined>, default: undefined},
    form: {type: String, default: undefined},
    autoComplete: {type: String, default: undefined},
    autoCapitalize: {type: String, default: undefined},
    autoCorrect: {type: String, default: undefined},
    inputMode: {type: String, default: undefined},
    spellCheck: {type: [String, Boolean], default: undefined},
    enterKeyHint: {type: String as PropType<TextFieldProps['enterKeyHint']>, default: undefined},
    maxLength: {type: Number, default: undefined},
    minLength: {type: Number, default: undefined},
    pattern: {type: String, default: undefined},
    autoFocus: {type: Boolean, default: undefined},
    id: {type: String, default: undefined},
    label: {default: undefined},
    description: {default: undefined},
    errorMessage: {default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
    'aria-describedby': {type: String, default: undefined},
    'aria-errormessage': {type: String, default: undefined},
    'aria-activedescendant': {type: String, default: undefined},
    'aria-autocomplete': {type: String, default: undefined},
    'aria-haspopup': {type: [Boolean, String], default: undefined},
    'aria-controls': {type: String, default: undefined},
    onKeyDown: {type: Function as PropType<(e: KeyboardEvent) => void>, default: undefined},
    onKeyUp: {type: Function as PropType<(e: KeyboardEvent) => void>, default: undefined},
    slot: {type: String, default: undefined},
  },
  emits: ['change'],
  setup(props, {slots, attrs, emit}) {
    const formContext = inject(FormContextKey, null)
    const validationBehavior = () =>
      (props.validationBehavior ?? formContext?.validationBehavior ?? 'native') as 'aria' | 'native'

    const inputElementType = shallowRef<'input' | 'textarea'>('input')
    const inputRef = ref<HTMLInputElement | HTMLTextAreaElement | null>(null)

    // Detect a top-level <Label> in the default slot; the field needs to know
    // a label exists so aria-labelledby on the field includes the label id.
    let hasLabel = false
    try {
      if (slots.default) {
        const probe = slots.default({
          isDisabled: props.isDisabled || false,
          isInvalid: !!props.isInvalid,
          isReadOnly: props.isReadOnly || false,
          isRequired: props.isRequired || false,
        })
        hasLabel = detectLabel(flatten(probe))
      }
    } catch {
      hasLabel = false
    }

    const fieldAria = useTextField(
      {
        ...textFieldAriaProps(
          props,
          attrs as Record<string, any>,
          validationBehavior,
          hasLabel,
          inputElementType,
        ),
        onChange: (value: string) => emit('change', value),
      } as any,
      inputRef as any,
    )

    // Intercept setting the input ref so we can determine what kind of element we have.
    // useTextField uses this to determine what props to include.
    const inputOrTextAreaRef = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
      inputRef.value = el
      if (el) {
        inputElementType.value = el instanceof HTMLTextAreaElement ? 'textarea' : 'input'
      }
    }

    const labelRef = ref<Element | null>(null)

    const groupCtx: Record<string, any> = {role: 'presentation'}
    Object.defineProperties(groupCtx, {
      isInvalid: {get: () => fieldAria.isInvalid, enumerable: true, configurable: true},
      isDisabled: {get: () => Boolean(props.isDisabled), enumerable: true, configurable: true},
    })
    provide(GroupContextKey, groupCtx)

    const inputCtx = liveCopy(fieldAria.inputProps as any)
    inputCtx.ref = inputOrTextAreaRef
    provide(InputContextKey, inputCtx)

    const textAreaCtx = liveCopy(fieldAria.inputProps as any)
    textAreaCtx.ref = inputOrTextAreaRef
    provide(TextAreaContextKey, textAreaCtx)

    const labelCtx = liveCopy(fieldAria.labelProps as any)
    labelCtx.ref = labelRef
    provide(LabelContextKey, labelCtx)

    provide(TextContextKey, {
      slots: {
        description: fieldAria.descriptionProps,
        errorMessage: fieldAria.errorMessageProps,
      },
    })

    const fieldErrorCtx = {
      get isInvalid() { return fieldAria.isInvalid },
      get validationErrors() { return fieldAria.validationErrors },
      get validationDetails() { return fieldAria.validationDetails },
    }
    provide(FieldErrorContextKey, fieldErrorCtx as any)

    return () => {
      const values: TextFieldRenderProps = {
        isDisabled: props.isDisabled || false,
        isInvalid: fieldAria.isInvalid,
        isReadOnly: props.isReadOnly || false,
        isRequired: props.isRequired || false,
      }
      const className =
        typeof (attrs as any).class === 'function' ? (attrs as any).class(values) : (attrs as any).class
      const style =
        typeof (attrs as any).style === 'function' ? (attrs as any).style(values) : (attrs as any).style

      const outerAttrs: Record<string, any> = {...attrs}
      delete outerAttrs.class
      delete outerAttrs.style

      return h(
        'div',
        mergeProps(outerAttrs, {
          slot: props.slot || undefined,
          class: className ?? 'react-aria-TextField',
          style,
          'data-invalid': values.isInvalid ? 'true' : undefined,
          'data-disabled': values.isDisabled ? 'true' : undefined,
          'data-readonly': values.isReadOnly ? 'true' : undefined,
          'data-required': values.isRequired ? 'true' : undefined,
        }),
        slots.default?.(values),
      )
    }
  },
})
