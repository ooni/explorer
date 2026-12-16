import SpinLoader from 'components/vendor/SpinLoader'
import { useRawMeasurement } from './hooks'
import type { Measurement } from './measurement'
import { legacyDetailsFor } from './nettests'

const LegacyDetails = ({ measurement }: { measurement: Measurement }) => {
  const { data: rawMeasurement } = useRawMeasurement(measurement)
  const Details = legacyDetailsFor(measurement.testName)
  if (!Details) return null

  if (!rawMeasurement) {
    return (
      <div className="flex justify-center my-8">
        <SpinLoader />
      </div>
    )
  }

  return (
    <Details
      measurement={rawMeasurement}
      isAnomaly={measurement.outcome.isAnomaly}
      isFailure={measurement.outcome.isFailure}
    />
  )
}

export default LegacyDetails
