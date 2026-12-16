import { EmbeddedViewContext } from 'pages/m/[measurement_uid]'
import prettyMs from 'pretty-ms'
import PropTypes from 'prop-types'
import { useContext } from 'react'
import { MdOpenInNew } from 'react-icons/md'
import { FormattedMessage } from 'react-intl'
import TestGroupBadge from '../Badge'
import { getTestMetadata } from '../utils'

const DetailsHeader = ({ testName, runtime }) => {
  const metadata = getTestMetadata(testName)
  const isEmbeddedView = useContext(EmbeddedViewContext)

  return (
    <div className="flex mb-8 mt-4 gap-1 flex-col md:flex-row">
      <div className="flex items-center">
        <TestGroupBadge testName={testName} />
        {!isEmbeddedView && (
          <div className="ml-2">
            <a
              className="text-blue-700 md:text-xl flex items-center"
              href={metadata.info}
            >
              {metadata.name}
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
  )
}

DetailsHeader.propTypes = {
  testName: PropTypes.string.isRequired,
  runtime: PropTypes.number.isRequired,
}

export default DetailsHeader
