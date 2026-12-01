/*
 * Port of `react-aria-components@1.22.1` `ColorSwatch`
 * (`packages/react-aria-components/src/ColorSwatch.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue.
 */

import {
  defineComponent,
  h,
  inject,
  type InjectionKey,
  type PropType,
} from 'vue'
import {mergeProps} from 'vue-aria'
import {useColorSwatch} from 'vue-aria/useColorSwatch'
import type {Color} from 'vue-stately/Color'
import {
  assignRef,
  bindDom,
  domFrom,
  localClassValue,
  mergeClassNames,
  mergeRenderStyle,
  pick,
  readAriaProp,
  readSlotContext,
} from './toolbarDom'

export interface ColorSwatchRenderProps {
  /** The color of the swatch. */
  color: Color
}

export interface ColorSwatchProps {
  color?: string | Color
  colorName?: string
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  slot?: string
  className?: string | ((values: ColorSwatchRenderProps) => string)
  style?: any
}

export const ColorSwatchContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.ColorSwatchContext',
)
export {ColorSwatchContextKey as ColorSwatchContext}

function layerStyle(base: Record<string, unknown>, extra: unknown) {
  if (extra == null || extra === '') return base
  if (typeof extra === 'string') return [base, extra]
  if (Array.isArray(extra)) return [base, ...extra]
  if (extra && typeof extra === 'object') return {...base, ...(extra as object)}
  return [base, extra]
}

/**
 * A ColorSwatch displays a preview of a selected color.
 */
export const ColorSwatch = defineComponent({
  name: 'ColorSwatch',
  inheritAttrs: false,
  props: {
    color: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    colorName: {type: String, default: undefined},
    id: {type: String, default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
    'aria-describedby': {type: String, default: undefined},
    'aria-details': {type: String, default: undefined},
    slot: {type: String, default: undefined},
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const ctxSource = inject(ColorSwatchContextKey, null)
    const resolved = () =>
      readSlotContext(ctxSource, props.slot ?? ((attrs as any).slot as string | undefined))

    const pickLocal = <T,>(key: string): T | undefined =>
      pick((props as any)[key] as T | undefined, resolved(), key)

    const aria = useColorSwatch({
      color: () => pickLocal('color'),
      colorName: () => pickLocal('colorName'),
      id: () => pickLocal('id'),
      'aria-label': () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-label') as any,
      'aria-labelledby': () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-labelledby') as any,
      'aria-describedby': () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-describedby') as any,
      'aria-details': () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-details') as any,
    })

    return () => {
      const values: ColorSwatchRenderProps = {color: aria.color}
      const ctx = resolved()
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as Record<string, any>),
        values,
        'react-aria-ColorSwatch',
      )
      const defaultStyle = {...(aria.colorSwatchProps.style ?? {})}
      const userStyle = mergeRenderStyle(
        ctx?.style,
        props.style ?? (attrs as any).style,
        {...values, defaultStyle} as unknown as Record<string, unknown>,
      )
      return h(
        'div',
        bindDom(
          mergeProps(
            domFrom(ctx),
            domFrom(attrs as Record<string, any>),
            aria.colorSwatchProps,
            {
              ref: (el: Element | null) => {
                assignRef(ctx?.ref, el)
                assignRef((attrs as any).ref, el)
              },
              slot: props.slot || undefined,
              class: className ?? 'react-aria-ColorSwatch',
              style: layerStyle(defaultStyle, userStyle),
            },
          ),
        ),
        slots.default?.(values),
      )
    }
  },
})
