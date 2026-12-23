import SpinLoader from 'components/vendor/SpinLoader'
import { FormattedMessage } from 'react-intl'
import { DetailsBox } from '../DetailsBox'
import type { ControlResolution, DnsQuery, Target } from './model'
import {
  AsnLabel,
  Chips,
  DataTable,
  formatMs,
  NoData,
  StatusMark,
  UnknownHostname,
  useFormatNumber,
} from './ui'

const DnsAnswer = ({ query }: { query: DnsQuery }) => {
  const { dns_failure, dns_answer } = query.observation
  if (dns_failure) return <StatusMark tone="fail">{dns_failure}</StatusMark>
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="font-mono">{dns_answer ?? <NoData />}</span>
      <Chips kinds={query.chips} />
    </div>
  )
}

const ControlResolutionBlock = ({
  resolution,
  showHostname,
}: {
  resolution: ControlResolution
  showHostname: boolean
}) => {
  const fmt = useFormatNumber()
  const { hostname, counts, probeAnswerCount, probeAnswersInControl, answers } =
    resolution

  return (
    <div>
      {showHostname && (
        <div className="text-xs font-mono font-semibold mb-1">{hostname}</div>
      )}
      {counts && (
        <p className="text-xs mb-1">
          <FormattedMessage
            id="Measurement.Observations.Control.DnsCounts"
            values={{
              ok: <strong>{fmt(counts.dns_success_count)}</strong>,
              nxdomain: <strong>{fmt(counts.dns_nxdomain_count)}</strong>,
              other: <strong>{fmt(counts.dns_other_failure_count)}</strong>,
            }}
          />
        </p>
      )}
      {probeAnswerCount > 0 && (
        <p className="text-xs mb-2">
          <StatusMark tone={probeAnswersInControl > 0 ? 'ok' : 'warn'}>
            <FormattedMessage
              id="Measurement.Observations.Control.ProbeAnswersInControl"
              values={{
                common: probeAnswersInControl,
                total: probeAnswerCount,
              }}
            />
          </StatusMark>
        </p>
      )}
      <ul className="space-y-1 list-none m-0 p-0">
        {answers.map(({ entry, seenByProbe, chips }) => (
          <li
            key={entry.ip + String(entry.port)}
            className={`text-xs ${seenByProbe ? 'font-medium' : ''}`}
          >
            <span className="font-mono">{entry.ip}</span>
            {' • '}
            <AsnLabel asn={entry.asn} orgName={entry.as_org_name} />
            <span className="ms-1 space-x-1">
              <Chips kinds={chips} />
            </span>
          </li>
        ))}
        {answers.length === 0 && (
          <li className="text-xs">
            <FormattedMessage id="Measurement.Observations.Control.NoDnsAnswers" />
          </li>
        )}
      </ul>
    </div>
  )
}

const DnsSection = ({
  target,
  isCtrlLoading,
}: {
  target: Target
  isCtrlLoading: boolean
}) => {
  const { resolvers, controlResolutions, hasControl } = target
  const multiHost = target.hostnames.length > 1
  if (resolvers.length === 0 && !hasControl) return null

  return (
    <DetailsBox
      className="my-0"
      title={<FormattedMessage id="Measurement.Observations.DnsQueries" />}
    >
      <div className="grid gap-4 md:grid-cols-[1fr_minmax(220px,0.6fr)]">
        <div className="space-y-4">
          {resolvers.length === 0 && (
            <p className="text-gray-600">
              <FormattedMessage id="Measurement.Observations.NoDnsQueries" />
            </p>
          )}
          {resolvers.map((resolver) => (
            <div key={resolver.key}>
              <div className="py-1.5 text-xs font-semibold uppercase tracking-[.04em] text-gray-700">
                <FormattedMessage
                  id="Measurement.Observations.Resolver"
                  values={{ engine: resolver.name }}
                />
              </div>
              <DataTable
                rows={resolver.queries}
                rowKey={(q) => q.observation.observation_idx}
                columns={[
                  multiHost && {
                    header: 'Measurement.Observations.Table.Host',
                    className: 'font-mono',
                    cell: (q) => q.hostname || <UnknownHostname />,
                  },
                  {
                    header: 'Measurement.Observations.Table.Type',
                    className: 'font-mono',
                    cell: (q) => q.observation.dns_query_type ?? <NoData />,
                  },
                  {
                    header: 'Measurement.Observations.Table.Answer',
                    cell: (q) => <DnsAnswer query={q} />,
                  },
                  {
                    header: 'Measurement.Observations.Table.Network',
                    cell: (q) => (
                      <AsnLabel
                        asn={q.observation.dns_answer_asn}
                        orgName={q.observation.dns_answer_as_org_name}
                      />
                    ),
                  },
                  {
                    header: 'Measurement.Observations.Table.Time',
                    align: 'end',
                    className: 'tabular-nums',
                    cell: (q) => formatMs(q.observation.dns_t),
                  },
                ]}
              />
            </div>
          ))}
        </div>
        <aside className="border-t md:border-t-0 md:border-s border-gray-300 pt-3 md:pt-0 md:ps-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide mb-2">
            <FormattedMessage id="Measurement.Observations.ControlResolution" />
          </h4>
          {isCtrlLoading ? (
            <div className="flex justify-center py-4">
              <SpinLoader />
            </div>
          ) : controlResolutions.length === 0 ? (
            <p>
              <FormattedMessage id="Measurement.Observations.Control.NoHostnames" />
            </p>
          ) : (
            <div className="space-y-3">
              {controlResolutions.map((resolution) => (
                <ControlResolutionBlock
                  key={resolution.hostname}
                  resolution={resolution}
                  showHostname={multiHost}
                />
              ))}
            </div>
          )}
        </aside>
      </div>
    </DetailsBox>
  )
}

export default DnsSection
