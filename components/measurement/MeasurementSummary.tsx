import TestGroupBadge from 'components/Badge'
import { getTestMetadata } from 'components/utils'
import Head from 'next/head'
import prettyMs from 'pretty-ms'
import { MdOpenInNew } from 'react-icons/md'
import { FormattedMessage } from 'react-intl'
import { useIsEmbeddedView } from './EmbeddedView'
import { useRawMeasurement } from './hooks'
import type { Measurement } from './measurement'
import type { PageInterpretation } from './nettests'

// The test's name and runtime, its summary paragraph and the page's metadata
const MeasurementSummary = ({
  measurement,
  interpretation: { summary, head },
}: {
  measurement: Measurement
  interpretation: PageInterpretation
}) => {
  const isEmbeddedView = useIsEmbeddedView()
  const { data: rawMeasurement } = useRawMeasurement(measurement)
  const { testName } = measurement
  const { name, info } = getTestMetadata(testName)
  const runtime = rawMeasurement?.test_runtime

  return (
    <>
      {head && (
        <Head>
          <title>{head.title}</title>
          <meta
            key="og:description"
            property="og:description"
            content={head.description}
          />
          <meta name="description" content={head.description} />
        </Head>
      )}
      <div className="flex mb-8 mt-4 gap-1 flex-col md:flex-row">
        <div className="flex items-center">
          <TestGroupBadge testName={testName} />
          {!isEmbeddedView && (
            <div className="ml-2">
              <a
                className="text-blue-700 md:text-xl flex items-center"
                href={info}
              >
                {name}
                &nbsp;
                <small>
                  <MdOpenInNew />
                </small>
              </a>
            </div>
          )}
        </div>
        {runtime && (
          <div className="md:text-xl">
            <FormattedMessage id="Measurement.DetailsHeader.Runtime" />:{' '}
            <span className="font-bold">{prettyMs(runtime * 1000)}</span>
          </div>
        )}
      </div>
      {summary && (
        <div
          className="my-8 text-base md:text-xl"
          style={{ overflowWrap: 'anywhere' }}
        >
          {summary}
        </div>
      )}
    </>
  )
}

export default MeasurementSummary
