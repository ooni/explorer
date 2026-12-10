import BlockText from 'components/BlockText'
import SpinLoader from 'components/vendor/SpinLoader'
import { useMemo } from 'react'
import { FormattedMessage } from 'react-intl'
import useSWR from 'swr'
import { fetchCtrlGroundTruth } from './observations/api'
import { chartWindow, ctrlWindow, groupByTarget } from './observations/derive'
import TargetSection from './observations/TargetSection'
import type { WebObservation } from './observations/types'

type ObservationsDetailsProps = {
  observations?: WebObservation[]
  isLoading: boolean
  error?: Error | null
  measurementUid: string
  measurementStartTime: string
  probeAsn: number | string
}

const ctrlFetcher = ([, hostnames, since, until]: [
  string,
  string[],
  string,
  string,
]) => fetchCtrlGroundTruth(hostnames, since, until)

const ObservationsDetails = ({
  observations,
  isLoading,
  error,
  measurementUid,
  measurementStartTime,
  probeAsn,
}: ObservationsDetailsProps) => {
  const hostnames = useMemo(
    () =>
      [
        ...new Set((observations ?? []).map((o) => o.hostname).filter(Boolean)),
      ] as string[],
    [observations],
  )

  const ctrlRange = useMemo(
    () => ctrlWindow(measurementUid, measurementStartTime),
    [measurementUid, measurementStartTime],
  )

  // The control ground truth is keyed by hostname, so it can only be requested
  // once the observations are in
  const { data: ctrl, isLoading: isCtrlLoading } = useSWR(
    hostnames.length > 0
      ? ['observations-ctrl', hostnames, ctrlRange.since, ctrlRange.until]
      : null,
    ctrlFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )

  const groups = useMemo(
    () => (observations ? groupByTarget(observations, ctrl ?? []) : []),
    [observations, ctrl],
  )

  const chart = useMemo(
    () => chartWindow(measurementUid, measurementStartTime),
    [measurementUid, measurementStartTime],
  )

  const probeASN = Number(String(probeAsn).replace(/^AS/, ''))

  if (isLoading)
    return (
      <div className="flex justify-center my-8">
        <SpinLoader />
      </div>
    )

  if (error) {
    return (
      <div className="bg-gray-100 p-4 my-8">
        <FormattedMessage
          id="Measurement.Observations.Error"
          values={{ error: error.message }}
        />
      </div>
    )
  }

  // Observations are generated from new measurements once an hour, so a recent
  // measurement may not have any yet
  if (groups.length === 0) {
    return (
      <BlockText className="my-8">
        <FormattedMessage id="Measurement.Observations.None" />
      </BlockText>
    )
  }

  return (
    <div>
      <p>
        <FormattedMessage
          id="Measurement.Observations.Summary"
          values={{
            observations: observations?.length ?? 0,
            targets: groups.length,
          }}
        />
      </p>
      {groups.map((group) => (
        <TargetSection
          key={group.key}
          group={group}
          probeASN={probeASN}
          chartSince={chart.since}
          chartUntil={chart.until}
          isCtrlLoading={isCtrlLoading && hostnames.length > 0}
        />
      ))}
    </div>
  )
}

export default ObservationsDetails
