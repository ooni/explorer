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

  const probeMetadata = [
    ['Platform', platform],
    ['Software', withVersion(software_name, software_version)],
    ['Engine', withVersion(engine_name, engine_version)],
    ['ResolverASN', resolver_asn],
    ['ResolverIP', resolver_ip],
    ['ResolverNetworkName', resolver_network_name],
  ] as const
  const showMetadata = probeMetadata.some(([, value]) => value)
  const metadataItems = [
    ['MsmtID', measurement.uid] as const,
    ...probeMetadata,
  ].map(([name, value]) => ({
    label: intl.formatMessage({
      id: `Measurement.CommonDetails.Label.${name}`,
    }),
    value:
      value ||
      intl.formatMessage({ id: 'Measurement.CommonDetails.Value.Unavailable' }),
  }))

  const feedbackItems = Object.entries(feedback?.summary ?? {}).map(
    ([key, value]) => ({
      label: intl.formatMessage({ id: `Measurement.Feedback.${key}` }),
      value,
    }),
  )

  return (
    <>
      {showMetadata && (
        <DetailsBoxTable
          title={intl.formatMessage({
            id: 'Measurement.CommonDetails.Label.ProbeMetadata',
          })}
          items={metadataItems}
        />
      )}
      {feedbackItems.length > 0 && (
        <DetailsBoxTable
          title={intl.formatMessage({
            id: 'Measurement.CommonDetails.Label.UserFeedback',
          })}
          items={feedbackItems}
        />
      )}
    </>
  )
}

export default CommonDetails
