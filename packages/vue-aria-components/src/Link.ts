/*
 * Port of `react-aria-components@1.22.1` `Link`
 * (`packages/react-aria-components/src/Link.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Native href only — RouterProvider / client navigate are
 * omitted. Focus-visible uses the existing public `useFocusVisible` (no new
 * public `useFocusRing`).
 */

import {
  defineComponent,
  h,
  inject,
  ref,
  type InjectionKey,
  type PropType,
} from 'vue'
import {
  mergeProps,
  useFocusVisible,
  useHover,
  useLink,
  type HoverEvent,
  type PressEvent,
} from 'vue-aria'
import {
  assignRef,
  assignRefIfCurrent,
  bindDom,
  domFrom,
  localClassValue,
  mergeClassNames,
  mergeRenderStyle,
  pick,
  readAriaProp,
  readContextRef,
  readSlotContext,
} from './toolbarDom'

export interface LinkRenderProps {
  /**
   * Whether the link is the current item within a list.
   * @selector [data-current]
   */
  isCurrent: boolean
  /**
   * Whether the link is currently hovered with a mouse.
   * @selector [data-hovered]
   */
  isHovered: boolean
  /**
   * Whether the link is currently in a pressed state.
   * @selector [data-pressed]
   */
  isPressed: boolean
  /**
   * Whether the link is focused, either via a mouse or keyboard.
   * @selector [data-focused]
   */
  isFocused: boolean
  /**
   * Whether the link is keyboard focused.
   * @selector [data-focus-visible]
   */
  isFocusVisible: boolean
  /**
   * Whether the link is disabled.
   * @selector [data-disabled]
   */
  isDisabled: boolean
}

export interface LinkProps {
  href?: string
  target?: string
  rel?: string
  download?: string | boolean
  ping?: string
  referrerPolicy?: string
  isDisabled?: boolean
  autoFocus?: boolean
  excludeFromTabOrder?: boolean
  'aria-current'?: boolean | 'true' | 'false' | 'page' | 'step' | 'location' | 'date' | 'time'
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  id?: string
  slot?: string | null
  className?: string | ((values: LinkRenderProps & {defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: LinkRenderProps & {defaultStyle: Record<string, any>}) => any)
  onPress?: (event: PressEvent) => void
  onPressstart?: (event: PressEvent) => void
  onPressend?: (event: PressEvent) => void
  onPressup?: (event: PressEvent) => void
  onPresschange?: (isPressed: boolean) => void
  onClick?: (event: MouseEvent) => void
  onFocus?: (event: FocusEvent) => void
  onBlur?: (event: FocusEvent) => void
  onFocusChange?: (isFocused: boolean) => void
  onKeyDown?: (event: KeyboardEvent) => void
  onKeyUp?: (event: KeyboardEvent) => void
  onHoverstart?: (event: HoverEvent) => void
  onHoverend?: (event: HoverEvent) => void
  onHoverchange?: (isHovered: boolean) => void
}

export const LinkContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.LinkContext',
)
export {LinkContextKey as LinkContext}

const boolAttr = (v: unknown): string | undefined =>
  v === true || v === 'true' || v === '' ? 'true' : undefined

/**
 * A link allows a user to navigate to another page or resource within a web page
 * or application.
 */
