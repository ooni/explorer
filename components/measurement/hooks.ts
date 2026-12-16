import { fetcher } from 'lib/api'
import useSWR from 'swr'
import { fetchJSON, measurementMetaUrl, rawMeasurementUrl } from './api'
import {
  type Measurement,
  type MeasurementMeta,
  toMeasurement,
} from './measurement'
import { fetchObservations } from './observations/api'
import type { WebObservation } from './observations/types'
import type { RawMeasurementData } from './types'

// `data` is null when the measurement does not exist
export const useMeasurement = (uid: string) =>
  useSWR(measurementMetaUrl(uid), async (url) =>
    toMeasurement(await fetchJSON<MeasurementMeta>(url)),
  )

export const useRawMeasurement = (measurement: Measurement) =>
  useSWR<RawMeasurementData>(
    measurement.usesObservations ? null : rawMeasurementUrl(measurement.uid),
  )

export const useObservations = (measurement: Measurement) =>
  useSWR<WebObservation[]>(
    measurement.usesObservations ? ['observations', measurement.uid] : null,
    ([, uid]: [string, string]) => fetchObservations(uid),
  )

type Feedback = {
  summary: Record<string, number>
  user_feedback?: string
}

export const useMeasurementFeedback = (uid: string) =>
  useSWR<Feedback>(`/api/_/measurement_feedback/${uid}`, fetcher)
