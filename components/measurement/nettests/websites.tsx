import Link from 'next/link'
import type { ReactNode } from 'react'
import { FormattedMessage } from 'react-intl'
import { hostnameFromUrl } from 'utils'
import { useIsEmbeddedView } from '../EmbeddedView'
import type { Outcome } from '../measurement'
import StatusInfo from '../StatusInfo'
import type { Nettest } from './shared'

const blockingReasons: Record<string, string> = {
  'http-diff':
    'Measurement.SummaryText.Websites.Anomaly.BlockingReason.HTTP-diff',
  'http-failure':
    'Measurement.SummaryText.Websites.Anomaly.BlockingReason.HTTP-failure',
  dns: 'Measurement.SummaryText.Websites.Anomaly.BlockingReason.DNS',
  tcp_ip: 'Measurement.SummaryText.Websites.Anomaly.BlockingReason.TCP',
}

const messages = {
  error: {
    summary: 'Measurement.SummaryText.Websites.Failed',
    metadata: 'Measurement.Metadata.WebConnectivity.Failed',
  },
  confirmed: {
    summary: 'Measurement.SummaryText.Websites.ConfirmedBlocked',
    metadata: 'Measurement.Metadata.WebConnectivity.ConfirmedBlocked',
  },
  anomaly: {
    summary: 'Measurement.SummaryText.Websites.Anomaly',
    metadata: 'Measurement.Metadata.WebConnectivity.Anomaly',
  },
  reachable: {
    summary: 'Measurement.SummaryText.Websites.Accessible',
    metadata: 'Measurement.Metadata.WebConnectivity.Accessible',
  },
  down: {
    summary: 'Measurement.SummaryText.Websites.Down',
    metadata: 'Measurement.Metadata.WebConnectivity.Down',
  },
}

// Measurements without a pipeline analysis can only be told apart by their
// flags; the ones that are none of these failed to be measured
// See: https://github.com/ooni/explorer/issues/426#issuecomment-612094244
const websiteStatus = ({
  status,
  isFailure,
  isConfirmed,
  isAnomaly,
}: Outcome) => {
  if (isFailure) return 'error'
  if (isConfirmed) return 'confirmed'
  if (isAnomaly) return 'anomaly'
  if (status === 'reachable' || status === 'down') return status
  return 'error'
}

const DomainLink = ({ input }: { input: string | null }) =>
  useIsEmbeddedView() ? (
    input
  ) : (
    <Link
      className="text-white underline hover:text-white"
      href={`/domain/${hostnameFromUrl(input)}`}
    >
      {input}
    </Link>
  )

const SearchLink = ({ input }: { input: string | null }) =>
  useIsEmbeddedView() ? (
    input
  ) : (
    <Link
      href={`${process.env.NEXT_PUBLIC_EXPLORER_URL}/search?input=${input}`}
      className="inline"
      style={{ direction: 'ltr' }}
    >
      {input}
    </Link>
  )

const DocsLink = ({ children }: { children: ReactNode }) =>
  useIsEmbeddedView() ? (
    children
  ) : (
    <a href="https://ooni.org/support/faq/#why-do-false-positives-occur">
      {children}
    </a>
  )

export const webConnectivity: Nettest = {
  usesObservations: true,
  interpret: ({ measurement, intl, country, date, metadata }) => {
    const { input, probeAsn, outcome } = measurement
    const status = websiteStatus(outcome)
    const reasonId =
      status === 'anomaly' && outcome.blockingType
        ? blockingReasons[outcome.blockingType]
        : undefined
    const reason = reasonId ? intl.formatMessage({ id: reasonId }) : null

    return {
      status,
      hero: (
        <StatusInfo
          title={<DomainLink input={input} />}
          message={reason ?? undefined}
        />
      ),
      summary: (
        <FormattedMessage
          id={messages[status].summary}
          values={{
            date,
            WebsiteURL: <SearchLink input={input} />,
            network: probeAsn,
            country,
            reason,
            'link-to-docs': (chunks: ReactNode) => (
              <DocsLink>{chunks}</DocsLink>
            ),
          }}
        />
      ),
      metadata: metadata(messages[status].metadata, {
        hostname: hostnameFromUrl(input),
        reason,
      }),
    }
  },
}
