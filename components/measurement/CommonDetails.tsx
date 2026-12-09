import { useIntl } from 'react-intl'
import { DetailsBoxTable, type DetailsBoxTableItem } from './DetailsBox'
import type { WebObservation } from './observations/types'

export type CommonDetailsFields = {
  software_name?: string | null
  software_version?: string | null
  engine_name?: string | null
  engine_version?: string | null
  platform?: string | null
  resolver_asn?: string | number | null
  resolver_ip?: string | null
  resolver_network_name?: string | null
}

export type RawMeasurement = {
  software_name?: string | null
  software_version?: string | null
  annotations?: {
    engine_name?: string | null
    engine_version?: string | null
    platform?: string | null
    [key: string]: unknown
  } | null
  resolver_asn?: string | number | null
  resolver_ip?: string | null
  resolver_network_name?: string | null
  probe_network_name?: string | null
  test_runtime?: number | null
  test_name?: string
  test_keys?: Record<string, unknown> | null
}

export function commonDetailsFromObservation(
  o?: WebObservation | null,
): CommonDetailsFields {
  if (!o) return {}
  return {
    software_name: o.software_name,
    software_version: o.software_version,
    engine_name: o.engine_name,
    engine_version: o.engine_version,
    platform: o.platform,
    resolver_asn: o.resolver_asn,
    resolver_ip: o.resolver_ip,
    resolver_network_name: o.resolver_as_org_name,
  }
}

export function commonDetailsFromRaw(
  m?: RawMeasurement | null,
): CommonDetailsFields {
  if (!m) return {}
  return {
    software_name: m.software_name,
    software_version: m.software_version,
    engine_name: m.annotations?.engine_name,
    engine_version: m.annotations?.engine_version,
    platform: m.annotations?.platform,
    resolver_asn: m.resolver_asn,
    resolver_ip: m.resolver_ip,
    resolver_network_name: m.resolver_network_name,
  }
}

// "name (version)", or just the name when there is no version
const withVersion = (name?: string | null, version?: string | null) =>
  name && version ? `${name} (${version})` : name

type CommonDetailsProps = {
  details?: CommonDetailsFields
  reportId?: string
  measurementUid?: string
  userFeedbackItems?: DetailsBoxTableItem[]
}

const CommonDetails = ({
  details = {},
  reportId,
  measurementUid,
  userFeedbackItems = [],
}: CommonDetailsProps) => {
  const {
    software_name,
    software_version,
    engine_name,
    engine_version,
    platform,
    resolver_asn,
    resolver_ip,
    resolver_network_name,
  } = details

  const intl = useIntl()
  const label = (name: string) =>
    intl.formatMessage({ id: `Measurement.CommonDetails.Label.${name}` })
  const unavailable = intl.formatMessage({
    id: 'Measurement.CommonDetails.Value.Unavailable',
  })

  const showResolver = Boolean(
    resolver_asn || resolver_ip || resolver_network_name,
  )
  const resolverItems = [
    { label: label('ResolverASN'), value: resolver_asn ?? unavailable },
    { label: label('ResolverIP'), value: resolver_ip ?? unavailable },
    {
      label: label('ResolverNetworkName'),
      value: resolver_network_name ?? unavailable,
    },
  ]

  const showDetails = Boolean(
    platform && software_name && software_version && engine_name,
  )
  const detailsItems = [
    { label: label('MsmtID'), value: measurementUid ?? unavailable },
    { label: label('ReportID'), value: reportId ?? unavailable },
    { label: label('Platform'), value: platform || unavailable },
    {
      label: label('Software'),
      value: withVersion(software_name, software_version) || unavailable,
    },
    {
      label: label('Engine'),
      value: withVersion(engine_name, engine_version) || unavailable,
    },
  ]

  return (
    <>
      {showResolver && (
        <DetailsBoxTable title={label('Resolver')} items={resolverItems} />
      )}
      {showDetails && (
        <DetailsBoxTable items={detailsItems} className="bg-gray-200" />
      )}
      {userFeedbackItems.length > 0 && (
        <DetailsBoxTable
          title={label('UserFeedback')}
          items={userFeedbackItems}
        />
      )}
    </>
  )
}

export default CommonDetails
