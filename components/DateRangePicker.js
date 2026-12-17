import { addDays, isValid, min, parse, sub } from 'date-fns'
import { useMemo, useState } from 'react'
import { DayPicker } from 'react-day-picker'
import { useIntl } from 'react-intl'
import OutsideClickHandler from 'react-outside-click-handler'

import ar from 'date-fns/locale/ar'
import de from 'date-fns/locale/de'
import en from 'date-fns/locale/en-US'
import es from 'date-fns/locale/es'
import fa from 'date-fns/locale/fa-IR'
import fr from 'date-fns/locale/fr'
import is from 'date-fns/locale/is'
import pt from 'date-fns/locale/pt'
import ru from 'date-fns/locale/ru'
import th from 'date-fns/locale/th'
import tr from 'date-fns/locale/tr'
import vi from 'date-fns/locale/vi'
import zh from 'date-fns/locale/zh-CN'
import zhHant from 'date-fns/locale/zh-HK'

import { getDirection } from 'components/withIntl'

const parseDate = (value) => {
  const date = parse(value ?? '', 'yyyy-MM-dd', new Date())
  return isValid(date) ? date : undefined
}

const Footer = ({ handleRangeSelect, range, close }) => {
  const intl = useIntl()

  return (
    <div className="flex justify-end gap-1 mb-2 me-2">
      <button
        className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        type="button"
        id="apply-range"
        disabled={!range?.from || !range?.to}
        onClick={(e) => {
          e.preventDefault()
          handleRangeSelect(range)
        }}
      >
        {intl.formatMessage({ id: 'DateRange.Apply' })}
      </button>
      <button
        className="btn btn-primary-hollow"
        type="button"
        onClick={(e) => {
          e.preventDefault()
          close()
        }}
      >
        {intl.formatMessage({ id: 'DateRange.Cancel' })}
      </button>
    </div>
  )
}

const DateRangePicker = ({
  handleRangeSelect,
  initialRange,
  close,
  ...props
}) => {
  const intl = useIntl()
  const tomorrow = addDays(new Date(), 1)
  const ranges = ['Today', 'LastWeek', 'LastMonth', 'LastYear']

  const dateFnsLocale = useMemo(() => {
    switch (intl.locale) {
      case 'de':
        return de
      case 'es':
        return es
      case 'fa':
        return fa
      case 'ar':
        return ar
      case 'fr':
        return fr
      case 'is':
        return is
      case 'pt-BR':
        return pt
      case 'ru':
        return ru
      case 'tr':
        return tr
      case 'th':
        return th
      case 'vi':
        return vi
      case 'zh-CN':
        return zh
      case 'zh-Hant':
        return zhHant
      default:
        return en
    }
  }, [intl.locale])

  const selectRange = (range) => {
    switch (range) {
      case 'Today':
        handleRangeSelect({ from: new Date(), to: tomorrow })
        break
      case 'LastWeek':
        handleRangeSelect({ from: sub(new Date(), { weeks: 1 }), to: tomorrow })
        break
      case 'LastMonth':
        handleRangeSelect({
          from: sub(new Date(), { months: 1 }),
          to: tomorrow,
        })
        break
      case 'LastYear':
        handleRangeSelect({ from: sub(new Date(), { years: 1 }), to: tomorrow })
        break
    }
  }

  const rangesList = ranges.map((range) => (
    <button
      className="btn btn-primary-hollow btn-sm px-2"
      type="button"
      key={range}
      onClick={(e) => {
        e.preventDefault()
        selectRange(range)
      }}
    >
      {intl.formatMessage({ id: `DateRange.${range}` })}
    </button>
  ))
  const [range, setRange] = useState({
    from: parseDate(initialRange.from),
    to: parseDate(initialRange.to),
  })

  const [defaultMonth] = useState(() =>
    min([range.to ?? range.from ?? new Date(), new Date()]),
  )

  const onSelect = (range) => {
    setRange(range)
  }

  return (
    <div className="z-[6666] absolute max-w-[300px] bg-white border border-gray-200">
      <OutsideClickHandler onOutsideClick={() => close()}>
        <div className="flex gap-1 mt-2 mx-2 mb-0 flex-wrap">{rangesList}</div>
        <DayPicker
          {...props}
          dir={getDirection(intl.locale)}
          locale={dateFnsLocale}
          mode="range"
          resetOnSelect={true}
          defaultMonth={defaultMonth}
          endMonth={tomorrow}
          disabled={{ after: tomorrow }}
          selected={range}
          onSelect={onSelect}
          classNames={{
            month_caption: 'flex justify-center items-center h-10',
            root: 'text-gray-800',
            months: 'relative px-2 mb-4 mt-2',
            caption_label: 'text-xl px-1',
            button_previous:
              'inline-flex justify-center items-center absolute top-0 start-0 w-10 h-10 rounded-full text-gray-600 hover:bg-gray-100 aria-disabled:opacity-25 aria-disabled:pointer-events-none',
            button_next:
              'inline-flex justify-center items-center absolute top-0 end-0 w-10 h-10 rounded-full text-gray-600 hover:bg-gray-100 aria-disabled:opacity-25 aria-disabled:pointer-events-none',
            chevron: 'fill-current rtl:rotate-180',
            month_grid: 'border-collapse border-spacing-0',
            weekday: 'w-10 h-10 uppercase align-middle text-center',
            day: 'w-10 h-10 align-middle text-center border-0 px-0',
            day_button:
              'rounded-full w-10 h-10 transition-colors focus:outline-none focus-visible:ring-3 focus-visible:ring-blue-300/50 enabled:hover:bg-blue-100 disabled:cursor-not-allowed',
            // Color the button too, so a lone start date is shown as a circle
            selected: 'text-white [&>button]:!bg-blue-500',
            today: 'font-bold',
            disabled: 'opacity-25',
            // A single day is both start and end, so these must combine to a circle
            range_start: 'bg-blue-500 rounded-s-full',
            range_middle: 'bg-blue-500',
            range_end: 'bg-blue-500 rounded-e-full',
            // Keep blank cells in the table, otherwise days shift to wrong weekdays
            hidden: 'invisible',
          }}
          footer={
            <Footer
              handleRangeSelect={handleRangeSelect}
              close={close}
              range={range}
            />
          }
        />
      </OutsideClickHandler>
    </div>
  )
}

export default DateRangePicker
