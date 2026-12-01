/*
 * Port of `react-aria-components@1.22.1` `ColorPicker`
 * (`packages/react-aria-components/src/ColorPicker.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Syncs color / onChange / onChangeEnd across children via
 * contexts with live getters. No DOM wrapper — children only.
 */

import {
  defineComponent,
  inject,
  provide,
  type InjectionKey,
  type PropType,
} from 'vue'
import type {Color} from 'vue-stately/Color'
import {
  useColorPickerState,
  type ColorPickerState,
} from 'vue-stately/useColorPickerState'
import {ColorAreaContextKey} from './ColorArea'
import {ColorFieldContextKey} from './ColorField'
import {ColorSliderContextKey} from './ColorSlider'
import {ColorSwatchContextKey} from './ColorSwatch'
import {ColorSwatchPickerContextKey} from './ColorSwatchPicker'
import {ColorWheelContextKey} from './ColorWheel'
import {pick, readSlotContext} from './toolbarDom'

export interface ColorPickerRenderProps {
  /** The currently selected color. */
  color: Color
}

export interface ColorPickerProps {
  value?: string | Color
  defaultValue?: string | Color
  onChange?: (value: Color) => void
  slot?: string
}

export const ColorPickerContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.ColorPickerContext',
)
export {ColorPickerContextKey as ColorPickerContext}

export const ColorPickerStateContextKey: InjectionKey<ColorPickerState | null> = Symbol.for(
  'vue-aria-components.ColorPickerStateContext',
)
export {ColorPickerStateContextKey as ColorPickerStateContext}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * A ColorPicker synchronizes a color value between multiple Vue Aria color components.
 * It simplifies building color pickers with customizable layouts via composition.
 */
export const ColorPicker = defineComponent({
  name: 'ColorPicker',
  inheritAttrs: false,
  props: {
    value: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    defaultValue: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    slot: {type: String, default: undefined},
  },
  emits: ['change'],
  setup(props, {slots, attrs, emit}) {
    const ctxSource = inject(ColorPickerContextKey, null)
    const resolved = () =>
      readSlotContext(ctxSource, props.slot ?? ((attrs as any).slot as string | undefined))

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

    const setColor = (color: Color | null) => state.setColor(color)

    function syncValueCtx(): Record<string, any> {
      const ctx: Record<string, any> = {}
      defineLive(ctx, 'value', () => state.color)
      ctx.onChange = setColor
      ctx.onChangeEnd = setColor
      return ctx
    }

    const sliderCtx = syncValueCtx()
    const areaCtx = syncValueCtx()
    const wheelCtx = syncValueCtx()
    const fieldCtx = syncValueCtx()
    const swatchPickerCtx = syncValueCtx()
    const swatchCtx: Record<string, any> = {}
    defineLive(swatchCtx, 'color', () => state.color)

    provide(ColorPickerStateContextKey, state)
    provide(ColorSliderContextKey, sliderCtx)
    provide(ColorAreaContextKey, areaCtx)
    provide(ColorWheelContextKey, wheelCtx)
    provide(ColorFieldContextKey, fieldCtx)
    provide(ColorSwatchContextKey, swatchCtx)
    provide(ColorSwatchPickerContextKey, swatchPickerCtx)

    return () => {
      const values: ColorPickerRenderProps = {color: state.color}
      return slots.default?.(values)
    }
  },
})
