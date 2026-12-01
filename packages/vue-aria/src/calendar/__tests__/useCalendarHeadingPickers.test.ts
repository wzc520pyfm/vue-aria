import {defineComponent, h, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import {CalendarDate, createCalendar} from '@internationalized/date'
import {useCalendarState} from 'vue-stately/useCalendarState'
import {useRangeCalendarState} from 'vue-stately/useRangeCalendarState'
import {useCalendarHeading} from '../useCalendarHeading'
import {useCalendarMonthPicker} from '../useCalendarMonthPicker'
import {useCalendarYearPicker} from '../useCalendarYearPicker'
import {
  useCalendarHeading as useCalendarHeadingFromCalendar,
  useCalendarMonthPicker as useCalendarMonthPickerFromCalendar,
  useCalendarYearPicker as useCalendarYearPickerFromCalendar,
} from 'vue-aria/useCalendar'
import {
  useCalendarHeading as useCalendarHeadingFromRange,
  useCalendarMonthPicker as useCalendarMonthPickerFromRange,
  useCalendarYearPicker as useCalendarYearPickerFromRange,
} from 'vue-aria/useRangeCalendar'
import {
  useCalendarHeading as useCalendarHeadingFromRoot,
  useCalendarMonthPicker as useCalendarMonthPickerFromRoot,
  useCalendarYearPicker as useCalendarYearPickerFromRoot,
} from 'vue-aria'

function calendarState(props: Record<string, any> = {}) {
  return useCalendarState({
    locale: 'en-US',
    // Wrap so Vue `toValue` does not invoke the factory as a zero-arg getter.
    createCalendar: () => createCalendar,
    ...props,
  } as any)
}

function rangeState(props: Record<string, any> = {}) {
  return useRangeCalendarState({
    locale: 'en-US',
    createCalendar: () => createCalendar,
    ...props,
  } as any)
}

describe('useCalendarHeading / month / year pickers', () => {
  it('exports the three hooks from root, useCalendar, and useRangeCalendar', () => {
    expect(useCalendarHeadingFromRoot).toBe(useCalendarHeading)
    expect(useCalendarMonthPickerFromRoot).toBe(useCalendarMonthPicker)
    expect(useCalendarYearPickerFromRoot).toBe(useCalendarYearPicker)
    expect(useCalendarHeadingFromCalendar).toBe(useCalendarHeading)
    expect(useCalendarMonthPickerFromCalendar).toBe(useCalendarMonthPicker)
    expect(useCalendarYearPickerFromCalendar).toBe(useCalendarYearPicker)
    expect(useCalendarHeadingFromRange).toBe(useCalendarHeading)
    expect(useCalendarMonthPickerFromRange).toBe(useCalendarMonthPicker)
    expect(useCalendarYearPickerFromRange).toBe(useCalendarYearPicker)
  })

  it('formats the heading for the visible month and supports offset', async () => {
    const seen = ref('')
    const offsetSeen = ref('')
    mount(
      defineComponent({
        setup() {
          const state = calendarState({
            defaultFocusedValue: new CalendarDate(2026, 4, 1),
          })
          const title = useCalendarHeading({}, state)
          const offsetTitle = useCalendarHeading({offset: {months: 1}}, state)
          return () => {
            seen.value = `${title}`
            offsetSeen.value = `${offsetTitle}`
            return h('div')
          }
        },
      }),
    )
    await nextTick()
    expect(seen.value).toBe('April 2026')
    expect(offsetSeen.value).toBe('May 2026')
  })

  it('formats a day/week visible range as a range title', async () => {
    const week = ref('')
    const days = ref('')
    mount(
      defineComponent({
        setup() {
          const weekState = calendarState({
            defaultFocusedValue: new CalendarDate(2026, 4, 1),
            visibleDuration: {weeks: 1},
          })
          const dayState = calendarState({
            defaultFocusedValue: new CalendarDate(2026, 4, 1),
            visibleDuration: {days: 2},
          })
          const weekTitle = useCalendarHeading({}, weekState)
          const dayTitle = useCalendarHeading({}, dayState)
          return () => {
            week.value = `${weekTitle}`
            days.value = `${dayTitle}`
            return h('div')
          }
        },
      }),
    )
    await nextTick()
    expect(week.value).toMatch(/March 29/)
    expect(week.value).toMatch(/April 4, 2026/)
    expect(days.value).toMatch(/April 1/)
    expect(days.value).toMatch(/2, 2026/)
  })

  it('lists months, labels with DisplayNames, and onChange focuses the month', async () => {
    let aria: ReturnType<typeof useCalendarMonthPicker> | null = null
    const stateRef = ref<ReturnType<typeof useCalendarState> | null>(null)
    mount(
      defineComponent({
        setup() {
          const state = calendarState({
            defaultFocusedValue: new CalendarDate(2026, 4, 1),
          })
          stateRef.value = state
          aria = useCalendarMonthPicker({}, state)
          return () => h('div')
        },
      }),
    )
    await nextTick()
    expect(aria!['aria-label']).toBe(
      new Intl.DisplayNames('en-US', {type: 'dateTimeField'}).of('month'),
    )
    expect(aria!.value).toBe(4)
    expect(aria!.items.map((i) => i.formatted)).toEqual([
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ])
    aria!.onChange(6)
    await nextTick()
    expect(stateRef.value!.focusedDate.month).toBe(6)
    expect(aria!.value).toBe(6)
  })

  it('builds a year window of 20, clamps by min/max, and onChange focuses the year', async () => {
    let aria: ReturnType<typeof useCalendarYearPicker> | null = null
    const stateRef = ref<ReturnType<typeof useCalendarState> | null>(null)
    mount(
      defineComponent({
        setup() {
          const state = calendarState({
            defaultFocusedValue: new CalendarDate(2026, 4, 1),
          })
          stateRef.value = state
          aria = useCalendarYearPicker({}, state)
          return () => h('div')
        },
      }),
    )
    await nextTick()
    expect(aria!['aria-label']).toBe(
      new Intl.DisplayNames('en-US', {type: 'dateTimeField'}).of('year'),
    )
    expect(aria!.items.map((i) => i.formatted)).toEqual(
      Array.from({length: 20}, (_, i) => String(i + 2016)),
    )
    expect(aria!.value).toBe(10)
    aria!.onChange(14)
    await nextTick()
    expect(stateRef.value!.focusedDate.year).toBe(2030)
    expect(aria!.value).toBe(10)
    expect(aria!.items.map((i) => i.formatted)).toEqual(
      Array.from({length: 20}, (_, i) => String(i + 2020)),
    )
  })

  it('clamps year items by minValue and maxValue and respects visibleYears', async () => {
    const cases: Array<{props: any; expected: string[]}> = [
      {
        props: {
          defaultFocusedValue: new CalendarDate(2026, 4, 1),
          maxValue: new CalendarDate(2026, 6, 30),
        },
        expected: Array.from({length: 20}, (_, i) => String(2026 - i)).reverse(),
      },
      {
        props: {
          defaultFocusedValue: new CalendarDate(2026, 4, 1),
          minValue: new CalendarDate(2020, 6, 30),
        },
        expected: Array.from({length: 20}, (_, i) => String(i + 2020)),
      },
      {
        props: {
          defaultFocusedValue: new CalendarDate(2026, 4, 1),
          minValue: new CalendarDate(2020, 6, 30),
          maxValue: new CalendarDate(2026, 6, 30),
        },
        expected: Array.from({length: 7}, (_, i) => String(i + 2020)),
      },
    ]

    for (const c of cases) {
      let aria: ReturnType<typeof useCalendarYearPicker> | null = null
      mount(
        defineComponent({
          setup() {
            const state = calendarState(c.props)
            aria = useCalendarYearPicker({}, state)
            return () => h('div')
          },
        }),
      )
      await nextTick()
      expect(aria!.items.map((i) => i.formatted)).toEqual(c.expected)
    }

    let oneYear: ReturnType<typeof useCalendarYearPicker> | null = null
    mount(
      defineComponent({
        setup() {
          const state = calendarState({
            defaultFocusedValue: new CalendarDate(2026, 6, 30),
          })
          oneYear = useCalendarYearPicker({visibleYears: 1}, state)
          return () => h('div')
        },
      }),
    )
    await nextTick()
    expect(oneYear!.items.map((i) => i.formatted)).toEqual(['2026'])
  })

  it('works against range calendar state', async () => {
    const title = ref('')
    let month: ReturnType<typeof useCalendarMonthPicker> | null = null
    let year: ReturnType<typeof useCalendarYearPicker> | null = null
    mount(
      defineComponent({
        setup() {
          const state = rangeState({
            defaultFocusedValue: new CalendarDate(2026, 4, 1),
          })
          const heading = useCalendarHeading({}, state)
          month = useCalendarMonthPicker({}, state)
          year = useCalendarYearPicker({}, state)
          return () => {
            title.value = `${heading}`
            return h('div')
          }
        },
      }),
    )
    await nextTick()
    expect(title.value).toBe('April 2026')
    expect(month!.value).toBe(4)
    expect(year!.items).toHaveLength(20)
    month!.onChange(8)
    await nextTick()
    expect(month!.value).toBe(8)
  })
})
