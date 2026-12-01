/*
 * Port of `react-aria@3.53.1` `useCalendarHeading`
 * (`packages/react-aria/src/calendar/useCalendarHeading.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Returns a live string (read inside a render function).
 */

import type {DateDuration} from '@internationalized/date'
import type {CalendarSelectionMode, CalendarState} from 'vue-stately/useCalendarState'
import type {RangeCalendarState} from 'vue-stately/useRangeCalendarState'
import {computed, toValue, type MaybeRefOrGetter} from 'vue'
import {useDateFormatter} from '../i18n/useDateFormatter'

export interface CalendarHeadingFormatOptions {
  day?: 'numeric' | '2-digit'
  month?: 'numeric' | '2-digit' | 'long' | 'short' | 'narrow'
  year?: 'numeric' | '2-digit'
  era?: 'long' | 'short' | 'narrow'
}

export interface CalendarHeadingProps {
  /**
   * The number of months from the start of the visible range to display.
   *
   * @default 0
   */
  offset?: MaybeRefOrGetter<DateDuration | undefined>
  /**
   * The format of the month heading.
   */
  format?: MaybeRefOrGetter<CalendarHeadingFormatOptions | undefined>
}

/**
 * Formats the visible calendar title for the given state. The returned string
 * is live — read it inside a render function / computed so updates track
 * `visibleRange`, `offset`, and `format`.
 */
export function useCalendarHeading(
  props: CalendarHeadingProps,
  state: CalendarState<CalendarSelectionMode> | RangeCalendarState,
): string {
  const startDate = computed(() => {
    let currentMonth = state.visibleRange.start
    const offset = toValue(props.offset)
    if (offset) {
      currentMonth = currentMonth.add(offset)
    }
    return currentMonth
  })

  const isDays = computed(
    () => Boolean(state.visibleDuration.days || state.visibleDuration.weeks),
  )

  const formatter = useDateFormatter(() => {
    const format = toValue(props.format)
    const start = startDate.value
    // Match official operator precedence (era ternary binds looser than `||`).
    const era =
      format?.era ||
      (start && start.calendar.identifier === 'gregory' && start.era === 'BC')
        ? 'short'
        : undefined
    return {
      day: format?.day || (isDays.value ? 'numeric' : undefined),
      month: format?.month || 'long',
      year: format?.year || 'numeric',
      era,
      calendar: state.visibleRange?.start.calendar.identifier,
      timeZone: state.timeZone,
    }
  })

  const formatted = computed(() => {
    if (isDays.value) {
      return formatter.formatRange(
        startDate.value.toDate(state.timeZone),
        state.visibleRange.end.toDate(state.timeZone),
      )
    }

    // Custom calendars like the 4-5-4 fiscal calendar use getFormattableMonth to map
    // their internal month back to the Gregorian month that should be displayed.
    const displayDate = startDate.value.calendar.getFormattableMonth
      ? startDate.value.calendar.getFormattableMonth(startDate.value)
      : startDate.value
    return formatter.format(displayDate.toDate(state.timeZone))
  })

  // Official returns a plain string each render; Vue consumers read this live
  // value inside a render function (string coercion / `${title}`).
  const live = {
    toString: () => formatted.value,
    valueOf: () => formatted.value,
    [Symbol.toPrimitive]: () => formatted.value,
  }
  return live as unknown as string
}
