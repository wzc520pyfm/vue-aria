/*
 * Port of `react-aria-components@1.22.1` `Form`
 * (`packages/react-aria-components/src/Form.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Provides live FormContext and the private
 * FormValidationContext used by useFormValidationState.
 */

import {defineComponent, h, provide, type InjectionKey, type PropType} from 'vue'
import {
  FormValidationContextKey,
  type FormValidationContextValue,
  type ValidationErrors,
} from '../../vue-stately/src/form/useFormValidationState'

export interface FormProps {
  /**
   * Validation errors returned by a server.
   */
  validationErrors?: ValidationErrors
  /**
   * Whether to use native HTML form validation to prevent form submission
   * when a field value is missing or invalid, or mark fields as required
   * or invalid via ARIA.
   * @default 'native'
   */
  validationBehavior?: 'aria' | 'native'
  slot?: string
  class?: any
  style?: any
}

export interface FormContextValue {
  /** Resolved validation behavior. Live getter. */
  readonly validationBehavior: 'aria' | 'native'
  /** Live validation errors prop. */
  readonly validationErrors?: ValidationErrors
}

// Symbol.for so root / Form / TextField entry bundles share one identity.
export const FormContextKey: InjectionKey<FormContextValue | null> = Symbol.for(
  'vue-aria-components.FormContext',
)
export {FormContextKey as FormContext}

const EMPTY_ERRORS: ValidationErrors = {}

/**
 * A form is a group of inputs that allows users to submit data to a server,
 * with support for providing field validation errors.
 */
export const Form = defineComponent({
  name: 'Form',
  inheritAttrs: false,
  props: {
    validationErrors: {type: Object as PropType<ValidationErrors>, default: undefined},
    validationBehavior: {type: String as PropType<'aria' | 'native'>, default: undefined},
    slot: {type: String, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const formCtx: FormContextValue = Object.create(null)
    Object.defineProperties(formCtx, {
      validationBehavior: {
        get: () => props.validationBehavior ?? 'native',
        enumerable: true,
        configurable: true,
      },
      validationErrors: {
        get: () => props.validationErrors,
        enumerable: true,
        configurable: true,
      },
    })
    provide(FormContextKey, formCtx)

    const formValidationCtx: FormValidationContextValue = Object.create(null)
    Object.defineProperties(formValidationCtx, {
      validationErrors: {
        get: () => props.validationErrors ?? EMPTY_ERRORS,
        enumerable: true,
        configurable: true,
      },
    })
    provide(FormValidationContextKey, formValidationCtx)

    return () => {
      const validationBehavior = props.validationBehavior ?? 'native'
      const className =
        typeof (attrs as any).class === 'function'
          ? (attrs as any).class(undefined)
          : (attrs as any).class
      const style =
        typeof (attrs as any).style === 'function'
          ? (attrs as any).style(undefined)
          : (attrs as any).style

      const outerAttrs: Record<string, any> = {...attrs}
      delete outerAttrs.class
      delete outerAttrs.style

      return h(
        'form',
        {
          ...outerAttrs,
          novalidate: validationBehavior !== 'native' ? true : undefined,
          slot: props.slot || undefined,
          class: className ?? 'react-aria-Form',
          style,
        },
        slots.default?.(),
      )
    }
  },
})
