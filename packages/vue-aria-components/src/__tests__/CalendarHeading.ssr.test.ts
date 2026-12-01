/**
 * @vitest-environment node
 *
 * Real renderToString with no window. Uses the Vue server renderer already
 * installed with vue. No package or lockfile change.
 */
import {createSSRApp, h} from 'vue'
import {describe, expect, it} from 'vitest'
import {CalendarDate} from '@internationalized/date'
import {
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarHeading,
  CalendarMonthPicker,
  CalendarYearPicker,
  RangeCalendar,
} from 'vue-aria-components'

const nodeModule = 'node:module'
const {createRequire} = (await import(nodeModule)) as {
  createRequire: (from: string) => {
    (id: string): unknown
    resolve: (id: string, options?: {paths?: string[]}) => string
  }
}
const require = createRequire(import.meta.url)
const rendererEntry = require.resolve('@vue/server-renderer/dist/server-renderer.esm-bundler.js', {
  paths: [require.resolve('vue/package.json')],
})
const {renderToString} = (await import(rendererEntry)) as {
  renderToString: (app: ReturnType<typeof createSSRApp>) => Promise<string>
}

describe('CalendarHeading / pickers SSR smoke', () => {
  it('renders heading and pickers inside Calendar and RangeCalendar without window', async () => {
    const calendarHtml = await renderToString(
      createSSRApp({
        setup() {
          return () =>
            h(
              Calendar as any,
              {
                'aria-label': 'Appointment',
                defaultFocusedValue: new CalendarDate(2026, 4, 1),
              },
              () => [
                h(CalendarHeading as any),
                h(CalendarMonthPicker as any, null, {
                  default: (aria: any) =>
                    h('select', {'aria-label': aria['aria-label']}, [
                      h('option', null, String(aria.items.length)),
                    ]),
                }),
                h(CalendarYearPicker as any, null, {
                  default: (aria: any) =>
                    h('select', {'aria-label': aria['aria-label']}, [
                      h('option', null, String(aria.items.length)),
                    ]),
                }),
                h(CalendarGrid as any, null, {
                  default: (date: any) => h(CalendarCell as any, {date}),
                }),
              ],
            )
        },
      }),
    )
    expect(calendarHtml).toContain('react-aria-CalendarHeading')
    expect(calendarHtml).toContain('April 2026')
    expect(calendarHtml).toContain('aria-label="month"')
    expect(calendarHtml).toContain('aria-label="year"')

    const rangeHtml = await renderToString(
      createSSRApp({
        setup() {
          return () =>
            h(
              RangeCalendar as any,
              {
                'aria-label': 'Trip',
                defaultFocusedValue: new CalendarDate(2026, 5, 1),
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
    expect(rangeHtml).toContain('react-aria-CalendarHeading')
    expect(rangeHtml).toContain('May 2026')
  })
})
