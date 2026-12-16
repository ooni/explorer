import { FormattedMessage } from 'react-intl'
import { DetailsBox } from '../DetailsBox'
import { type Endpoint, hasHTTP, hasTCP, hasTLS, type Target } from './model'
import type { WebObservation } from './types'
import {
  AsnLabel,
  Chips,
  DataTable,
  formatMs,
  NoData,
  StatusMark,
  useFormatNumber,
} from './ui'

const httpRequest = (o: WebObservation) =>
  `${o.http_request_method ? `${o.http_request_method} ` : ''}${o.http_request_url ?? ''}`

const HttpStatus = ({ o }: { o: WebObservation }) => (
  <FormattedMessage
    id="Measurement.Observations.HttpStatus"
    values={{ status: o.http_response_status_code ?? '?' }}
  />
)

const Bytes = ({ bytes }: { bytes: number }) => {
  const fmt = useFormatNumber()
  return (
    <FormattedMessage
      id="Measurement.Observations.Bytes"
      values={{ bytes: fmt(bytes) }}
    />
  )
}

// How many control measurements of the endpoint succeeded and failed
const ControlCounts = ({
  success,
  failure,
  missing,
}: {
  success?: number
  failure?: number
  missing: boolean
}) => {
  const fmt = useFormatNumber()
  return (
    <div className="text-xs mt-0.5">
      {missing ? (
        <FormattedMessage id="Measurement.Observations.Control.NoData" />
      ) : (
        <FormattedMessage
          id="Measurement.Observations.Control.Counts"
          values={{
            ok: <strong>{fmt(success ?? 0)}</strong>,
            failed: <strong>{fmt(failure ?? 0)}</strong>,
          }}
        />
      )}
    </div>
  )
}

const EndpointCell = ({
  endpoint: { observation: o, chips },
  showHostname,
}: {
  endpoint: Endpoint
  showHostname: boolean
}) => (
  <>
    <div className="font-mono text-xs">
      {o.ip}
      {o.port != null ? `:${o.port}` : ''}
    </div>
    {showHostname && o.hostname && o.hostname !== o.ip && (
      <div className="text-xs font-mono">{o.hostname}</div>
    )}
    <AsnLabel asn={o.ip_asn} orgName={o.ip_as_org_name} />
    <div className="mt-0.5 space-x-1">
      <Chips kinds={chips} />
    </div>
  </>
)

const TcpCell = ({
  endpoint: { observation: o, ctrl },
}: {
  endpoint: Endpoint
}) => (
  <>
    {!hasTCP(o) ? (
      <NoData />
    ) : o.tcp_failure == null && o.tcp_success !== false ? (
      <StatusMark tone="ok">
        <FormattedMessage id="Measurement.Observations.Tcp.Connected" />
      </StatusMark>
    ) : (
      <StatusMark tone="fail">
        {o.tcp_failure ?? (
          <FormattedMessage id="Measurement.Observations.Tcp.Failed" />
        )}
      </StatusMark>
    )}
    <ControlCounts
      missing={!ctrl}
      success={ctrl?.tcp_success_count}
      failure={ctrl?.tcp_failure_count}
    />
  </>
)

const TlsCell = ({
  endpoint: { observation: o, ctrl },
}: {
  endpoint: Endpoint
}) => (
  <>
    {hasTLS(o) ? (
      <div>
        {o.tls_failure == null ? (
          <StatusMark tone="ok">
            <FormattedMessage
              id={
                o.tls_is_certificate_valid === false
                  ? 'Measurement.Observations.Tls.OkBadCert'
                  : 'Measurement.Observations.Tls.Ok'
              }
            />
          </StatusMark>
        ) : (
          <StatusMark tone="fail">{o.tls_failure}</StatusMark>
        )}
        {o.tls_version && (
          <div className="text-xs">
            {o.tls_version}
            {o.tls_server_name ? ` • SNI ${o.tls_server_name}` : ''}
          </div>
        )}
      </div>
    ) : (
      <NoData />
    )}
    <ControlCounts
      missing={!ctrl}
      success={ctrl?.tls_success_count}
      failure={ctrl?.tls_failure_count}
    />
    {ctrl?.tls_consistent && hasTLS(o) && (
      <div className="text-xs">
        <FormattedMessage id="Measurement.Observations.Tls.ConsistentInControl" />
      </div>
    )}
  </>
)

const HttpCell = ({ o }: { o: WebObservation }) => {
  if (!hasHTTP(o)) return <NoData />
  return (
    <div>
      {o.http_failure ? (
        <StatusMark tone="fail">{o.http_failure}</StatusMark>
      ) : (
        <StatusMark tone="ok">
          <HttpStatus o={o} />
        </StatusMark>
      )}
      {o.http_request_url && (
        <div
          className="text-xs font-mono truncate max-w-[220px]"
          title={o.http_request_url}
        >
          {httpRequest(o)}
        </div>
      )}
      {o.http_response_body_length != null && !o.http_failure && (
        <div className="text-xs">
          <Bytes bytes={o.http_response_body_length} />
        </div>
      )}
    </div>
  )
}

export const EndpointsSection = ({ target }: { target: Target }) => {
  if (target.endpoints.length === 0) return null
  const multiHost = target.hostnames.length > 1

  return (
    <DetailsBox
      className="my-0"
      title={<FormattedMessage id="Measurement.Observations.Endpoints" />}
    >
      <DataTable
        rows={target.endpoints}
        rowKey={(e) => e.observation.observation_idx}
        columns={[
          {
            header: 'Measurement.Observations.Table.Endpoint',
            cell: (e) => <EndpointCell endpoint={e} showHostname={multiHost} />,
          },
          {
            header: 'Measurement.Observations.Table.TcpConnect',
            cell: (e) => <TcpCell endpoint={e} />,
          },
          {
            header: 'Measurement.Observations.Table.TlsHandshake',
            cell: (e) => <TlsCell endpoint={e} />,
          },
          {
            header: 'Measurement.Observations.Table.HttpRequest',
            cell: (e) => <HttpCell o={e.observation} />,
          },
        ]}
      />
    </DetailsBox>
  )
}

export const StandaloneHttpSection = ({ target }: { target: Target }) => {
  if (target.standaloneHttp.length === 0) return null

  return (
    <DetailsBox
      className="my-0"
      title={<FormattedMessage id="Measurement.Observations.StandaloneHttp" />}
    >
      <DataTable
        rows={target.standaloneHttp}
        rowKey={(o) => o.observation_idx}
        columns={[
          {
            header: 'Measurement.Observations.Table.Url',
            className: 'font-mono text-xs break-all',
            cell: httpRequest,
          },
          {
            header: 'Measurement.Observations.Table.Result',
            cell: (o) =>
              o.http_failure ? (
                <StatusMark tone="fail">{o.http_failure}</StatusMark>
              ) : (
                <StatusMark tone="ok">
                  <HttpStatus o={o} />
                  {o.http_response_body_length != null && (
                    <>
                      {' • '}
                      <Bytes bytes={o.http_response_body_length} />
                    </>
                  )}
                </StatusMark>
              ),
          },
          {
            header: 'Measurement.Observations.Table.Runtime',
            align: 'end',
            className: 'tabular-nums',
            cell: (o) => formatMs(o.http_runtime),
          },
        ]}
      />
    </DetailsBox>
  )
}
