/*
 * Port of `react-aria-components@1.22.1` `ColorSwatchPicker`
 * (`packages/react-aria-components/src/ColorSwatchPicker.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Composes existing ListBox / ListBoxItem — does not
 * change ListBox source. Marker ColorSwatchPickerItem children are read for
 * color props, then rendered through ListBox's items API as ListBoxItem
 * (plain slot children named ColorSwatchPickerItem are not ListBoxItems, so
 * the collection walker would miss them).
 */

import {
  defineComponent,
  Fragment,
  h,
  inject,
  isVNode,
  provide,
  type InjectionKey,
  type PropType,
  type VNode,
  type VNodeChild,
} from 'vue'
import {useLocalizedStringFormatter} from 'vue-aria/useLocalizedStringFormatter'
import {useLocale} from 'vue-aria/I18nProvider'
import {parseColor, type Color} from 'vue-stately/Color'
import {useColorPickerState} from 'vue-stately/useColorPickerState'
import type {Selection} from 'vue-stately/useMultipleSelectionState'
import {ListBox} from './ListBox'
import {ListBoxItem} from './ListBoxItem'
import {ListBoxContextKey} from './context'
import {ColorSwatchContextKey} from './ColorSwatch'
import colorSwatchPickerStrings from './colorSwatchPickerStrings'
import {
  localClassValue,
  mergeClassNames,
  pick,
  readAriaProp,
  readSlotContext,
} from './toolbarDom'

export interface ColorSwatchPickerRenderProps {
  isEmpty?: boolean
  isFocused?: boolean
  isFocusVisible?: boolean
  state?: unknown
}

export interface ColorSwatchPickerProps {
  value?: string | Color
  defaultValue?: string | Color
  onChange?: (value: Color) => void
  layout?: 'grid' | 'stack'
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  slot?: string
  className?: string | ((values: ColorSwatchPickerRenderProps) => string)
  style?: any
}

export const ColorSwatchPickerContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.ColorSwatchPickerContext',
)
export {ColorSwatchPickerContextKey as ColorSwatchPickerContext}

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

function resolveSlotChildren(vnode: VNode): VNodeChild {
  const children = vnode.children
  if (typeof children === 'object' && children && !Array.isArray(children) && 'default' in (children as any)) {
    return (children as any).default?.()
  }
  return children as VNodeChild
}

interface SwatchItem {
  key: string
  color: Color
  isDisabled?: boolean
  className?: unknown
  style?: unknown
  ariaLabel?: string
  children: VNodeChild
}

/**
 * A ColorSwatchPicker displays a list of color swatches and allows a user to select one of them.
 */
