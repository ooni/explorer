import { analysisUrl, fetchJSON } from 'components/measurement/api'
import CommonDetails from 'components/measurement/CommonDetails'
import { LazyDetailsBox } from 'components/measurement/DetailsBox'
import { EmbeddedViewContext } from 'components/measurement/EmbeddedView'
import { useMeasurement } from 'components/measurement/hooks'
import LegacyDetails from 'components/measurement/LegacyDetails'
import type { Measurement } from 'components/measurement/measurement'
import MeasurementHeader from 'components/measurement/MeasurementHeader'
import MeasurementSummary from 'components/measurement/MeasurementSummary'
import { useInterpretation } from 'components/measurement/nettests'
import Observations from 'components/measurement/observations/Observations'
import RawMeasurement from 'components/measurement/RawMeasurement'
import NotFound from 'components/NotFound'
import SpinLoader from 'components/vendor/SpinLoader'
import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { useIntl } from 'react-intl'
import { SWRConfig } from 'swr'

const swrConfig = {
  fetcher: fetchJSON,
  revalidateOnFocus: false,
  shouldRetryOnError: false,
}

const locales: string[] = JSON.parse(process.env.LOCALES || '["en"]')

type Props = { uid: string; isEmbeddedView: boolean } | { notFound: true }

export const getServerSideProps: GetServerSideProps<Props> = async ({
  query,
  req,
  res,
  locale,
}) => {
  const uid = query.measurement_uid
  if (typeof uid !== 'string' || uid.length < 10) {
    res.statusCode = 404
    return { props: { notFound: true } }
  }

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

  return { props: { uid, isEmbeddedView } }
}

const MeasurementNotFound = () => {
  const intl = useIntl()
  return <NotFound title={intl.formatMessage({ id: 'Measurement.NotFound' })} />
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
        <MeasurementNotFound />
      ) : (
        <EmbeddedViewContext.Provider value={props.isEmbeddedView}>
          <SWRConfig value={swrConfig}>
            <LoadedMeasurement uid={props.uid} />
          </SWRConfig>
        </EmbeddedViewContext.Provider>
      )}
    </>
  )
}

const LoadedMeasurement = ({ uid }: { uid: string }) => {
  const intl = useIntl()
  const { data: measurement, error } = useMeasurement(uid)

  if (error)
    return (
      <div className="flex-1 flex justify-center items-center bg-gray-100 border-t-[62px] border-blue-500">
        <div className="bg-gray-100 p-4 my-6">{error.message}</div>
      </div>
    )

  if (measurement === undefined)
    return (
      <div className="flex-1 flex justify-center items-center bg-gray-100 border-t-[62px] border-blue-500 min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <SpinLoader />
          <div className="text-gray-500">
            {intl.formatMessage({ id: 'General.Loading' })}
          </div>
        </div>
      </div>
    )

  if (!measurement) return <MeasurementNotFound />

  return <MeasurementDetails measurement={measurement} />
}

const MeasurementDetails = ({ measurement }: { measurement: Measurement }) => {
  const interpretation = useInterpretation(measurement)
  const analysisSwrKey = analysisUrl(measurement.uid, measurement.startTime)

  return (
    <>
      <MeasurementHeader
        measurement={measurement}
        interpretation={interpretation}
      />
      <div className="container">
        <MeasurementSummary
          measurement={measurement}
          interpretation={interpretation}
        />
        {measurement.usesObservations ? (
          <Observations measurement={measurement} />
        ) : (
          <LegacyDetails measurement={measurement} />
        )}
        <CommonDetails measurement={measurement} />
        <RawMeasurement measurementUid={measurement.uid} />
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
