/*
 * Port of `react-aria-components@1.22.1` `FieldError`
 * (`packages/react-aria-components/src/FieldError.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Renders through Text with slot="errorMessage" so the
 * TextContext-provided errorMessage id is applied.
 */

import {defineComponent, h, inject, type InjectionKey, type PropType} from 'vue'
import {Text} from './Text'
import type {ValidationResult} from '../../vue-stately/src/form/useFormValidationState'

export interface FieldErrorRenderProps extends ValidationResult {}

export interface FieldErrorProps {
  /**
   * The HTML element type to render. Defaults to 'span'.
   * @default 'span'
   */
  elementType?: string
  slot?: string
  class?: any
  style?: any
}

// Symbol.for so root / FieldError / TextField entry bundles share one identity.
export const FieldErrorContextKey: InjectionKey<ValidationResult | null> = Symbol.for(
  'vue-aria-components.FieldErrorContext',
)
export {FieldErrorContextKey as FieldErrorContext}

function isEmptyChildren(value: any): boolean {
  if (value == null) return true
  if (typeof value === 'string') return value.length === 0
  if (Array.isArray(value)) return value.length === 0 || value.every(isEmptyChildren)
  return false
}

/**
 * A FieldError displays validation errors for a form field.
 */
export const FieldError = defineComponent({
  name: 'FieldError',
  inheritAttrs: false,
  props: {
    elementType: {type: String, default: undefined},
    slot: {type: String, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const validation = inject(FieldErrorContextKey, null)

    return () => {
      const v = validation
      if (!v || !v.isInvalid) {
        return null
      }

      const defaultChildren =
        v.validationErrors.length === 0 ? undefined : v.validationErrors.join(' ')
      const content = slots.default ? slots.default(v as FieldErrorRenderProps) : defaultChildren
      if (isEmptyChildren(content)) {
        return null
      }

      const className =
        typeof (attrs as any).class === 'function'
          ? (attrs as any).class(v)
          : (attrs as any).class
      const style =
        typeof (attrs as any).style === 'function'
          ? (attrs as any).style(v)
          : (attrs as any).style

      const outerAttrs: Record<string, any> = {...attrs}
      delete outerAttrs.class
      delete outerAttrs.style

      return h(
        Text as any,
        {
          ...outerAttrs,
          elementType: props.elementType,
          slot: 'errorMessage',
          class: className ?? 'react-aria-FieldError',
          style,
        },
        () => content,
      )
    }
  },
})
