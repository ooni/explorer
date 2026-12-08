import { format } from 'date-fns'
import {
  Checkbox,
  Input,
  RadioButton,
  RadioGroup,
  Select,
} from 'ooni-components'
import type { ParsedUrlQuery, ParsedUrlQueryInput } from 'node:querystring'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { DateRange } from 'react-day-picker'
import { Controller, useForm } from 'react-hook-form'
import { useIntl } from 'react-intl'

import { TestNameOptions } from 'components/TestNameOptions'
import { categoryCodes } from 'components/utils/categoryCodes'
import countries from 'data/countries.json'
import { useRouter } from 'next/router'
import dayjs from 'services/dayjs'
import { getLocalisedRegionName } from 'utils/i18nCountries'
import DateRangePicker from '../DateRangePicker'

interface FilterValues {
  domainFilter: string
  inputFilter: string
  ooniRunLinkId: string
  categoryFilter: string
  onlyFilter: string
  testNameFilter: string
  countryFilter: string
  asnFilter: string
  sinceFilter: string
  untilFilter: string
  hideFailed: boolean
}

// Sorted by English name, on a copy so the shared list is left untouched
const sortedCategoryCodes = [...categoryCodes].sort((a, b) =>
  a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0,
)

const CategoryOptions = () => {
  const intl = useIntl()
  return (
    <>
      <option value="">
        {intl.formatMessage({ id: 'Search.Sidebar.Categories.All' })}
      </option>
      {sortedCategoryCodes.map(([code]) => (
        <option key={code} value={code}>
          {intl.formatMessage({ id: `CategoryCode.${code}.Name` })}
        </option>
      ))}
    </>
  )
}

// Which filters apply to which test. 'XX' is the "any test" option, for which
// every filter is shown.
const testsWithValidDomain = [
  'XX',
  'web_connectivity',
  'http_requests',
  'dns_consistency',
  'tcp_connect',
]

const testsWithAnomalyStatus = [
  'XX',
  'web_connectivity',
  'telegram',
  'facebook_messenger',
  'whatsapp',
  'signal',
  'http_header_field_manipulation',
  'http_invalid_request_line',
  'psiphon',
  'tor',
  'torsf',
]

const testsWithConfirmedStatus = ['XX', 'web_connectivity']

// Display `${tomorrow}` as the end date for default search
// to include the measurements of `${today}` as well.
const tomorrowUTC = dayjs.utc().add(1, 'day').format('YYYY-MM-DD')
const monthAgoUTC = dayjs.utc().subtract(30, 'day').format('YYYY-MM-DD')

const asnRegEx = /^(AS)?([1-9][0-9]*)$/
const domainRegEx =
  /(^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}(:[0-9]{1,5})?$)|(^(([0-9]{1,3})\.){3}([0-9]{1,3}))/
const inputRegEx =
  /(^https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,}\.[a-zA-Z0-9()]{2,}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*)$)|(^(([0-9]{1,3})\.){3}([0-9]{1,3}))/

// query param -> [form field, value that means "not filtering on this"]
export const queryToFilterMap: Record<
  string,
  [keyof FilterValues, string | boolean]
> = {
  domain: ['domainFilter', ''],
  input: ['inputFilter', ''],
  ooni_run_link_id: ['ooniRunLinkId', ''],
  category_code: ['categoryFilter', ''],
  probe_cc: ['countryFilter', ''],
  probe_asn: ['asnFilter', ''],
  test_name: ['testNameFilter', 'XX'],
  since: ['sinceFilter', ''],
  until: ['untilFilter', ''],
  only: ['onlyFilter', 'all'],
  failure: ['hideFailed', true],
}

// A query param can be repeated in the URL, the form only uses the first one
const queryValue = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

// Merges the form values into the current query, dropping unset filters
const getFilterQuery = (state: FilterValues, currentQuery: ParsedUrlQuery) => {
  const query: ParsedUrlQueryInput = { ...currentQuery }
  for (const [queryParam, [key]] of Object.entries(queryToFilterMap)) {
    const value = state[key]
    const isUnset =
      value === undefined ||
      value === '' ||
      value === 'XX' ||
      (key === 'onlyFilter' && value === 'all')

    if (isUnset) {
      delete query[queryParam]
    } else if (key === 'hideFailed') {
      // Hiding failed measurements means asking for `failure=false`
      query[queryParam] = !value
    } else {
      query[queryParam] = value
    }
  }
  return query
}

