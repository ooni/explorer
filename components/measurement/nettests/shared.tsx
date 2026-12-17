import type { ComponentType, ReactNode } from 'react'
import { FormattedMessage, type IntlShape } from 'react-intl'
import type { Measurement, Outcome, Status } from '../measurement'

export type HeroStatus = Status | 'default'

export type InterpretContext = {
  measurement: Measurement
  testKeys: Record<string, unknown>
  intl: IntlShape
  country: string
  date: string
  summary: (id: string) => ReactNode
  metadata: (
    id: string,
    values?: Record<string, string | null | undefined>,
  ) => string
}

export type Interpretation = {
  status: HeroStatus
  icon?: ReactNode
  label?: ReactNode
  hero?: ReactNode
  summary?: ReactNode
  metadata?: string
}

export type DetailsProps = {
  outcome: Outcome
  testKeys: Record<string, unknown>
}

export type Nettest = {
  usesObservations?: boolean
  interpret: (context: InterpretContext) => Interpretation
  Details?: ComponentType<DetailsProps>
}

type Messages = { hero: string; summary?: string; metadata?: string }

export const fromMessages = (
  { summary, metadata }: InterpretContext,
  status: HeroStatus,
  messages: Messages,
  { heroIsLabel = false } = {},
): Interpretation => {
  const hero = <FormattedMessage id={messages.hero} />
  return {
    status,
    ...(heroIsLabel ? { label: hero } : { hero }),
    summary: messages.summary && summary(messages.summary),
    metadata: messages.metadata && metadata(messages.metadata),
  }
}

export const byOutcome = ({
  usesObservations,
  heroIsLabel,
  isAnomaly = ({ measurement }) => measurement.outcome.isAnomaly,
  error,
  anomaly,
  reachable,
  Details,
}: {
  usesObservations?: boolean
  heroIsLabel?: boolean
  isAnomaly?: (context: InterpretContext) => boolean
  error?: Messages
  anomaly: Messages
  reachable: Messages
  Details?: ComponentType<DetailsProps>
}): Nettest => ({
  usesObservations,
  Details,
  interpret: (context) => {
    if (error && context.measurement.outcome.isFailure) {
      return fromMessages(context, 'error', error, { heroIsLabel })
    }
    return isAnomaly(context)
      ? fromMessages(context, 'anomaly', anomaly, { heroIsLabel })
      : fromMessages(context, 'reachable', reachable, { heroIsLabel })
  },
})

export const StatusInfo = ({
  title,
  message,
}: {
  title: ReactNode
  message?: string
}) => (
  <div className="flex flex-col">
    <div className="text-center text-2xl md:text-3xl break-words">
      {' '}
      {title}{' '}
    </div>
    {message && (
      <div className="text-center text-lg font-bold mt-3 whitespace-pre">
        {' '}
        {message}{' '}
      </div>
    )}
  </div>
)
