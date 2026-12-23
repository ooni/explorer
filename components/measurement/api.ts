import dayjs from 'services/dayjs'

// Requests go through the Next.js rewrite to the OONI API. Pass
// URLSearchParams when a parameter repeats (e.g. several hostnames)
export const ooniApiUrl = (
  path: string,
  params?: Record<string, string> | URLSearchParams,
): string => {
  const query = params ? `?${new URLSearchParams(params)}` : ''
  return `/api/ooni${path}${query}`
}

export const measurementMetaUrl = (measurementUid: string) =>
  ooniApiUrl('/v1/measurement_meta', { measurement_uid: measurementUid })

export const rawMeasurementUrl = (measurementUid: string) =>
  ooniApiUrl('/v1/raw_measurement', { measurement_uid: measurementUid })

// The analysis is looked up in a one-day window around the measurement, or
// null when the start time is unknown
export const analysisUrl = (
  measurementUid: string,
  measurementStartTime?: string | null,
): string | null => {
  if (!measurementUid || !measurementStartTime) return null
  const day = dayjs.utc(measurementStartTime)
  if (!day.isValid()) return null
  return ooniApiUrl('/v1/analysis', {
    measurement_uid: measurementUid,
    since: day.subtract(1, 'day').format('YYYY-MM-DD'),
    until: day.add(1, 'day').format('YYYY-MM-DD'),
  })
}

// A response with a non-2xx status, so callers can handle specific statuses
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

export async function fetchJSON<T = unknown>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch (e) {
    throw new Error(
      `Network error: Unable to reach the server.\n${(e as Error).message}`,
    )
  }

  const json = await response.json().catch(() => null)

  if (!response.ok) {
    const isServerError = response.status >= 500
    throw new HttpError(
      response.status,
      isServerError || !json
        ? `Request failed with status ${response.status}`
        : `Request failed with status ${response.status}:\n${JSON.stringify(json, null, 2)}`,
    )
  }

  return json
}
