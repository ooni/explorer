import type { RawMeasurementData } from '../types'

export type LegacyDetailsProps = {
  measurement: RawMeasurementData
  isAnomaly: boolean
  isFailure: boolean
}
