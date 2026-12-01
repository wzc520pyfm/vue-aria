import {defineComponent, h, nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it} from 'vitest'
import {CalendarDate} from '@internationalized/date'
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarHeading,
  CalendarMonthPicker,
  CalendarYearPicker,
  RangeCalendar,
} from 'vue-aria-components'
import {
  CalendarHeading as CalendarHeadingFromCalendar,
  CalendarMonthPicker as CalendarMonthPickerFromCalendar,
  CalendarYearPicker as CalendarYearPickerFromCalendar,
  Button as ButtonFromCalendar,
  Heading as HeadingFromCalendar,
  Text as TextFromCalendar,
} from 'vue-aria-components/Calendar'
import {
  CalendarHeading as CalendarHeadingFromRange,
  CalendarMonthPicker as CalendarMonthPickerFromRange,
  CalendarYearPicker as CalendarYearPickerFromRange,
  Button as ButtonFromRange,
  Heading as HeadingFromRange,
  Text as TextFromRange,
} from 'vue-aria-components/RangeCalendar'

function mountInDoc(component: any, options: any = {}) {
  return mount(component, {attachTo: document.body, ...options})
}

async function tick(n = 2) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

function pickerSlot() {
  return {
    default: (aria: any) =>
      h(
        'select',
        {
          'aria-label': aria['aria-label'],
          value: String(aria.value),
          onChange: (e: Event) => aria.onChange((e.target as HTMLSelectElement).value),
        },
        aria.items.map((item: any) =>
          h('option', {key: item.id, value: String(item.id), 'data-date': item.date.toString()}, item.formatted),
        ),
      ),
  }
}

