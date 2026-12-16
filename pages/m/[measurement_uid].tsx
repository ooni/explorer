import { analysisUrl, fetchJSON } from 'components/measurement/api'
import CommonDetails from 'components/measurement/CommonDetails'
import CommonSummary from 'components/measurement/CommonSummary'
import { LazyDetailsBox } from 'components/measurement/DetailsBox'
import DetailsHeader from 'components/measurement/DetailsHeader'
import FeedbackBox from 'components/measurement/FeedbackBox'
import HeadMetadata from 'components/measurement/HeadMetadata'
import Hero from 'components/measurement/Hero'
import {
  useMeasurementFeedback,
  useRawMeasurement,
} from 'components/measurement/hooks'
import LegacyDetails from 'components/measurement/LegacyDetails'
import {
  fetchMeasurement,
  type Measurement,
} from 'components/measurement/measurement'
import { getMeasurementHeroProps } from 'components/measurement/measurementHero'
import { getMeasurementSummary } from 'components/measurement/measurementSummary'
import ObservationsDetails from 'components/measurement/ObservationsDetails'
import RawMeasurement from 'components/measurement/RawMeasurement'
import SummaryText from 'components/measurement/SummaryText'
import NotFound from 'components/NotFound'
import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { colors } from 'ooni-components'
import { createContext, useMemo, useState } from 'react'
import { useIntl } from 'react-intl'
import { SWRConfig } from 'swr'
import { getLocalisedRegionName } from 'utils/i18nCountries'

const pageColors: Record<string, string> = {
  default: colors.blue['500'],
  anomaly: colors.yellow['900'],
  reachable: colors.green['800'],
  error: colors.gray['600'],
  down: colors.gray['600'],
  confirmed: colors.red['700'],
}

const swrConfig = {
  fetcher: fetchJSON,
  revalidateOnFocus: false,
  shouldRetryOnError: false,
}

export const EmbeddedViewContext = createContext(false)

const locales: string[] = JSON.parse(process.env.LOCALES || '["en"]')

type Props =
  | { measurement: Measurement; isEmbeddedView: boolean }
  | { notFound: true }
  | { error: string }

export const getServerSideProps: GetServerSideProps<Props> = async ({
  query,
  req,
  res,
  locale,
}) => {
  const notFound = () => {
    res.statusCode = 404
    return { props: { notFound: true as const } }
  }

  const uid = query.measurement_uid
  if (typeof uid !== 'string' || uid.length < 10) return notFound()

  const isEmbeddedView =
    !!req.headers['enable-embedded-view'] || !!query.webview
  const language = query.language

  if (
    isEmbeddedView &&
    locale === 'en' &&
    typeof language === 'string' &&
    !language.startsWith(locale)
  ) {
    const supported = [language, language.split('-')[0]].find((l) =>
      locales.includes(l),
    )
    if (supported) {
      return {
        redirect: { destination: `/${supported}${req.url}`, permanent: false },
      }
    }
  }

  try {
    const measurement = await fetchMeasurement(uid)
    if (!measurement) return notFound()
    return { props: { measurement, isEmbeddedView } }
  } catch (e) {
    res.statusCode = 502
    return { props: { error: (e as Error).message } }
  }
}

const MeasurementPage = (props: Props) => {
  const intl = useIntl()

  return (
    <>
      <Head>
        <title>{intl.formatMessage({ id: 'General.OoniExplorer' })}</title>
        <meta name="robots" content="noindex" />
      </Head>
      {'notFound' in props ? (
        <NotFound title={intl.formatMessage({ id: 'Measurement.NotFound' })} />
      ) : 'error' in props ? (
        <div className="flex-1 flex justify-center items-center bg-gray-100 border-t-[62px] border-blue-500">
          <div className="bg-gray-100 p-4 my-6">{props.error}</div>
        </div>
      ) : (
        <EmbeddedViewContext.Provider value={props.isEmbeddedView}>
          <SWRConfig value={swrConfig}>
            <MeasurementDetails
              measurement={props.measurement}
              isEmbeddedView={props.isEmbeddedView}
            />
          </SWRConfig>
        </EmbeddedViewContext.Provider>
      )}
    </>
  )
}

const MeasurementDetails = ({
  measurement,
  isEmbeddedView,
}: {
  measurement: Measurement
  isEmbeddedView: boolean
}) => {
  const intl = useIntl()
  const [showModal, setShowModal] = useState(false)
  const { data: rawMeasurement } = useRawMeasurement(measurement)
  const { data: feedback, mutate: mutateFeedback } = useMeasurementFeedback(
    measurement.uid,
  )

  const { uid, testName, input, startTime, probeCc, probeAsn, outcome } =
    measurement
  const country = getLocalisedRegionName(probeCc, intl.locale)
  const date = new Intl.DateTimeFormat(intl.locale, {
    dateStyle: 'long',
    timeStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(startTime))

  const testContext = useMemo(
    () => ({
      ...measurement.outcome,
      testName,
      measurement: rawMeasurement,
      scores: measurement.scores,
      input,
      country,
      date,
      probe_asn: probeAsn,
      intl,
      isEmbeddedView,
    }),
    [
      measurement,
      testName,
      rawMeasurement,
      input,
      country,
      date,
      probeAsn,
      intl,
      isEmbeddedView,
    ],
  )
  const { status, statusIcon, statusLabel, info } = useMemo(
    () => getMeasurementHeroProps(testContext),
    [testContext],
  )
  const { summaryText, headMetadata } = useMemo(
    () => getMeasurementSummary(testContext),
    [testContext],
  )

  const color = outcome.isFailure
    ? pageColors.error
    : (pageColors[status] ?? pageColors.default)
  const analysisSwrKey = analysisUrl(uid, startTime)

  return (
    <>
      <CommonSummary
        measurement_start_time={startTime}
        probe_asn={probeAsn}
        probe_cc={probeCc}
        networkName={rawMeasurement?.probe_network_name}
        color={color}
        country={country}
        verification_status={measurement.verificationStatus}
        isPreliminary={outcome.isPreliminary}
        hero={
          <Hero
            status={status}
            icon={statusIcon}
            label={statusLabel}
            info={info}
            isPreliminary={outcome.isPreliminary}
          />
        }
        onVerifyClick={() => setShowModal(true)}
      />
      {headMetadata && (
        <HeadMetadata
          content={headMetadata}
          testName={testName}
          country={country}
          date={startTime}
        />
      )}
      {showModal && (
        <FeedbackBox
          measurement_uid={uid}
          setShowModal={setShowModal}
          previousFeedback={feedback?.user_feedback}
          mutateUserFeedback={mutateFeedback}
        />
      )}
      <div className="container">
        <DetailsHeader
          testName={testName}
          runtime={rawMeasurement?.test_runtime}
        />
        {summaryText && (
          <SummaryText
            testName={testName}
            network={probeAsn}
            country={country}
            date={startTime}
            content={summaryText}
          />
        )}
        {measurement.usesObservations ? (
          <ObservationsDetails measurement={measurement} />
        ) : (
          <LegacyDetails measurement={measurement} />
        )}
        <CommonDetails measurement={measurement} />
        <RawMeasurement measurementUid={uid} />
        {analysisSwrKey && (
          <LazyDetailsBox<{ results: unknown }>
            title="Analysis"
            swrKey={analysisSwrKey}
          >
            {(data) => (
              <pre className="whitespace-pre-wrap break-all m-0">
                {JSON.stringify(data.results, null, 2)}
              </pre>
            )}
          </LazyDetailsBox>
        )}
      </div>
    </>
  )
}

export default MeasurementPage