export const Link = defineComponent({
  name: 'Link',
  inheritAttrs: false,
  props: {
    href: {type: String, default: undefined},
    target: {type: String, default: undefined},
    rel: {type: String, default: undefined},
    download: {type: [String, Boolean] as PropType<string | boolean | undefined>, default: undefined},
    ping: {type: String, default: undefined},
    referrerPolicy: {type: String, default: undefined},
    isDisabled: {type: Boolean, default: undefined},
    autoFocus: {type: Boolean, default: undefined},
    excludeFromTabOrder: {type: Boolean, default: undefined},
    'aria-current': {type: [String, Boolean] as PropType<any>, default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
    'aria-describedby': {type: String, default: undefined},
    'aria-details': {type: String, default: undefined},
    id: {type: String, default: undefined},
    slot: {type: [String, null] as PropType<string | null | undefined>, default: undefined},
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
  },
  emits: {
    press: (_event: PressEvent) => true,
    pressstart: (_event: PressEvent) => true,
    pressend: (_event: PressEvent) => true,
    pressup: (_event: PressEvent) => true,
    presschange: (_isPressed: boolean) => true,
    click: (_event: MouseEvent) => true,
    focus: (_event: FocusEvent) => true,
    blur: (_event: FocusEvent) => true,
    focuschange: (_isFocused: boolean) => true,
    keydown: (_event: KeyboardEvent) => true,
    keyup: (_event: KeyboardEvent) => true,
    hoverstart: (_event: HoverEvent) => true,
    hoverend: (_event: HoverEvent) => true,
    hoverchange: (_isHovered: boolean) => true,
  },
  setup(props, {slots, emit, attrs}) {
    const ctxSource = inject(LinkContextKey, null)
    const resolved = () =>
      readSlotContext(ctxSource, props.slot ?? ((attrs as any).slot as string | undefined))

    const pickLocal = <T,>(key: string): T | undefined =>
      pick((props as any)[key] as T | undefined, resolved(), key)

    const internalRef = ref<HTMLElement | null>(null)
    let currentEl: HTMLElement | null = null

    const isDisabled = () => {
      const local = pickLocal<boolean | undefined>('isDisabled')
      return Boolean(local)
    }

    const elementType = () => {
      const href = pickLocal<string | undefined>('href')
      return href && !isDisabled() ? 'a' : 'span'
    }

    const {linkProps, isPressed} = useLink(
      {
        href: () => pickLocal('href'),
        target: () => pickLocal('target'),
        rel: () => pickLocal('rel'),
        download: () => pickLocal('download'),
        ping: () => pickLocal('ping'),
        referrerPolicy: () => pickLocal('referrerPolicy'),
        isDisabled,
        elementType,
        autoFocus: () => pickLocal('autoFocus'),
        excludeFromTabOrder: () => pickLocal('excludeFromTabOrder'),
        'aria-current': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-current') as any,
        'aria-label': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-label') as any,
        'aria-labelledby': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-labelledby') as any,
        'aria-describedby': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-describedby') as any,
        'aria-details': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-details') as any,
        id: () => pickLocal('id'),
        onPress: (event) => {
          emit('press', event)
          resolved()?.onPress?.(event)
        },
        onPressStart: (event) => {
          emit('pressstart', event)
          resolved()?.onPressStart?.(event)
        },
        onPressEnd: (event) => {
          emit('pressend', event)
          resolved()?.onPressEnd?.(event)
        },
        onPressUp: (event) => {
          emit('pressup', event)
          resolved()?.onPressUp?.(event)
        },
        onPressChange: (pressed) => {
          emit('presschange', pressed)
          resolved()?.onPressChange?.(pressed)
        },
        onClick: (event) => {
          emit('click', event)
          resolved()?.onClick?.(event)
        },
        onFocus: (event) => {
          emit('focus', event)
          resolved()?.onFocus?.(event)
        },
        onBlur: (event) => {
          emit('blur', event)
          resolved()?.onBlur?.(event)
        },
        onFocusChange: (focused) => {
          emit('focuschange', focused)
          resolved()?.onFocusChange?.(focused)
        },
        onKeyDown: (event) => {
          emit('keydown', event)
          resolved()?.onKeyDown?.(event)
        },
        onKeyUp: (event) => {
          emit('keyup', event)
          resolved()?.onKeyUp?.(event)
        },
      },
      internalRef,
    )

    const {hoverProps, isHovered} = useHover({
      isDisabled,
      onHoverStart: (event) => {
        emit('hoverstart', event)
        resolved()?.onHoverStart?.(event)
      },
      onHoverEnd: (event) => {
        emit('hoverend', event)
        resolved()?.onHoverEnd?.(event)
      },
      onHoverChange: (hovered) => {
        emit('hoverchange', hovered)
        resolved()?.onHoverChange?.(hovered)
      },
    })

    const {isFocused, isFocusVisible, focusProps} = useFocusVisible({isDisabled})

    return () => {
      const ctx = resolved()
      const ariaCurrent = readAriaProp(
        props as any,
        attrs as any,
        ctx,
        'aria-current',
      )
      const values: LinkRenderProps = {
        isCurrent: !!ariaCurrent,
        isDisabled: isDisabled(),
        isPressed: isPressed.value,
        isHovered: isHovered.value,
        isFocused: isFocused.value,
        isFocusVisible: isFocusVisible.value,
      }
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as Record<string, any>),
        values,
        'react-aria-Link',
      )
      const style = mergeRenderStyle(
        ctx?.style,
        props.style ?? (attrs as any).style,
        {...values, defaultStyle: {}} as unknown as Record<string, unknown>,
      )

      const ctxRef = readContextRef(ctx)
      const attrsDom = domFrom(attrs as Record<string, any>)
      delete attrsDom.onClick
      delete attrsDom.onclick

      const tag = elementType()
      return h(
        tag,
        bindDom(
          mergeProps(
            domFrom(ctx),
            attrsDom,
            linkProps,
            hoverProps as any,
            focusProps as any,
            {
              ref: (el: any) => {
                const node = (el as HTMLElement | null) ?? null
                internalRef.value = node
                assignRefIfCurrent(ctxRef, node, currentEl)
                assignRef((attrs as any).ref, node)
                currentEl = node
              },
              slot: props.slot || undefined,
              class: className ?? 'react-aria-Link',
              style,
              // Ensure aria-current is present as a DOM attribute (Vue may not
              // always surface hyphenated ARIA from the hook prop bag alone).
              'aria-current': ariaCurrent || undefined,
              'data-focused': boolAttr(values.isFocused),
              'data-hovered': boolAttr(values.isHovered),
              'data-pressed': boolAttr(values.isPressed),
              'data-focus-visible': boolAttr(values.isFocusVisible),
              'data-current': boolAttr(values.isCurrent),
              'data-disabled': boolAttr(values.isDisabled),
            },
          ),
        ),
        slots.default?.(values),
      )
    }
  },
})