describe('CalendarHeading / MonthPicker / YearPicker', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('re-exports heading/pickers and Button/Heading/Text from Calendar and RangeCalendar entries', () => {
    expect(CalendarHeadingFromCalendar).toBe(CalendarHeading)
    expect(CalendarMonthPickerFromCalendar).toBe(CalendarMonthPicker)
    expect(CalendarYearPickerFromCalendar).toBe(CalendarYearPicker)
    expect(CalendarHeadingFromRange).toBe(CalendarHeading)
    expect(CalendarMonthPickerFromRange).toBe(CalendarMonthPicker)
    expect(CalendarYearPickerFromRange).toBe(CalendarYearPicker)
    expect(ButtonFromCalendar).toBe(Button)
    expect(ButtonFromRange).toBe(Button)
    expect(HeadingFromCalendar).toBeTruthy()
    expect(HeadingFromRange).toBeTruthy()
    expect(TextFromCalendar).toBeTruthy()
    expect(TextFromRange).toBeTruthy()
  })

  it('renders formatted CalendarHeading with offset inside Calendar', async () => {
    mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              Calendar as any,
              {
                'aria-label': 'Appointment date',
                defaultFocusedValue: new CalendarDate(2026, 4, 1),
                visibleDuration: {months: 2},
              },
              () => [
                h(CalendarHeading as any),
                h(CalendarGrid as any, null, {
                  default: (date: any) => h(CalendarCell as any, {date}),
                }),
                h(CalendarHeading as any, {offset: {months: 1}}),
              ],
            )
        },
      }),
    )
    await tick()
    const headings = document.querySelectorAll('.react-aria-CalendarHeading')
    expect(headings).toHaveLength(2)
    expect(headings[0].textContent).toBe('April 2026')
    expect(headings[1].textContent).toBe('May 2026')
  })

  it('supports week and day visibleDuration titles', async () => {
    const weekHost = mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              Calendar as any,
              {
                'aria-label': 'Week',
                defaultFocusedValue: new CalendarDate(2026, 4, 1),
                visibleDuration: {weeks: 1},
              },
              () => [
                h(CalendarHeading as any),
                h(CalendarGrid as any, null, {
                  default: (date: any) => h(CalendarCell as any, {date}),
                }),
              ],
            )
        },
      }),
    )
    await tick()
    expect(document.querySelector('.react-aria-CalendarHeading')!.textContent).toMatch(
      /March 29.*April 4, 2026/,
    )
    weekHost.unmount()

    mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              Calendar as any,
              {
                'aria-label': 'Days',
                defaultFocusedValue: new CalendarDate(2026, 4, 1),
                visibleDuration: {days: 2},
              },
              () => [
                h(CalendarHeading as any),
                h(CalendarGrid as any, null, {
                  default: (date: any) => h(CalendarCell as any, {date}),
                }),
              ],
            )
        },
      }),
    )
    await tick()
    expect(document.querySelector('.react-aria-CalendarHeading')!.textContent).toMatch(
      /April 1.*2, 2026/,
    )
  })

  it('month and year pickers provide scoped-slot aria/items and update focus inside Calendar', async () => {
    mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              Calendar as any,
              {
                'aria-label': 'Appointment date',
                defaultFocusedValue: new CalendarDate(2026, 4, 1),
              },
              () => [
                h('header', null, [
                  h(Button, {slot: 'previous'}, () => '◀'),
                  h(CalendarMonthPicker as any, null, pickerSlot()),
                  h(CalendarYearPicker as any, null, pickerSlot()),
                  h(Button, {slot: 'next'}, () => '▶'),
                ]),
                h(CalendarHeading as any),
                h(CalendarGrid as any, null, {
                  default: (date: any) => h(CalendarCell as any, {date}),
                }),
              ],
            )
        },
      }),
    )
    await tick()

    const monthPicker = document.querySelector('select[aria-label="month"]') as HTMLSelectElement
    const yearPicker = document.querySelector('select[aria-label="year"]') as HTMLSelectElement
    expect(monthPicker.value).toBe('4')
    expect(
      Array.from(monthPicker.options).map((o) => o.textContent),
    ).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])
    expect(yearPicker.value).toBe('10')
    expect(Array.from(yearPicker.options).map((o) => o.textContent)).toEqual(
      Array.from({length: 20}, (_, i) => String(i + 2016)),
    )
    expect(document.querySelector('.react-aria-CalendarHeading')!.textContent).toBe('April 2026')

    monthPicker.value = '6'
    monthPicker.dispatchEvent(new Event('change'))
    await tick()
    expect(monthPicker.value).toBe('6')
    expect(document.querySelector('.react-aria-CalendarHeading')!.textContent).toBe('June 2026')

    // option values are ids; pick the option whose text is 2030
    const target = Array.from(yearPicker.options).find((o) => o.textContent === '2030')!
    yearPicker.value = target.value
    yearPicker.dispatchEvent(new Event('change'))
    await tick()
    expect(document.querySelector('.react-aria-CalendarHeading')!.textContent).toBe('June 2030')
    expect(Array.from(yearPicker.options).map((o) => o.textContent)).toEqual(
      Array.from({length: 20}, (_, i) => String(i + 2020)),
    )
  })

  it('clamps CalendarYearPicker by minValue/maxValue and visibleYears', async () => {
    async function mountYear(calendarProps: Record<string, any>, yearPickerProps: Record<string, any> = {}) {
      document.body.replaceChildren()
      mountInDoc(
        defineComponent({
          setup() {
            return () =>
              h(
                Calendar as any,
                {
                  'aria-label': 'Appointment date',
                  ...calendarProps,
                },
                () => [
                  h(CalendarYearPicker as any, yearPickerProps, pickerSlot()),
                  h(CalendarGrid as any, null, {
                    default: (date: any) => h(CalendarCell as any, {date}),
                  }),
                ],
              )
          },
        }),
      )
      await tick()
      return document.querySelector('select[aria-label="year"]') as HTMLSelectElement
    }

    let yearPicker = await mountYear({maxValue: new CalendarDate(2026, 6, 30)})
    expect(Array.from(yearPicker.options).map((o) => o.textContent)).toEqual(
      Array.from({length: 20}, (_, i) => String(2026 - i)).reverse(),
    )

    yearPicker = await mountYear({minValue: new CalendarDate(2020, 6, 30)})
    expect(Array.from(yearPicker.options).map((o) => o.textContent)).toEqual(
      Array.from({length: 20}, (_, i) => String(i + 2020)),
    )

    yearPicker = await mountYear({
      minValue: new CalendarDate(2020, 6, 30),
      maxValue: new CalendarDate(2026, 6, 30),
    })
    expect(Array.from(yearPicker.options).map((o) => o.textContent)).toEqual(
      Array.from({length: 7}, (_, i) => String(i + 2020)),
    )

    yearPicker = await mountYear(
      {defaultFocusedValue: new CalendarDate(2026, 6, 30)},
      {visibleYears: 1},
    )
    expect(Array.from(yearPicker.options).map((o) => o.textContent)).toEqual(['2026'])
  })

  it('works inside RangeCalendar with scoped slots', async () => {
    mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              RangeCalendar as any,
              {
                'aria-label': 'Trip',
                defaultFocusedValue: new CalendarDate(2026, 4, 1),
              },
              () => [
                h(CalendarHeading as any),
                h(CalendarMonthPicker as any, null, pickerSlot()),
                h(CalendarYearPicker as any, null, pickerSlot()),
                h(CalendarGrid as any, null, {
                  default: (date: any) => h(CalendarCell as any, {date}),
                }),
              ],
            )
        },
      }),
    )
    await tick()
    expect(document.querySelector('.react-aria-CalendarHeading')!.textContent).toBe('April 2026')
    const monthPicker = document.querySelector('select[aria-label="month"]') as HTMLSelectElement
    expect(monthPicker.value).toBe('4')
    monthPicker.value = '9'
    monthPicker.dispatchEvent(new Event('change'))
    await tick()
    expect(document.querySelector('.react-aria-CalendarHeading')!.textContent).toBe('September 2026')
  })
})
