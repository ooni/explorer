import { fetchJSON } from './api'
import { usesObservations } from './nettests'

export type Status = 'reachable' | 'anomaly' | 'confirmed' | 'down' | 'error'

export type Outcome = {
  // From the pipeline analysis; null when the test's own fields decide
  status: Status | null
  blockingType: string | null
  isConfirmed: boolean
  isAnomaly: boolean
  isFailure: boolean
  isPreliminary: boolean
}

export type Measurement = {
  uid: string
  reportId: string
  testName: string
  input: string | null
  startTime: string
  probeCc: string
  probeAsn: string
  verificationStatus: string | null
  scores: {
    msg?: string
    analysis?: {
      whatsapp_endpoints_accessible?: boolean
      whatsapp_web_accessible?: boolean
    }
  } | null
  usesObservations: boolean
  outcome: Outcome
}

type AnalysisResult = { blocking_type?: string | string[] | null }

type MeasurementMeta = {
  measurement_uid?: string
  report_id: string
  test_name: string
  input?: string | null
  measurement_start_time: string
  probe_cc: string
  probe_asn: string | number
  verification_status?: string | null
  scores?: string | null
  anomaly?: boolean
  confirmed?: boolean
  failure?: boolean
  analysis?: {
    outcome?: string
    analysis_ready?: boolean
    final_analysis?: AnalysisResult | null
    fastpath_analysis?: AnalysisResult | null
  } | null
}

const analysisStatuses: Record<string, Status> = {
  ok: 'reachable',
  reachable: 'reachable',
  anomaly: 'anomaly',
  confirmed: 'confirmed',
  down: 'down',
  failure: 'error',
  error: 'error',
}

// The fastpath analysis is replaced by the final one once the pipeline has
// run; until then analysis_ready is false and the result is preliminary
const analysisOutcome = (
  analysis: MeasurementMeta['analysis'],
): Outcome | null => {
  const status = analysisStatuses[analysis?.outcome ?? '']
  if (!analysis || !status) return null

  const blockingType = (analysis.final_analysis ?? analysis.fastpath_analysis)
    ?.blocking_type
  return {
    status,
    blockingType:
      (Array.isArray(blockingType) ? blockingType[0] : blockingType) ?? null,
    isConfirmed: status === 'confirmed',
    isAnomaly: status === 'anomaly' || status === 'confirmed',
    isFailure: status === 'error',
    isPreliminary: analysis.analysis_ready === false,
  }
}

const legacyOutcome = (meta: MeasurementMeta): Outcome => ({
  status: null,
  blockingType: null,
  isConfirmed: !!meta.confirmed,
  isAnomaly: !!meta.anomaly,
  isFailure: !!meta.failure,
  isPreliminary: false,
})

const toMeasurement = (
  meta: MeasurementMeta & { measurement_uid: string },
): Measurement => {
  const observations = usesObservations(meta.test_name)
  const probeAsn = String(meta.probe_asn)
  return {
    uid: meta.measurement_uid,
    reportId: meta.report_id,
    testName: meta.test_name,
    input: meta.input ?? null,
    startTime: meta.measurement_start_time,
    probeCc: meta.probe_cc,
    probeAsn: probeAsn.startsWith('AS') ? probeAsn : `AS${probeAsn}`,
    verificationStatus: meta.verification_status ?? null,
    scores: meta.scores ? JSON.parse(meta.scores) : null,
    usesObservations: observations,
    outcome:
      (observations && analysisOutcome(meta.analysis)) || legacyOutcome(meta),
  }
}

// Server side only. The API answers an unknown measurement with an empty
// object, returned here as null.
export const fetchMeasurement = async (
  uid: string,
): Promise<Measurement | null> => {
  const meta = await fetchJSON<MeasurementMeta>(
    `${process.env.OONI_API_ORIGIN}/api/v1/measurement_meta?${new URLSearchParams({ measurement_uid: uid })}`,
    { signal: AbortSignal.timeout(10_000) },
  )
  return meta.measurement_uid
    ? toMeasurement({ ...meta, measurement_uid: meta.measurement_uid })
    : null
}
