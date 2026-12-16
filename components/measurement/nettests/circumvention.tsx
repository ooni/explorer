import type { ReactNode } from 'react'
import { MdCheckCircle, MdTimer } from 'react-icons/md'
import { FormattedMessage } from 'react-intl'
import {
  byOutcome,
  type DetailsProps,
  fromMessages,
  type Nettest,
} from './shared'

type BootstrapTestKeys = {
  failure?: string | null
  bootstrap_time?: number | null
}

const AccessPointStatus = ({
  icon,
  label,
  ok,
  content,
}: {
  icon?: ReactNode
  label: ReactNode
  ok: boolean
  content?: ReactNode
}) => (
  <div>
    {icon}
    <div className="font-bold text-xs">{label}</div>
    <div className={`${ok ? '' : 'text-yellow-1000'} text-2xl font-extralight`}>
      {content === undefined ? (
        <FormattedMessage id={ok ? 'General.OK' : 'General.Failed'} />
      ) : (
        content
      )}
    </div>
  </div>
)

const BootstrapTime = ({
  labelId,
  seconds,
}: {
  labelId: string
  seconds: number | null | undefined
}) => (
  <AccessPointStatus
    icon={<MdTimer />}
    label={<FormattedMessage id={labelId} />}
    content={Number(seconds).toFixed(2)}
    ok
  />
)

export const tor = byOutcome({
  usesObservations: true,
  error: {
    hero: 'Measurement.Status.Hint.Tor.Error',
    summary: 'Measurement.Details.SummaryText.Tor.Error',
    metadata: 'Measurement.Metadata.Tor',
  },
  anomaly: {
    hero: 'Measurement.Status.Hint.Tor.Blocked',
    summary: 'Measurement.Details.SummaryText.Tor.Blocked',
    metadata: 'Measurement.Metadata.Tor',
  },
  reachable: {
    hero: 'Measurement.Status.Hint.Tor.Reachable',
    summary: 'Measurement.Details.SummaryText.Tor.OK',
    metadata: 'Measurement.Metadata.Tor',
  },
})

export const torSnowflake = byOutcome({
  error: {
    hero: 'Measurement.Status.Hint.TorSnowflake.Error',
    summary: 'Measurement.Details.SummaryText.TorSnowflake.Error',
    metadata: 'Measurement.Metadata.TorSnowflake.Error',
  },
  anomaly: {
    hero: 'Measurement.Status.Hint.TorSnowflake.Blocked',
    summary: 'Measurement.Details.SummaryText.TorSnowflake.Blocked',
    metadata: 'Measurement.Metadata.TorSnowflake.UnReachable',
  },
  reachable: {
    hero: 'Measurement.Status.Hint.TorSnowflake.Reachable',
    summary: 'Measurement.Details.SummaryText.TorSnowflake.OK',
    metadata: 'Measurement.Metadata.TorSnowflake.Reachable',
  },
  Details: ({ outcome, testKeys }: DetailsProps) => {
    const { failure, bootstrap_time } = testKeys as BootstrapTestKeys
    if (outcome.isAnomaly) {
      return (
        <AccessPointStatus
          label={
            <FormattedMessage id="Measurement.Details.TorSnowflake.Error.Label" />
          }
          content={failure}
          ok
        />
      )
    }
    if (outcome.isFailure || bootstrap_time === null) return null
    return (
      <BootstrapTime
        labelId="Measurement.Details.TorSnowflake.BootstrapTime.Label"
        seconds={bootstrap_time}
      />
    )
  },
})

export const vanillaTor = byOutcome({
  heroIsLabel: true,
  anomaly: {
    hero: 'Measurement.Hero.Status.TorVanilla.Blocked',
    summary: 'Measurement.Details.SummaryText.TorVanilla.Blocked',
    metadata: 'Measurement.Metadata.VanillaTor.UnReachable',
  },
  reachable: {
    hero: 'Measurement.Hero.Status.TorVanilla.Reachable',
    summary: 'Measurement.Details.SummaryText.TorVanilla.Reachable',
    metadata: 'Measurement.Metadata.VanillaTor.Reachable',
  },
  Details: ({ outcome }: DetailsProps) => (
    <div className="container">
      <div className="flex">
        <AccessPointStatus
          icon={<MdCheckCircle />}
          label={
            <FormattedMessage id="Measurement.Details.VanillaTor.Endpoint.Label.Reachability" />
          }
          ok={!outcome.isAnomaly}
        />
      </div>
    </div>
  ),
})

// Psiphon reports a failure as an anomaly, not as an error
export const psiphon: Nettest = {
  interpret: (context) => {
    const { failure, bootstrap_time } = context.testKeys as BootstrapTestKeys
    if (!failure) {
      return fromMessages(context, 'reachable', {
        hero: 'Measurement.Status.Hint.Psiphon.Reachable',
        summary: 'Measurement.Details.SummaryText.Psiphon.OK',
        metadata: 'Measurement.Metadata.Psiphon.Reachable',
      })
    }
    return bootstrap_time === 0
      ? fromMessages(context, 'anomaly', {
          hero: 'Measurement.Status.Hint.Psiphon.BootstrappingError',
          summary: 'Measurement.Details.SummaryText.Psiphon.BootstrappingError',
          metadata: 'Measurement.Metadata.Psiphon.UnReachable',
        })
      : fromMessages(context, 'anomaly', {
          hero: 'Measurement.Status.Hint.Psiphon.Blocked',
          summary: 'Measurement.Details.SummaryText.Psiphon.Blocked',
          metadata: 'Measurement.Metadata.Psiphon.UnReachable',
        })
  },
  Details: ({ testKeys }: DetailsProps) => {
    const { bootstrap_time } = testKeys as BootstrapTestKeys
    return bootstrap_time ? (
      <BootstrapTime
        labelId="Measurement.Details.Psiphon.BootstrapTime.Label"
        seconds={bootstrap_time}
      />
    ) : null
  },
}
