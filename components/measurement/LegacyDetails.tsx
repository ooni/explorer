import SpinLoader from 'components/vendor/SpinLoader'
import { useRawMeasurement } from './hooks'
import type { Measurement } from './measurement'
import { nettestFor } from './nettests'

const LegacyDetails = ({ measurement }: { measurement: Measurement }) => {
  const { data: rawMeasurement } = useRawMeasurement(measurement)
  const { Details } = nettestFor(measurement.testName)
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
      outcome={measurement.outcome}
      testKeys={rawMeasurement.test_keys ?? {}}
    />
  )
}

export default LegacyDetails
