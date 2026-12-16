import FormattedMarkdown from 'components/FormattedMarkdown'
import { getTestMetadata } from 'components/utils'
import Markdown from 'markdown-to-jsx'
import { useMemo } from 'react'
import { useIntl } from 'react-intl'
import dayjs from 'services/dayjs'
import { getLocalisedRegionName } from 'utils/i18nCountries'
import { useIsEmbeddedView } from '../EmbeddedView'
import { useRawMeasurement } from '../hooks'
import type { Measurement } from '../measurement'
import { psiphon, tor, torSnowflake, vanillaTor } from './circumvention'
import { facebookMessenger, signal, telegram, whatsapp } from './messaging'
import {
  httpHeaderFieldManipulation,
  httpInvalidRequestLine,
} from './middlebox'
import { dash, ndt } from './performance'
import type { Interpretation, InterpretContext, Nettest } from './shared'
import { webConnectivity } from './websites'

const nettests: Record<string, Nettest> = {
  web_connectivity: webConnectivity,
  whatsapp,
  telegram,
  signal,
  facebook_messenger: facebookMessenger,
  tor,
  torsf: torSnowflake,
  vanilla_tor: vanillaTor,
  psiphon,
  ndt,
  dash,
  http_header_field_manipulation: httpHeaderFieldManipulation,
  http_invalid_request_line: httpInvalidRequestLine,
}

const defaultNettest: Nettest = {
  interpret: ({ measurement: { outcome } }) => {
    if (outcome.isFailure) return { status: 'error' }
    if (outcome.isConfirmed) return { status: 'confirmed' }
    if (outcome.isAnomaly) return { status: 'anomaly' }
    return { status: 'default' }
  },
}

export const nettestFor = (testName: string) =>
  nettests[testName] ?? defaultNettest

export const usesObservations = (testName: string) =>
  !!nettestFor(testName).usesObservations

const SummaryMarkdown = ({
  id,
  measurement,
  country,
}: {
  id: string
  measurement: Measurement
  country: string
}) => {
  const intl = useIntl()
  const isEmbeddedView = useIsEmbeddedView()
  const test = getTestMetadata(measurement.testName)
  const values = {
    testName: `[${test.name}](${test.info})`,
    network: measurement.probeAsn,
    country,
    date: dayjs(measurement.startTime)
      .locale(intl.locale)
      .utc()
      .format('MMMM DD, YYYY, hh:mm A [UTC]'),
  }

  if (!isEmbeddedView) return <FormattedMarkdown id={id} values={values} />
  return (
    <Markdown
      options={{
        overrides: {
          a: { component: ({ children }) => <>{children}</> },
          iframe: () => null,
          script: () => null,
          style: () => null,
          object: () => null,
        },
      }}
    >
      {intl.formatMessage({ id }, values)}
    </Markdown>
  )
}

export type PageInterpretation = Omit<Interpretation, 'metadata'> & {
  head?: { title: string; description: string }
}

// What the page shows for the measurement's test. The pipeline analysis, when
// there is one, decides the status, and a scores message replaces the hero.
export const useInterpretation = (
  measurement: Measurement,
): PageInterpretation => {
  const intl = useIntl()
  const { data: raw } = useRawMeasurement(measurement)

  return useMemo(() => {
    const country = getLocalisedRegionName(measurement.probeCc, intl.locale)
    const date = new Intl.DateTimeFormat(intl.locale, {
      dateStyle: 'long',
      timeStyle: 'long',
      timeZone: 'UTC',
    }).format(new Date(measurement.startTime))
    const testName = getTestMetadata(measurement.testName).name
    const context: InterpretContext = {
      measurement,
      testKeys: raw?.test_keys ?? {},
      intl,
      country,
      date,
      summary: (id) => (
        <SummaryMarkdown id={id} measurement={measurement} country={country} />
      ),
      metadata: (id, values) =>
        intl.formatMessage({ id }, { testName, country, date, ...values }),
    }

    const { metadata, ...interpretation } = nettestFor(
      measurement.testName,
    ).interpret(context)
    return {
      ...interpretation,
      status: measurement.outcome.status ?? interpretation.status,
      hero: measurement.scores?.msg ?? interpretation.hero,
      head: metadata
        ? {
            title: metadata,
            description: intl.formatMessage(
              { id: 'Measurement.MetaDescription' },
              { description: metadata, formattedDate: date },
            ),
          }
        : undefined,
    }
  }, [measurement, raw, intl])
}
