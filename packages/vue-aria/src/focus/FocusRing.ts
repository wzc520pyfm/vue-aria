/*
 * Port of `react-aria@3.53.1` `FocusRing`
 * (`packages/react-aria/src/focus/FocusRing.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Uses the default slot + `mergeProps` (no React.cloneElement,
 * no clsx).
 */

import {
  cloneVNode,
  defineComponent,
  isVNode,
  type PropType,
  type VNode,
} from 'vue'
import {mergeProps} from '../utils/mergeProps'
import {useFocusRing} from './useFocusRing'

export interface FocusRingProps {
  /** CSS class to apply when the element is focused. */
  focusClass?: string
  /** CSS class to apply when the element has keyboard focus. */
  focusRingClass?: string
  /**
   * Whether to show the focus ring when something
   * inside the container element has focus (true), or
   * only if the container itself has focus (false).
   *
   * @default false
   */
  within?: boolean
  /** Whether the element is a text input. */
  isTextInput?: boolean
  /** Whether the element will be auto focused. */
  autoFocus?: boolean
}

/**
 * A utility component that applies a CSS class when an element has keyboard
 * focus. Focus rings are visible only when the user is interacting with a
 * keyboard, not with a mouse, touch, or other input methods.
 */
export const FocusRing = defineComponent({
  name: 'FocusRing',
  inheritAttrs: false,
  props: {
    focusClass: {type: String as PropType<string | undefined>, default: undefined},
    focusRingClass: {type: String as PropType<string | undefined>, default: undefined},
    within: {type: Boolean, default: false},
    isTextInput: {type: Boolean, default: false},
    autoFocus: {type: Boolean, default: false},
  },
  setup(props, {slots}) {
    const {isFocused, isFocusVisible, focusProps} = useFocusRing(props)

    return () => {
      const children = slots.default?.() ?? []
      const child = children.find((node): node is VNode => isVNode(node))
      if (!child) {
        return children
      }

      const classNames: Array<string | false | undefined> = [
        (child.props as {class?: string} | null)?.class as string | undefined,
        isFocused.value ? props.focusClass : undefined,
        isFocusVisible.value ? props.focusRingClass : undefined,
      ]
      const className = classNames.filter(Boolean).join(' ') || undefined

      return cloneVNode(
        child,
        mergeProps(focusProps, {
          class: className,
        }),
      )
    }
  },
})
