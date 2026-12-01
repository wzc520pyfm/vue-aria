/*
 * Port of `react-aria@3.53.1` `useCalendarMonthPicker`
 * (`packages/react-aria/src/calendar/useCalendarMonthPicker.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Returns a plain object with live getters.
 */

import type {CalendarDate} from '@internationalized/date'
import type {CalendarSelectionMode, CalendarState} from 'vue-stately/useCalendarState'
import type {RangeCalendarState} from 'vue-stately/useRangeCalendarState'
import type {Key} from 'vue-stately/useListState'
import {computed, toValue, type MaybeRefOrGetter} from 'vue'
import {useDateFormatter} from '../i18n/useDateFormatter'
import {useLocale} from '../i18n/I18nProvider'
import {defineLiveProps} from './utils'

export interface CalendarMonthPickerProps {
  /**
   * The format of the month.
   */
  format?: MaybeRefOrGetter<'numeric' | '2-digit' | 'long' | 'short' | 'narrow' | undefined>
}

export interface CalendarMonthPickerItem {
  id: number
  date: CalendarDate
  formatted: string
}

export interface CalendarMonthPickerAria {
  'aria-label': string
  value: Key
  onChange: (key: Key | null) => void
  items: CalendarMonthPickerItem[]
}

/**
 * Provides aria / items for a calendar month picker. Callers compose their own
 * Select / ListBox / native `<select>` — this hook does not render UI.
 */
export function useCalendarMonthPicker(
  props: CalendarMonthPickerProps,
  state: CalendarState<CalendarSelectionMode> | RangeCalendarState,
): CalendarMonthPickerAria {
  const formatter = useDateFormatter(() => ({
    month: toValue(props.format) || 'short',
    calendar: state.focusedDate.calendar.identifier,
    timeZone: state.timeZone,
  }))

  const months = computed(() => {
    // Format the name of each month in the year according to the
    // current locale and calendar system. Note that in some calendar
    // systems, such as the Hebrew, the number of months may differ
    // between years.
    const items: CalendarMonthPickerItem[] = []
    const numMonths = state.focusedDate.calendar.getMonthsInYear(state.focusedDate)
    for (let i = 1; i <= numMonths; i++) {
      const date = state.focusedDate.set({month: i})
      // Calendars like the 4-5-4 fiscal calendar use getFormattableMonth to map
      // their internal month back to the Gregorian month that should be displayed.
      const displayDate = date.calendar.getFormattableMonth
        ? date.calendar.getFormattableMonth(date)
        : date
      items.push({
        id: i,
        date,
        formatted: formatter.format(displayDate.toDate(state.timeZone)),
      })
    }
    return items
  })

  const {locale} = useLocale()
  const ariaLabel = computed(
    () => new Intl.DisplayNames(locale, {type: 'dateTimeField'}).of('month')!,
  )

  return defineLiveProps(['aria-label', 'value', 'onChange', 'items'] as const, () => ({
    'aria-label': ariaLabel.value,
    value: state.focusedDate.month,
    onChange: (key: Key | null) => {
      if (key != null) {
        state.setFocusedDate(months.value[Number(key) - 1].date)
      }
    },
    items: months.value,
  }))
}
