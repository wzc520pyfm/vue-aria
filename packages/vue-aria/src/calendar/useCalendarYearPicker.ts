/*
 * Port of `react-aria@3.53.1` `useCalendarYearPicker`
 * (`packages/react-aria/src/calendar/useCalendarYearPicker.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Returns a plain object with live getters.
 */

import {isSameYear, toCalendarDate, type CalendarDate} from '@internationalized/date'
import type {CalendarSelectionMode, CalendarState} from 'vue-stately/useCalendarState'
import type {RangeCalendarState} from 'vue-stately/useRangeCalendarState'
import type {Key} from 'vue-stately/useListState'
import {computed, toValue, type MaybeRefOrGetter} from 'vue'
import {useDateFormatter} from '../i18n/useDateFormatter'
import {useLocale} from '../i18n/I18nProvider'
import {defineLiveProps} from './utils'

export interface CalendarYearPickerFormatOptions {
  year?: 'numeric' | '2-digit'
  era?: 'long' | 'short' | 'narrow'
}

export interface CalendarYearPickerProps {
  /**
   * The number of years to display.
   *
   * @default 20
   */
  visibleYears?: MaybeRefOrGetter<number | undefined>
  /**
   * The format to display.
   */
  format?: MaybeRefOrGetter<CalendarYearPickerFormatOptions | undefined>
}

export interface CalendarYearPickerItem {
  id: number
  date: CalendarDate
  formatted: string
}

export interface CalendarYearPickerAria {
  'aria-label': string
  value: Key
  onChange: (key: Key | null) => void
  items: CalendarYearPickerItem[]
}

/**
 * Provides aria / items for a calendar year picker. Callers compose their own
 * Select / ListBox / native `<select>` — this hook does not render UI.
 */
export function useCalendarYearPicker(
  props: CalendarYearPickerProps,
  state: CalendarState<CalendarSelectionMode> | RangeCalendarState,
): CalendarYearPickerAria {
  const formatter = useDateFormatter(() => {
    const format = toValue(props.format)
    return {
      year: format?.year || 'numeric',
      era:
        format?.era ||
        (state.focusedDate.calendar.identifier === 'gregory' && state.focusedDate.era === 'BC'
          ? 'short'
          : undefined),
      calendar: state.focusedDate.calendar.identifier,
      timeZone: state.timeZone,
    }
  })

  const years = computed(() => {
    // Determine the minimum and maximum date. By default, show an equal number of years on each side of the current year.
    // However, this can be constrained by the calendar's minimum and maximum date.
    const visibleYears = toValue(props.visibleYears) || 20
    let minDate = state.focusedDate.subtract({years: Math.floor(visibleYears / 2)})
    let maxDate = state.focusedDate.add({years: Math.ceil(visibleYears / 2) - 1})
    if (state.maxValue && maxDate.compare(state.maxValue) > 0) {
      maxDate = toCalendarDate(state.maxValue)
      minDate = maxDate.subtract({years: visibleYears - 1})
    }

    if (state.minValue && minDate.compare(state.minValue) < 0) {
      minDate = toCalendarDate(state.minValue)
      maxDate = minDate.add({years: visibleYears - 1})
      if (state.maxValue && maxDate.compare(state.maxValue) > 0) {
        maxDate = toCalendarDate(state.maxValue)
      }
    }

    const items: CalendarYearPickerItem[] = []
    let date = minDate
    while (date.compare(maxDate) <= 0 || isSameYear(date, maxDate)) {
      const itemDate = date.compare(maxDate) > 0 ? maxDate : date
      items.push({
        // Use the index as the id so we can retrieve the full
        // date object from the list in onChange. We cannot only
        // store the year number, because in some calendars, such
        // as the Japanese, the era may also change.
        id: items.length,
        date: itemDate,
        formatted: formatter.format(itemDate.toDate(state.timeZone)),
      })

      date = date.add({years: 1})
    }
    return items
  })

  const value = computed(() => {
    const items = years.value
    for (let i = 0; i < items.length; i++) {
      if (isSameYear(items[i].date, state.focusedDate)) {
        return i
      }
    }
    return 0
  })

  const {locale} = useLocale()
  const ariaLabel = computed(
    () => new Intl.DisplayNames(locale, {type: 'dateTimeField'}).of('year')!,
  )

  return defineLiveProps(['aria-label', 'value', 'onChange', 'items'] as const, () => ({
    'aria-label': ariaLabel.value,
    value: value.value,
    onChange: (key: Key | null) => {
      if (key != null) {
        state.setFocusedDate(years.value[key as number].date)
      }
    },
    items: years.value,
  }))
}
