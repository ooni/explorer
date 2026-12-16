import BlockText from 'components/BlockText'
import SpinLoader from 'components/vendor/SpinLoader'
import { FormattedMessage } from 'react-intl'
import useSWR from 'swr'
import { useObservations } from '../hooks'
import type { Measurement } from '../measurement'
import { fetchCtrlGroundTruth } from './api'
import DnsSection from './DnsSection'
import { EndpointsSection, StandaloneHttpSection } from './EndpointsSection'
import FailuresOverTime from './FailuresOverTime'
import {
  chartWindow,
  ctrlWindow,
  observedHostnames,
  type Target,
  toTargets,
} from './model'
import { UnknownHostname } from './ui'

const INDEX_ANCHOR_ID = 'observations-index'

type CtrlKey = ['observations-ctrl', string[], string, string]

const fetchCtrl = ([, hostnames, since, until]: CtrlKey) =>
  fetchCtrlGroundTruth(hostnames, since, until)

const TargetName = ({ target }: { target: Target }) => (
  <>{target.title || <UnknownHostname />}</>
)

const ObservationCount = ({ target }: { target: Target }) => (
  <FormattedMessage
    id="Measurement.Observations.ObservationCount"
    values={{ count: target.observations.length }}
  />
)

const TargetSection = ({
  target,
  position,
  total,
  probeASN,
  chart,
  isCtrlLoading,
}: {
  target: Target
  position: number
  total: number
  probeASN: number
  chart: { since: string; until: string }
  isCtrlLoading: boolean
}) => {
  const { hostnames, title } = target
  const showHostnames =
    hostnames.length > 0 && !(hostnames.length === 1 && hostnames[0] === title)

  return (
    <section
      id={target.anchorId}
      className="mt-7 flex scroll-mt-4 flex-col gap-3"
    >
      <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1.5 border-t-4 border-gray-900 pt-3.5">
        <span className="text-xs font-bold uppercase tracking-[.08em] text-gray-700">
          <FormattedMessage
            id="Measurement.Observations.TargetPosition"
            values={{ position, total }}
          />
        </span>
        <h2 className="basis-full font-mono text-3xl leading-[1.2] font-bold break-all">
          <TargetName target={target} />
        </h2>
        <span className="text-[15px] text-gray-700">
          {showHostnames && (
            <>
              <span className="font-mono">{hostnames.join(', ')}</span> •{' '}
            </>
          )}
          <ObservationCount target={target} />
        </span>
        <a href={`#${INDEX_ANCHOR_ID}`} className="ms-auto text-sm">
          <FormattedMessage id="Measurement.Observations.BackToIndex" />
        </a>
      </div>
      <div className="ms-3.5 flex flex-col gap-2.5 border-s-2 border-gray-300 ps-[18px]">
        <DnsSection target={target} isCtrlLoading={isCtrlLoading} />
        <EndpointsSection target={target} />
        <StandaloneHttpSection target={target} />
        <FailuresOverTime
          hostnames={hostnames}
          probeASN={probeASN}
          resolverASN={target.resolverAsn}
          since={chart.since}
          until={chart.until}
        />
      </div>
    </section>
  )
}

const Observations = ({ measurement }: { measurement: Measurement }) => {
  const { uid, startTime, probeAsn } = measurement
  const { data: observations, error, isLoading } = useObservations(measurement)
  const hostnames = observedHostnames(observations ?? [])
  const ctrlRange = ctrlWindow(uid, startTime)
  const { data: ctrl, isLoading: isCtrlLoading } = useSWR(
    hostnames.length > 0
      ? ([
          'observations-ctrl',
          hostnames,
          ctrlRange.since,
          ctrlRange.until,
        ] satisfies CtrlKey)
      : null,
    fetchCtrl,
  )

  if (isLoading)
    return (
      <div className="flex justify-center my-8">
        <SpinLoader />
      </div>
    )

  if (error)
    return (
      <div className="bg-gray-100 p-4 my-8">
        <FormattedMessage
          id="Measurement.Observations.Error"
          values={{ error: error.message }}
        />
      </div>
    )

  const targets = toTargets(observations ?? [], ctrl ?? [])
  if (targets.length === 0)
    return (
      <BlockText className="my-8">
        <FormattedMessage id="Measurement.Observations.None" />
      </BlockText>
    )

  const chart = chartWindow(uid, startTime)
  const probeASN = Number(probeAsn.replace(/^AS/, ''))

  return (
    <div>
      <nav id={INDEX_ANCHOR_ID} className="max-w-[560px] scroll-mt-4">
        <p className="pb-2.5 text-sm text-gray-700">
          <FormattedMessage
            id="Measurement.Observations.Summary"
            values={{
              observations: observations?.length ?? 0,
              targets: targets.length,
            }}
          />
        </p>
        <ul className="list-none ps-0 border-b border-gray-300">
          {targets.map((target) => (
            <li
              key={target.key}
              className="flex items-baseline justify-between gap-4 border-t border-gray-300 py-2.5"
            >
              <a href={`#${target.anchorId}`} className="font-mono break-all">
                <TargetName target={target} />
              </a>
              <span className="text-sm whitespace-nowrap text-gray-700">
                <ObservationCount target={target} />
              </span>
            </li>
          ))}
        </ul>
      </nav>
      {targets.map((target, i) => (
        <TargetSection
          key={target.key}
          target={target}
          position={i + 1}
          total={targets.length}
          probeASN={probeASN}
          chart={chart}
          isCtrlLoading={isCtrlLoading}
        />
      ))}
    </div>
  )
}

export default Observations
