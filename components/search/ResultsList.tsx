import { useRouter } from 'next/router'
import type { ReactNode } from 'react'
import { type IntlShape, useIntl } from 'react-intl'
import dayjs from 'services/dayjs'
import url from 'url'

import { testNames } from 'components/test-info'
import Flag from '../Flag'
import {
  colorAnomaly,
  colorConfirmed,
  colorError,
  colorNormal,
} from '../colors'

const imTests = ['telegram', 'whatsapp', 'facebook_messenger']

// Tests that get a coloured indicator and a status tag. They differ only in
// the label for a result without problems: "Accessible" or "OK".
const accessibleTests = ['web_connectivity', 'signal', ...imTests]
const okTests = [
  'tor',
  'torsf',
  'psiphon',
  'http_header_field_manipulation',
  'http_invalid_request_line',
]
const testsWithStates = [...accessibleTests, ...okTests]

interface Scores {
  analysis?: {
    blocking_type?: string
  }
  [key: string]: unknown
}

export interface Measurement {
  test_name: string
  input?: string | null
  measurement_uid: string
  probe_cc: string
  probe_asn: string
  measurement_start_time: string
  scores?: Scores
  confirmed?: boolean
  anomaly?: boolean
  failure?: boolean
}

interface ASNBoxProps {
  asn: string
}

const ASNBox = ({ asn }: ASNBoxProps) => {
  const justNumber = asn.split('AS')[1]
  return <div className="text-gray-700">AS {justNumber}</div>
}

const tagClassNames = 'rounded-2xl py-1 px-2 text-xs'
const hollowTagClasNames = `${tagClassNames} bg-transparent border border-gray-700`

interface GetIndicatorsArgs
  extends Pick<
    Measurement,
    'test_name' | 'scores' | 'confirmed' | 'anomaly' | 'failure'
  > {
  intl: IntlShape
}

const getIndicators = ({
  test_name,
  scores = {},
  confirmed,
  anomaly,
  failure,
  intl,
}: GetIndicatorsArgs): [string, ReactNode] => {
  let color = ''
  let tag: ReactNode = null
  if (testsWithStates.includes(test_name)) {
    if (imTests.includes(test_name) && Object.entries(scores).length === 0) {
      return [color, tag]
    }

    const label = (id: string) => intl.formatMessage({ id })
    const blockingType = scores.analysis?.blocking_type

    if (failure === true) {
      color = colorError
      tag = <div className={hollowTagClasNames}>{label('General.Error')}</div>
    } else if (confirmed === true) {
      color = colorConfirmed
      tag = (
        <div className={`${tagClassNames} bg-gray-700 text-white`}>
          {label('Search.WebConnectivity.Results.Blocked')}
        </div>
      )
    } else if (blockingType !== undefined) {
      color = colorAnomaly
      tag = <div className={hollowTagClasNames}>{blockingType}</div>
    } else if (anomaly === true) {
      color = colorAnomaly
      tag = <div className={hollowTagClasNames}>{label('General.Anomaly')}</div>
    } else {
      color = colorNormal
      tag = (
        <div className={tagClassNames}>
          {label(
            accessibleTests.includes(test_name)
              ? 'General.Accessible'
              : 'General.OK',
          )}
        </div>
      )
    }
  }
  return [color, tag]
}

const ResultItem = ({
  test_name,
  input,
  measurement_uid,
  probe_cc,
  probe_asn,
  measurement_start_time,
  scores,
  confirmed,
  anomaly,
  failure,
}: Measurement) => {
  const intl = useIntl()
  const { locale, defaultLocale } = useRouter()
  // Same prefix `next/link` adds, so the measurement opens in the current language
  const localePrefix = locale && locale !== defaultLocale ? `/${locale}` : ''
  const pathMaxLen = 10
  let inputLabel: ReactNode = input
  if (input) {
    const p = url.parse(input)

    if (p.protocol !== null) {
      // Truncate the path part of the URL to ${pathMaxLen}
      let path = p.path
      if (path && path.length > pathMaxLen) {
        path = `${path.substr(0, pathMaxLen)}…`
      }

      // Truncate the domain to ${domainMaxLen}
      const domainMaxLen = 25
      if (p.host && p.host.length > domainMaxLen) {
        p.host = `${p.host.substr(0, domainMaxLen)}…`
      }

      inputLabel = (
        <span>
          <span className="text-black">{`${p.protocol}//${p.host}`}</span>
          {path}
        </span>
      )
    } else {
      inputLabel = <span className="text-black">{p.path}</span>
    }
  }

  const [indicatorColor, tag] = getIndicators({
    test_name,
    scores,
    confirmed,
    anomaly,
    failure,
    intl,
  })
  const testName =
    (testNames as Record<string, { name: ReactNode } | undefined>)[test_name]
      ?.name || test_name

  return (
    // A plain anchor: `next/link` prefetches on hover even with `prefetch={false}`
    <a href={`${localePrefix}/m/${measurement_uid}`}>
      <div className="flex flex-wrap items-stretch text-gray-700 bg-white hover:bg-gray-50 border-b border-gray-400">
        <div className="w-1 mr-4">
          <div
            className="w-[5px] h-full "
            style={{ backgroundColor: indicatorColor }}
          />
        </div>
        <div className=" flex-1 py-4">
          <div className="flex flex-col md:flex-row items-center">
            <div className=" w-full md:w-3/5">
              <div className="flex items-center">
                <div className="w-1/12">
                  <div className="text-gray-800">{probe_cc}</div>
                </div>
                <div className="w-1/12">
                  <Flag countryCode={probe_cc} size={32} />
                </div>
                <div className="w-2/12">
                  <ASNBox asn={probe_asn} />
                </div>
                <div className="w-4/12">
                  {dayjs
                    .utc(measurement_start_time)
                    .format('YYYY-MM-DD HH:mm [UTC]')}
                </div>
                <div className="w-4/12 bbbbb">{testName}</div>
              </div>
            </div>

            <div className="w-full md:w-2/5">
              <div className="flex items-center gap-2">
                <div
                  className="flex-1 min-w-0 break-words text-gray-500"
                  title={input ?? undefined}
                >
                  {inputLabel}
                </div>
                <div className="shrink-0 mr-4">{tag}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </a>
  )
}

interface ResultsListProps {
  results: Measurement[]
}

const ResultsList = ({ results }: ResultsListProps) => {
  return (
    <div className="flex">
      <div
        className="border overflow-hidden rounded w-full"
        data-testid="results-list"
      >
        {results.map((msmt, idx) => {
          return <ResultItem key={idx} {...msmt} />
        })}
      </div>
    </div>
  )
}

export default ResultsList
