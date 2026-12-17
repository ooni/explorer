import { useIntl } from 'react-intl'
import { DetailsBoxTable } from './DetailsBox'
import {
  useMeasurementFeedback,
  useObservations,
  useRawMeasurement,
} from './hooks'
import type { Measurement } from './measurement'
import type { WebObservation } from './observations/types'
import type { RawMeasurementData } from './types'

type CommonDetailsFields = {
  software_name?: string | null
  software_version?: string | null
  engine_name?: string | null
  engine_version?: string | null
  platform?: string | null
  resolver_asn?: string | number | null
  resolver_ip?: string | null
  resolver_network_name?: string | null
}

function commonDetailsFromObservation(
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

function commonDetailsFromRaw(
  m?: RawMeasurementData | null,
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

const CommonDetails = ({ measurement }: { measurement: Measurement }) => {
  const intl = useIntl()
  const { data: observations } = useObservations(measurement)
  const { data: rawMeasurement } = useRawMeasurement(measurement)
  const { data: feedback } = useMeasurementFeedback(measurement.uid)

  const {
    software_name,
    software_version,
    engine_name,
    engine_version,
    platform,
    resolver_asn,
    resolver_ip,
    resolver_network_name,
  } = measurement.usesObservations
    ? commonDetailsFromObservation(observations?.[0])
    : commonDetailsFromRaw(rawMeasurement)

  const label = (name: string) =>
    intl.formatMessage({ id: `Measurement.CommonDetails.Label.${name}` })
  const unavailable = intl.formatMessage({
    id: 'Measurement.CommonDetails.Value.Unavailable',
  })
  const row = (name: string, value?: string | number | null) => ({
    label: label(name),
    value: value || unavailable,
  })

  const showResolver = Boolean(
    resolver_asn || resolver_ip || resolver_network_name,
  )
  const resolverItems = [
    row('ResolverASN', resolver_asn),
    row('ResolverIP', resolver_ip),
    row('ResolverNetworkName', resolver_network_name),
  ]

  const showDetails = Boolean(
    platform && software_name && software_version && engine_name,
  )
  const detailsItems = [
    row('MsmtID', measurement.uid),
    row('ReportID', measurement.reportId),
    row('Platform', platform),
    row('Software', withVersion(software_name, software_version)),
    row('Engine', withVersion(engine_name, engine_version)),
  ]

  const feedbackItems = Object.entries(feedback?.summary ?? {}).map(
    ([key, value]) => ({
      label: intl.formatMessage({ id: `Measurement.Feedback.${key}` }),
      value,
    }),
  )

  return (
    <>
      {showResolver && (
        <DetailsBoxTable title={label('Resolver')} items={resolverItems} />
      )}
      {showDetails && (
        <DetailsBoxTable items={detailsItems} className="bg-gray-200" />
      )}
      {feedbackItems.length > 0 && (
        <DetailsBoxTable title={label('UserFeedback')} items={feedbackItems} />
      )}
    </>
  )
}

export default CommonDetails