export const ColorSwatchPicker = defineComponent({
  name: 'ColorSwatchPicker',
  inheritAttrs: false,
  props: {
    value: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    defaultValue: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    layout: {type: String as PropType<'grid' | 'stack' | undefined>, default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
    'aria-describedby': {type: String, default: undefined},
    'aria-details': {type: String, default: undefined},
    slot: {type: String, default: undefined},
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
  },
  emits: ['change'],
  setup(props, {slots, attrs, emit}) {
    const ctxSource = inject(ColorSwatchPickerContextKey, null)
    const resolved = () =>
      readSlotContext(ctxSource, props.slot ?? ((attrs as any).slot as string | undefined))
    const formatter = useLocalizedStringFormatter(
      colorSwatchPickerStrings as any,
      'react-aria-components',
    )
    const locale = useLocale()
    const colorMap = new Map<string, Color>()

    const pickLocal = <T,>(key: string): T | undefined =>
      pick((props as any)[key] as T | undefined, resolved(), key)

    const state = useColorPickerState({
      value: () => pickLocal('value'),
      defaultValue: () => pickLocal('defaultValue'),
      onChange: (color) => {
        resolved()?.onChange?.(color)
        emit('change', color)
      },
    })

    // Live ListBoxContext so hyphenated aria keys survive Vue prop camelization
    // on the ListBox vnode (ListBox reads injectedCtx['aria-label']).
    const listBoxCtx: Record<string, any> = {
      selectionMode: 'single',
      disallowEmptySelection: true,
    }
    Object.defineProperty(listBoxCtx, 'aria-label', {
      get: () => {
        const labelledBy = readAriaProp(
          props as any,
          attrs as any,
          resolved(),
          'aria-labelledby',
        )
        if (labelledBy) return undefined
        return (
          (readAriaProp(props as any, attrs as any, resolved(), 'aria-label') as
            | string
            | undefined) || formatter.format('colorSwatchPicker')
        )
      },
      enumerable: true,
      configurable: true,
    })
    Object.defineProperty(listBoxCtx, 'aria-labelledby', {
      get: () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-labelledby'),
      enumerable: true,
      configurable: true,
    })
    Object.defineProperty(listBoxCtx, 'aria-describedby', {
      get: () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-describedby'),
      enumerable: true,
      configurable: true,
    })
    Object.defineProperty(listBoxCtx, 'layout', {
      get: () => pickLocal('layout') || 'grid',
      enumerable: true,
      configurable: true,
    })
    provide(ListBoxContextKey, listBoxCtx)

    return () => {
      const ctx = resolved()
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as Record<string, any>),
        {},
        'react-aria-ColorSwatchPicker',
      )

      const markers = flatten(slots.default?.() as VNodeChild)
      const items: SwatchItem[] = []
      colorMap.clear()
      for (const vnode of markers) {
        if (componentName(vnode) !== 'ColorSwatchPickerItem') continue
        const p = vnode.props || {}
        const raw = p.color || '#0000'
        const color = typeof raw === 'string' ? parseColor(raw) : (raw as Color)
        const key = color.toString('hexa')
        colorMap.set(key, color)
        items.push({
          key,
          color,
          isDisabled: p.isDisabled,
          className: p.className ?? p.class,
          style: p.style,
          ariaLabel: p['aria-label'] ?? p.ariaLabel,
          children: resolveSlotChildren(vnode),
        })
      }

      const selectedKey = state.color.toString('hexa')
      return h(
        ListBox as any,
        {
          class: className ?? 'react-aria-ColorSwatchPicker',
          style: props.style ?? (attrs as any).style ?? ctx?.style,
          layout: pickLocal('layout') || 'grid',
          selectionMode: 'single',
          selectedKeys: new Set([selectedKey]),
          disallowEmptySelection: true,
          items,
          onSelectionchange: (keys: Selection) => {
            if (keys !== 'all') {
              const first = [...keys][0]
              if (first != null) {
                const color = colorMap.get(String(first))
                if (color) state.setColor(color)
              }
            }
          },
        },
        {
          default: (slotProps: {item?: SwatchItem}) => {
            const item = slotProps?.item
            if (!item) return null
            const values: ColorSwatchPickerItemRenderProps = {
              color: item.color,
              isDisabled: Boolean(item.isDisabled),
            }
            const itemClass =
              typeof item.className === 'function'
                ? item.className(values)
                : item.className ?? 'react-aria-ColorSwatchPickerItem'
            const itemStyle =
              typeof item.style === 'function' ? item.style(values) : item.style
            return h(
              ColorSwatchPickerItemRenderer,
              {
                color: item.color,
                colorKey: item.key,
                textValue: item.color.getColorName(locale.locale),
                isDisabled: item.isDisabled,
                className: itemClass,
                style: itemStyle,
                ariaLabel: item.ariaLabel,
              },
              () => item.children,
            )
          },
        },
      )
    }
  },
})

const ColorSwatchPickerItemRenderer = defineComponent({
  name: 'ColorSwatchPickerItemRenderer',
  inheritAttrs: false,
  props: {
    color: {type: null as unknown as PropType<Color>, required: true},
    colorKey: {type: String, required: true},
    textValue: {type: String, required: true},
    isDisabled: {type: Boolean, default: undefined},
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
    ariaLabel: {type: String, default: undefined},
  },
  setup(props, {slots}) {
    const swatchCtx: Record<string, any> = {}
    Object.defineProperty(swatchCtx, 'color', {
      get: () => props.color,
      enumerable: true,
      configurable: true,
    })
    provide(ColorSwatchContextKey, swatchCtx)
    return () =>
      h(
        ListBoxItem as any,
        {
          id: props.colorKey,
          textValue: props.textValue,
          isDisabled: props.isDisabled,
          class: props.className ?? 'react-aria-ColorSwatchPickerItem',
          style: props.style,
          'aria-label': props.ariaLabel,
        },
        () => slots.default?.(),
      )
  },
})

export interface ColorSwatchPickerItemRenderProps {
  color: Color
  isSelected?: boolean
  isDisabled?: boolean
  isFocused?: boolean
  isFocusVisible?: boolean
  isHovered?: boolean
  isPressed?: boolean
}

export interface ColorSwatchPickerItemProps {
  color: string | Color
  isDisabled?: boolean
  className?: string | ((values: ColorSwatchPickerItemRenderProps) => string)
  style?: any
  'aria-label'?: string
}

/**
 * Declarative marker for a swatch in ColorSwatchPicker. ColorSwatchPicker reads
 * these children and renders them through ListBoxItem; this component is not
 * mounted inside the ListBox collection walk.
 */
export const ColorSwatchPickerItem = defineComponent({
  name: 'ColorSwatchPickerItem',
  inheritAttrs: false,
  props: {
    color: {type: null as unknown as PropType<string | Color>, required: true},
    isDisabled: {type: Boolean, default: undefined},
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
    'aria-label': {type: String, default: undefined},
  },
  setup(props, {slots}) {
    // Marker only — ColorSwatchPicker consumes the vnode. If mounted alone,
    // still render children so misuse is visible.
    return () => slots.default?.({color: typeof props.color === 'string' ? parseColor(props.color) : props.color})
  },
})
