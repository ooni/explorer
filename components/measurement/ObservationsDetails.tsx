import BlockText from 'components/BlockText'
import SpinLoader from 'components/vendor/SpinLoader'
import { useMemo } from 'react'
import { FormattedMessage } from 'react-intl'
import useSWR from 'swr'
import { useObservations } from './hooks'
import type { Measurement } from './measurement'
import { fetchCtrlGroundTruth } from './observations/api'
import { chartWindow, ctrlWindow, groupByTarget } from './observations/derive'
import TargetSection, {
  INDEX_ANCHOR_ID,
  TargetName,
  targetAnchorId,
} from './observations/TargetSection'

const ctrlFetcher = ([, hostnames, since, until]: [
  string,
  string[],
  string,
  string,
]) => fetchCtrlGroundTruth(hostnames, since, until)

const ObservationsDetails = ({ measurement }: { measurement: Measurement }) => {
  const { uid, startTime, probeAsn } = measurement
  const { data: observations, error, isLoading } = useObservations(measurement)
  const hostnames = useMemo(
    () =>
      [
        ...new Set((observations ?? []).map((o) => o.hostname).filter(Boolean)),
      ] as string[],
    [observations],
  )

  const ctrlRange = useMemo(() => ctrlWindow(uid, startTime), [uid, startTime])

  const { data: ctrl, isLoading: isCtrlLoading } = useSWR(
    hostnames.length > 0
      ? ['observations-ctrl', hostnames, ctrlRange.since, ctrlRange.until]
      : null,
    ctrlFetcher,
  )

  const groups = useMemo(
    () => (observations ? groupByTarget(observations, ctrl ?? []) : []),
    [observations, ctrl],
  )

  const chart = useMemo(() => chartWindow(uid, startTime), [uid, startTime])

  const probeASN = Number(probeAsn.replace(/^AS/, ''))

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

  if (groups.length === 0) {
    return (
      <BlockText className="my-8">
        <FormattedMessage id="Measurement.Observations.None" />
      </BlockText>
    )
  }

  return (
    <div>
      <nav id={INDEX_ANCHOR_ID} className="max-w-[560px] scroll-mt-4">
        <p className="pb-2.5 text-sm text-gray-700">
          <FormattedMessage
            id="Measurement.Observations.Summary"
            values={{
              observations: observations?.length ?? 0,
              targets: groups.length,
            }}
          />
        </p>
        <ul className="list-none ps-0 border-b border-gray-300">
          {groups.map((group) => (
            <li
              key={group.key}
              className="flex items-baseline justify-between gap-4 border-t border-gray-300 py-2.5"
            >
              <a
                href={`#${targetAnchorId(group)}`}
                className="font-mono break-all"
              >
                <TargetName group={group} />
              </a>
              <span className="text-sm whitespace-nowrap text-gray-700">
                <FormattedMessage
                  id="Measurement.Observations.ObservationCount"
                  values={{ count: group.observations.length }}
                />
              </span>
            </li>
          ))}
        </ul>
      </nav>
      {groups.map((group, i) => (
        <TargetSection
          key={group.key}
          group={group}
          position={i + 1}
          total={groups.length}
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
