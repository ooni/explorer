// The parts of a raw measurement (/api/v1/raw_measurement) the page reads
export type RawMeasurementData = {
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