const FilterSidebar = () => {
  const router = useRouter()
  const { query, isReady } = router
  const intl = useIntl()

  const onSubmit = (state: FilterValues) => {
    const href = {
      pathname: '/search',
      query: getFilterQuery(state, query),
    }
    router.push(href, href, { shallow: true })
  }

  // Compute default values from query params
  const defaultValues = useMemo<FilterValues>(
    () => ({
      domainFilter: queryValue(query.domain) || '',
      inputFilter: queryValue(query.input) || '',
      ooniRunLinkId: queryValue(query.ooni_run_link_id) || '',
      categoryFilter: queryValue(query.category_code) || '',
      onlyFilter: queryValue(query.only) || 'all',
      testNameFilter: queryValue(query.test_name) || 'XX',
      countryFilter: queryValue(query.probe_cc) || 'XX',
      asnFilter: queryValue(query.probe_asn) || '',
      sinceFilter: queryValue(query.since) || monthAgoUTC,
      untilFilter: queryValue(query.until) || tomorrowUTC,
      hideFailed: query.failure !== 'true',
    }),
    [query],
  )

  const {
    handleSubmit,
    control,
    watch,
    resetField,
    formState,
    setValue,
    getValues,
    reset,
  } = useForm<FilterValues>({ defaultValues })

  // Initialize/reset form when query params are available
  useEffect(() => {
    if (isReady) {
      reset(defaultValues)
    }
  }, [isReady])

  const { errors } = formState

  const testNameFilterValue = watch('testNameFilter')
  const onlyFilterValue = watch('onlyFilter')

  // Which filters make sense for the selected test
  const showDomain = testsWithValidDomain.includes(testNameFilterValue)
  const showAnomalyFilter = testsWithAnomalyStatus.includes(testNameFilterValue)
  const showConfirmedFilter =
    testsWithConfirmedStatus.includes(testNameFilterValue)

  // to avoid bad queries, blank out the `domain` field when it is shown/hidden
  useEffect(() => {
    if (!showDomain) {
      setValue('domainFilter', '')
      setValue('inputFilter', '')
    }
  }, [setValue, showDomain])

  // Reset status filter to 'all' if selected state isn't relevant
  // e.g 'anomalies' isn't relevant for `ndt`, or 'confirmed' for `telegram`
  // But retain the state in some cases e.g 'anomalies' is relevant for `telegram` and `psiphon`
  useEffect(() => {
    if (
      (onlyFilterValue === 'anomalies' && !showAnomalyFilter) ||
      (onlyFilterValue === 'confirmed' && !showConfirmedFilter)
    ) {
      resetField('onlyFilter')
    }
  }, [onlyFilterValue, resetField, showAnomalyFilter, showConfirmedFilter])

  const [showDatePicker, setShowDatePicker] = useState(false)

  const handleRangeSelect = useCallback(
    (range?: DateRange) => {
      setValue('sinceFilter', range?.from ? format(range.from, 'y-MM-dd') : '')
      setValue('untilFilter', range?.to ? format(range.to, 'y-MM-dd') : '')
      setShowDatePicker(false)
    },
    [setValue],
  )

  const countryOptions = useMemo(() => {
    const options: { alpha_2: string; name: string }[] = countries.map(
      ({ alpha_2 }) => ({
        alpha_2,
        name: getLocalisedRegionName(alpha_2, intl.locale),
      }),
    )
    options.sort((a, b) => a.name.localeCompare(b.name))

    return [
      {
        alpha_2: 'XX',
        name: intl.formatMessage({ id: 'Search.Sidebar.Country.AllCountries' }),
      },
      ...options,
    ]
  }, [intl])

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Controller
        control={control}
        name="countryFilter"
        render={({ field }) => (
          <Select
            className="my-4"
            {...field}
            label={intl.formatMessage({ id: 'Search.Sidebar.Country' })}
            data-testid="country-filter"
          >
            {countryOptions.map(({ alpha_2, name }) => (
              <option key={alpha_2} value={alpha_2} suppressHydrationWarning>
                {name}
              </option>
            ))}
          </Select>
        )}
      />

      <Controller
        control={control}
        name="asnFilter"
        render={({ field }) => (
          <Input
            className="mb-4"
            {...field}
            label={intl.formatMessage({ id: 'Search.Sidebar.ASN' })}
            error={errors?.asnFilter?.message}
            data-testid="asn-filter"
            placeholder={intl.formatMessage({
              id: 'Search.Sidebar.ASN.example',
            })}
          />
        )}
        rules={{
          pattern: {
            value: asnRegEx,
            message: intl.formatMessage({ id: 'Search.Sidebar.ASN.Error' }),
          },
        }}
      />

      <div className=" relative">
        <div className="flex flex-col md:flex-row">
          <div className="w-1/2 pr-1">
            <Controller
              control={control}
              name="sinceFilter"
              render={({ field }) => (
                <Input
                  className="mb-4"
                  {...field}
                  onFocus={() => setShowDatePicker(true)}
                  onKeyDown={() => setShowDatePicker(false)}
                  label={intl.formatMessage({ id: 'Search.Sidebar.From' })}
                  id="since-filter"
                />
              )}
            />
          </div>
          <div className="w-1/2 pl-1">
            <Controller
              control={control}
              name="untilFilter"
              render={({ field }) => (
                <Input
                  className="mb-4"
                  {...field}
                  onFocus={() => setShowDatePicker(true)}
                  onKeyDown={() => setShowDatePicker(false)}
                  label={intl.formatMessage({ id: 'Search.Sidebar.Until' })}
                  id="until-filter"
                />
              )}
            />
          </div>
        </div>
        {showDatePicker && (
          <DateRangePicker
            handleRangeSelect={handleRangeSelect}
            initialRange={{
              from: getValues('sinceFilter'),
              to: getValues('untilFilter'),
            }}
            close={() => setShowDatePicker(false)}
          />
        )}
      </div>

      <Controller
        control={control}
        name="testNameFilter"
        render={({ field }) => (
          <Select
            className="mb-4"
            {...field}
            label={intl.formatMessage({ id: 'Search.Sidebar.TestName' })}
            data-testid="testname-filter"
          >
            <TestNameOptions />
          </Select>
        )}
      />

      {showConfirmedFilter && (
        <Controller
          control={control}
          name="categoryFilter"
          render={({ field }) => (
            <Select
              className="mb-4"
              {...field}
              label={intl.formatMessage({ id: 'Search.Sidebar.Categories' })}
              data-testid="category-filter"
            >
              <CategoryOptions />
            </Select>
          )}
        />
      )}
      {showDomain && (
        <>
          <Controller
            control={control}
            name="domainFilter"
            render={({ field }) => (
              <Input
                className="mb-4"
                {...field}
                label={intl.formatMessage({ id: 'Search.Sidebar.Domain' })}
                data-testid="domain-filter"
                error={errors?.domainFilter?.message}
                placeholder={intl.formatMessage({
                  id: 'Search.Sidebar.Domain.Placeholder',
                })}
              />
            )}
            rules={{
              validate: (value = '') =>
                String(value).length === 0 ||
                domainRegEx.test(value) ||
                intl.formatMessage({ id: 'Search.Sidebar.Domain.Error' }),
            }}
          />
          <Controller
            control={control}
            name="inputFilter"
            render={({ field }) => (
              <Input
                {...field}
                label={intl.formatMessage({ id: 'Search.Sidebar.Input' })}
                data-testid="input-filter"
                error={errors?.inputFilter?.message}
                placeholder={intl.formatMessage({
                  id: 'Search.Sidebar.Input.Placeholder',
                })}
                className="mb-4"
              />
            )}
            rules={{
              pattern: {
                value: inputRegEx,
                message: intl.formatMessage({
                  id: 'Search.Sidebar.Input.Error',
                }),
              },
            }}
          />
        </>
      )}

      <Controller
        control={control}
        name="ooniRunLinkId"
        render={({ field }) => (
          <Input
            {...field}
            label={intl.formatMessage({
              id: 'Search.Sidebar.OoniRunLinkId',
            })}
          />
        )}
      />

      {(showConfirmedFilter || showAnomalyFilter) && (
        <>
          <label className="mb-1 block text-blue-500 pt-4">
            {intl.formatMessage({ id: 'Search.Sidebar.Status' })}
          </label>

          <Controller
            control={control}
            name="onlyFilter"
            render={({ field }) => (
              <RadioGroup {...field}>
                <RadioButton
                  label={intl.formatMessage({
                    id: 'Search.FilterButton.AllResults',
                  })}
                  value="all"
                  className="mb-2"
                />
                {showConfirmedFilter ? (
                  <RadioButton
                    label={intl.formatMessage({
                      id: 'Search.FilterButton.Confirmed',
                    })}
                    value="confirmed"
                    className="mb-2"
                  />
                ) : (
                  <div />
                )}
                {showAnomalyFilter ? (
                  <RadioButton
                    label={intl.formatMessage({
                      id: 'Search.FilterButton.Anomalies',
                    })}
                    value="anomalies"
                    className="mb-2"
                  />
                ) : (
                  <div />
                )}
              </RadioGroup>
            )}
          />
        </>
      )}
      <Controller
        control={control}
        name="hideFailed"
        render={({ field: { value, ...field } }) => (
          <Checkbox
            {...field}
            id="hideFailed"
            checked={value}
            label={intl.formatMessage({ id: 'Search.Sidebar.HideFailed' })}
            className="my-2"
          />
        )}
      />
      <button className="btn btn-primary my-8" type="submit">
        {intl.formatMessage({ id: 'Search.Sidebar.Button.FilterResults' })}
      </button>
    </form>
  )
}

export default FilterSidebar
