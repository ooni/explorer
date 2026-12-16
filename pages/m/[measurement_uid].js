import { getAnalysisOutcome } from 'components/measurement/analysisOutcome'
import {
  analysisUrl,
  fetchJSON,
  measurementMetaUrl,
  rawMeasurementUrl,
} from 'components/measurement/api'
import CommonDetails, {
  commonDetailsFromObservation,
  commonDetailsFromRaw,
} from 'components/measurement/CommonDetails'
import CommonSummary from 'components/measurement/CommonSummary'
import { LazyDetailsBox } from 'components/measurement/DetailsBox'
import DetailsHeader from 'components/measurement/DetailsHeader'
import FeedbackBox from 'components/measurement/FeedbackBox'
import HeadMetadata from 'components/measurement/HeadMetadata'
import Hero from 'components/measurement/Hero'
import LegacyDetails from 'components/measurement/LegacyDetails'
import { getMeasurementHeroProps } from 'components/measurement/measurementHero'
import { getMeasurementSummary } from 'components/measurement/measurementSummary'
import { usesObservations } from 'components/measurement/nettests'
import { fetchObservations } from 'components/measurement/observations/api'
import ObservationsDetails from 'components/measurement/ObservationsDetails'
import RawMeasurement from 'components/measurement/RawMeasurement'
import SummaryText from 'components/measurement/SummaryText'
import NotFound from 'components/NotFound'
import SpinLoader from 'components/vendor/SpinLoader'
import useUser from 'hooks/useUser'
import { fetcher } from 'lib/api'
import Head from 'next/head'
import { colors } from 'ooni-components'
import { createContext, useMemo, useState } from 'react'
import { useIntl } from 'react-intl'
import useSWR from 'swr'
import { getLocalisedRegionName } from 'utils/i18nCountries'

const pageColors = {
  default: colors.blue['500'],
  anomaly: colors.yellow['900'],
  reachable: colors.green['800'],
  error: colors.gray['600'],
  down: colors.gray['600'],
  confirmed: colors.red['700'],
}

export const EmbeddedViewContext = createContext(false)

const locales = JSON.parse(process.env.LOCALES || '["en"]')

export async function getServerSideProps({ query, req, locale }) {
  const measurement_uid = query?.measurement_uid
  // If there is no measurement_uid to use, fail early with NotFound
  if (typeof measurement_uid !== 'string' || measurement_uid.length < 10)
    return {
      props: {
        notFound: true,
      },
    }

  const isEmbeddedView =
    !!req.headers['enable-embedded-view'] || !!query?.webview
  const languageQuery = query?.language

  if (
    isEmbeddedView &&
    locale === 'en' &&
    languageQuery &&
    !languageQuery.startsWith(locale)
  ) {
    if (locales.includes(languageQuery)) {
      return {
        redirect: {
          destination: `/${languageQuery}${req.url}`,
          permanent: false,
        },
      }
    }
    const fallbackLang = languageQuery.split('-')[0]
    if (locales.includes(fallbackLang)) {
      return {
        redirect: {
          destination: `/${fallbackLang}${req.url}`,
          permanent: false,
        },
      }
    }
  }

  return {
    props: {
      isEmbeddedView,
      measurementUid: measurement_uid,
    },
  }
}

const observationsFetcher = ([, uid]) => fetchObservations(uid)

// Full-height placeholder shown in place of the page while loading or on error
const FullPageStatus = ({ className = '', children }) => (
  <div
    className={`flex-1 flex justify-center items-center bg-gray-100 border-t-[62px] border-blue-500 ${className}`}
  >
    {children}
  </div>
)

const Measurement = ({ isEmbeddedView, measurementUid, notFound = false }) => {
  const intl = useIntl()

  const { user } = useUser()
  const [showModal, setShowModal] = useState(false)

  const {
    data: measurementData,
    error,
    isLoading: isLoadingMeasurementData,
  } = useSWR(measurementMetaUrl(measurementUid), fetchJSON, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })

  const {
    confirmed,
    anomaly,
    failure,
    test_name,
    measurement_start_time,
    probe_cc,
    probe_asn,
    measurement_uid,
    report_id,
    scores,
    input,
    verification_status,
    analysis,
  } = measurementData ?? {}
  const parsedScores = useMemo(
    () => (scores ? JSON.parse(scores) : null),
    [scores],
  )

  const showObservations = usesObservations(test_name)

  const analysisOutcome = useMemo(
    () => (showObservations ? getAnalysisOutcome(analysis) : null),
    [showObservations, analysis],
  )
  // Observation-based tests use the pipeline analysis, the others the legacy
  // anomaly/confirmed/failure fields
  const { isConfirmed, isAnomaly, isFailure } = analysisOutcome ?? {
    isConfirmed: confirmed,
    isAnomaly: anomaly,
    isFailure: failure,
  }
  const isPreliminary = !!analysisOutcome?.isPreliminary

  const country = probe_cc
    ? getLocalisedRegionName(probe_cc, intl.locale)
    : null

  // Add the 'AS' prefix to probe_asn when API chooses to send just the number
  const formattedProbeAsn = String(probe_asn).startsWith('AS')
    ? probe_asn
    : `AS${probe_asn}`

  const {
    data: userFeedback,
    // error: userFeedbackError,
    mutate: mutateUserFeedback,
  } = useSWR(`/api/_/measurement_feedback/${measurementUid}`, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })

  const userFeedbackItems = useMemo(() => {
    return userFeedback
      ? Object.entries(userFeedback.summary).map(([key, value]) => ({
          label: intl.formatMessage({ id: `Measurement.Feedback.${key}` }),
          value,
        }))
      : []
  }, [userFeedback, intl])

  const {
    data: observations,
    error: observationsError,
    isLoading: isLoadingObservations,
  } = useSWR(
    showObservations && measurementUid
      ? ['observations', measurementUid]
      : null,
    observationsFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )

  const { data: rawMeasurement, isLoading: isLoadingRaw } = useSWR(
    test_name && !showObservations ? rawMeasurementUrl(measurementUid) : null,
    fetchJSON,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )

  const hasMeasurementData =
    !!measurementData && Object.keys(measurementData).length > 0
  const isNotFound = notFound || (!!measurementData && !hasMeasurementData)
  const isPageLoading = !error && isLoadingMeasurementData

  const analysisSwrKey = analysisUrl(measurementUid, measurement_start_time)

  const formattedDate = useMemo(
    () =>
      measurement_start_time
        ? new Intl.DateTimeFormat(intl.locale, {
            dateStyle: 'long',
            timeStyle: 'long',
            timeZone: 'UTC',
          }).format(new Date(measurement_start_time))
        : null,
    [measurement_start_time, intl.locale],
  )

  // Everything the per-test hero and summary helpers may need
  const testContext = useMemo(
    () => ({
      testName: test_name,
      measurement: rawMeasurement,
      scores: parsedScores,
      status: analysisOutcome?.status,
      blockingType: analysisOutcome?.blockingType,
      isConfirmed,
      isAnomaly,
      isFailure,
      input,
      country,
      date: formattedDate,
      probe_asn: formattedProbeAsn,
      intl,
      isEmbeddedView,
    }),
    [
      test_name,
      rawMeasurement,
      parsedScores,
      analysisOutcome,
      isConfirmed,
      isAnomaly,
      isFailure,
      input,
      country,
      formattedDate,
      formattedProbeAsn,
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

  const color =
    isFailure === true
      ? pageColors.error
      : (pageColors[status] ?? pageColors.default)

  return (
    <EmbeddedViewContext.Provider value={isEmbeddedView}>
      <Head>
        <title>{intl.formatMessage({ id: 'General.OoniExplorer' })}</title>
        <meta name="robots" content="noindex" />
      </Head>

      {isNotFound ? (
        <NotFound title={intl.formatMessage({ id: 'Measurement.NotFound' })} />
      ) : (
        <>
          {error && (
            <FullPageStatus>
              <div className="bg-gray-100 p-4 my-6">{error.message}</div>
            </FullPageStatus>
          )}
          {isPageLoading && (
            <FullPageStatus className="min-h-screen">
              <div className="flex flex-col items-center gap-4">
                <SpinLoader />
                <div className="text-gray-500">
                  {intl.formatMessage({ id: 'General.Loading' })}
                </div>
              </div>
            </FullPageStatus>
          )}
          {hasMeasurementData && !isPageLoading && (
            <>
              <CommonSummary
                measurement_start_time={measurement_start_time}
                probe_asn={formattedProbeAsn}
                probe_cc={probe_cc}
                networkName={rawMeasurement?.probe_network_name}
                color={color}
                country={country}
                verification_status={verification_status}
                isPreliminary={isPreliminary}
                hero={
                  <Hero
                    status={status}
                    icon={statusIcon}
                    label={statusLabel}
                    info={info}
                    isPreliminary={isPreliminary}
                  />
                }
                onVerifyClick={() => setShowModal(true)}
              />
              {headMetadata && (
                <HeadMetadata
                  content={headMetadata}
                  testName={test_name}
                  testUrl={input}
                  country={country}
                  date={measurement_start_time}
                />
              )}
              {showModal && (
                <FeedbackBox
                  user={user}
                  measurement_uid={measurement_uid}
                  setShowModal={setShowModal}
                  previousFeedback={userFeedback?.user_feedback}
                  mutateUserFeedback={mutateUserFeedback}
                />
              )}
              <div className="container">
                <DetailsHeader
                  testName={test_name}
                  runtime={rawMeasurement?.test_runtime}
                />
                {summaryText && (
                  <SummaryText
                    testName={test_name}
                    testUrl={input}
                    network={formattedProbeAsn}
                    country={country}
                    date={measurement_start_time}
                    content={summaryText}
                  />
                )}
                {showObservations ? (
                  <ObservationsDetails
                    observations={observations}
                    isLoading={isLoadingObservations}
                    error={observationsError}
                    measurementUid={measurement_uid}
                    measurementStartTime={measurement_start_time}
                    probeAsn={probe_asn}
                  />
                ) : (
                  <LegacyDetails
                    testName={test_name}
                    measurement={rawMeasurement}
                    isAnomaly={anomaly}
                    isFailure={failure}
                    isLoading={isLoadingRaw}
                  />
                )}
                <CommonDetails
                  reportId={report_id}
                  measurementUid={measurement_uid}
                  userFeedbackItems={userFeedbackItems}
                  details={
                    showObservations
                      ? commonDetailsFromObservation(observations?.[0])
                      : commonDetailsFromRaw(rawMeasurement)
                  }
                />
                <RawMeasurement measurementUid={measurement_uid} />
                {analysisSwrKey && (
                  <LazyDetailsBox
                    title="Analysis"
                    swrKey={analysisSwrKey}
                    fetcher={fetchJSON}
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
          )}
        </>
      )}
    </EmbeddedViewContext.Provider>
  )
}

export default Measurement
