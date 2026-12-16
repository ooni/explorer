import { colors } from 'ooni-components'
import type {
  AggregationEntry,
  CtrlGroundTruthEntry,
  WebObservation,
} from './types'

// Annotations the control (or the observation itself) adds to an IP
export type ChipKind =
  | 'inControlDns'
  | 'notInControlDns'
  | 'tlsConsistent'
  | 'notTlsConsistent'
  | 'cloud'
  | 'bogon'
  | 'probeAnswer'

export type DnsQuery = {
  observation: WebObservation
  hostname: string
  chips: ChipKind[]
}

export type Resolver = {
  key: string
  name: string
  queries: DnsQuery[]
}

export type Endpoint = {
  observation: WebObservation
  ctrl: CtrlGroundTruthEntry | undefined
  chips: ChipKind[]
}

export type ControlResolution = {
  hostname: string
  counts: CtrlGroundTruthEntry | undefined
  probeAnswerCount: number
  probeAnswersInControl: number
  answers: {
    entry: CtrlGroundTruthEntry
    seenByProbe: boolean
    chips: ChipKind[]
  }[]
}

// Observations of one thing the experiment tested, e.g. "signal/chat". Not
// every test sets a target_id (web_connectivity does not), so rows without
// one are grouped by hostname. The control has no target_id at all and is
// always matched by hostname.
export type Target = {
  key: string
  title: string
  anchorId: string
  hostnames: string[]
  observations: WebObservation[]
  resolverAsn: number | null
  resolvers: Resolver[]
  // One row per observation with an ip:port, keeping its TCP, TLS and HTTP
  // results together
  endpoints: Endpoint[]
  // HTTP requests that could not be tied to an endpoint
  standaloneHttp: WebObservation[]
  hasControl: boolean
  controlResolutions: ControlResolution[]
}

const hasDNS = (o: WebObservation) =>
  o.dns_query_type != null || o.dns_failure != null || o.dns_answer != null

export const hasTCP = (o: WebObservation) =>
  o.ip != null && (o.tcp_success != null || o.tcp_failure != null)

export const hasTLS = (o: WebObservation) =>
  o.tls_failure != null ||
  o.tls_version != null ||
  o.tls_cipher_suite != null ||
  o.tls_is_certificate_valid != null ||
  o.tls_handshake_time != null

export const hasHTTP = (o: WebObservation) =>
  o.http_request_url != null || o.http_failure != null

const observationHostname = (o: WebObservation) => {
  if (o.hostname) return o.hostname
  try {
    return o.http_request_url ? new URL(o.http_request_url).hostname : ''
  } catch {
    return ''
  }
}

const groupBy = <T>(items: T[], keyOf: (item: T) => string) => {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return groups
}

export const observedHostnames = (observations: WebObservation[]) =>
  [
    ...new Set(observations.map((o) => o.hostname).filter((h) => !!h)),
  ] as string[]

const SYSTEM_RESOLVER_ENGINES = new Set(['system', 'getaddrinfo'])

// The system resolver's own address is worth showing; others are named by
// their engine alone
const resolverName = (engine: string, queries: WebObservation[]) => {
  const ip = SYSTEM_RESOLVER_ENGINES.has(engine.toLowerCase())
    ? queries.find((q) => q.resolver_ip)?.resolver_ip
    : null
  return ip ? `${engine} (${ip})` : engine
}

// Where a probe's DNS answer stands against the control for the hostname
const answerChips = (
  ctrl: CtrlGroundTruthEntry[],
  ip: string | null,
): ChipKind[] => {
  if (!ip || ctrl.length === 0) return []
  if (ctrl.some((c) => c.in_dns_answers && c.ip === ip)) return ['inControlDns']
  const sameIp = ctrl.filter((c) => c.ip === ip)
  if (sameIp.some((c) => c.tls_consistent)) {
    return ['notInControlDns', 'tlsConsistent']
  }
  if (sameIp.length > 0) return ['notInControlDns', 'notTlsConsistent']
  return ['notInControlDns']
}

// The control entry for an endpoint: same hostname, then same ip:port,
// relaxing to the same ip
const endpointCtrl = (ctrl: CtrlGroundTruthEntry[], o: WebObservation) => {
  const pool = o.hostname ? ctrl.filter((c) => c.hostname === o.hostname) : ctrl
  return (
    pool.find((c) => c.ip === o.ip && c.port === o.port) ??
    pool.find((c) => c.ip === o.ip)
  )
}

const endpointChips = (
  o: WebObservation,
  ctrl: CtrlGroundTruthEntry | undefined,
): ChipKind[] => [
  ...(o.ip_is_bogon ? (['bogon'] as const) : []),
  ...(ctrl
    ? ([ctrl.in_dns_answers ? 'inControlDns' : 'notInControlDns'] as const)
    : []),
  ...(ctrl && !ctrl.tls_consistent ? (['notTlsConsistent'] as const) : []),
  ...(ctrl?.is_cloud_provider ? (['cloud'] as const) : []),
]

const controlResolution = (
  hostname: string,
  ctrl: CtrlGroundTruthEntry[],
  probeAnswers: Set<string>,
): ControlResolution => {
  const answers = ctrl.filter((c) => c.in_dns_answers)
  return {
    hostname,
    counts: ctrl[0],
    probeAnswerCount: probeAnswers.size,
    probeAnswersInControl: [...probeAnswers].filter((ip) =>
      answers.some((c) => c.ip === ip),
    ).length,
    // IPs the probe also got come first
    answers: answers
      .map((entry) => ({ entry, seenByProbe: probeAnswers.has(entry.ip) }))
      .sort(
        (a, b) =>
          Number(b.seenByProbe) - Number(a.seenByProbe) ||
          a.entry.ip.localeCompare(b.entry.ip),
      )
      .map((answer) => ({
        ...answer,
        chips: [
          ...(answer.seenByProbe ? (['probeAnswer'] as const) : []),
          ...(answer.entry.is_cloud_provider ? (['cloud'] as const) : []),
        ],
      })),
  }
}

const toTarget = (
  key: string,
  observations: WebObservation[],
  allCtrl: CtrlGroundTruthEntry[],
): Target => {
  const hostnames = observedHostnames(observations).sort()
  const ctrl = allCtrl.filter((c) => hostnames.includes(c.hostname))
  const ctrlFor = (hostname: string) =>
    ctrl.filter((c) => c.hostname === hostname)

  const dnsQueries = observations.filter(hasDNS)
  const resolvers = [
    ...groupBy(
      dnsQueries,
      (o) =>
        `${o.dns_engine || 'unknown'} ${o.dns_engine_resolver_address || ''}`,
    ).values(),
  ].map((queries) => {
    const engine = queries[0].dns_engine || 'unknown'
    return {
      key: engine + (queries[0].dns_engine_resolver_address || ''),
      name: resolverName(engine, queries),
      queries: queries.map((observation) => {
        const hostname = observationHostname(observation)
        return {
          observation,
          hostname,
          chips: answerChips(ctrlFor(hostname), observation.dns_answer),
        }
      }),
    }
  })

  const isEndpoint = (o: WebObservation) =>
    o.ip != null && (hasTCP(o) || hasTLS(o) || hasHTTP(o))

  const probeAnswers = (hostname: string) =>
    new Set(
      dnsQueries
        .filter((q) => q.dns_answer && observationHostname(q) === hostname)
        .map((q) => q.dns_answer as string),
    )

  const title = observations[0].target_id ?? key
  return {
    key,
    title,
    anchorId: `target-${title.replace(/[^\w.-]/g, '-') || 'unknown'}`,
    hostnames,
    observations,
    resolverAsn:
      observations.find((o) => o.resolver_asn != null)?.resolver_asn ?? null,
    resolvers,
    endpoints: observations.filter(isEndpoint).map((observation) => {
      const entry = endpointCtrl(ctrl, observation)
      return {
        observation,
        ctrl: entry,
        chips: endpointChips(observation, entry),
      }
    }),
    standaloneHttp: observations.filter((o) => !isEndpoint(o) && hasHTTP(o)),
    hasControl: ctrl.length > 0,
    controlResolutions: hostnames
      .filter((h) => ctrlFor(h).length > 0)
      .map((h) => controlResolution(h, ctrlFor(h), probeAnswers(h))),
  }
}

export const toTargets = (
  observations: WebObservation[],
  ctrl: CtrlGroundTruthEntry[],
): Target[] =>
  [...groupBy(observations, (o) => o.target_id || observationHostname(o))]
    .map(([key, rows]) => toTarget(key, rows, ctrl))
    .sort((a, b) => a.key.localeCompare(b.key))

const parseUidTimestamp = (uid: string) => {
  const m = uid.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/)
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : Number.NaN
}

const isoNoZ = (time: number) =>
  new Date(time).toISOString().replace(/\.\d+Z$/, '')

// The uid timestamp and the start time can disagree (probe clock skew), so
// the windows cover both
const referenceTimes = (uid: string, startTime: string) => {
  const times = [parseUidTimestamp(uid), new Date(startTime).getTime()].filter(
    (t) => !Number.isNaN(t),
  )
  return times.length > 0 ? times : [Date.now()]
}

const HOUR = 3600 * 1000
const DAY = 24 * HOUR

// The control ground truth is pulled for an hour on each side
export const ctrlWindow = (uid: string, startTime: string) => {
  const times = referenceTimes(uid, startTime)
  return {
    since: isoNoZ(Math.min(...times) - HOUR),
    until: isoNoZ(Math.max(...times) + HOUR),
  }
}

// The 30 days leading up to the measurement, and the day after so its own
// day is included whichever clock is right
export const chartWindow = (uid: string, startTime: string) => {
  const time = Math.max(...referenceTimes(uid, startTime))
  return { since: isoNoZ(time - 30 * DAY), until: isoNoZ(time + DAY) }
}

// Failure families as the aggregation endpoint classifies them (the prefix
// before the first dot), in stacking order
export const FAILURE_FAMILIES = [
  {
    key: 'dns_isp',
    labelId: 'Measurement.Observations.Failure.DnsIsp',
    color: colors.blue['500'],
  },
  {
    key: 'dns_other',
    labelId: 'Measurement.Observations.Failure.DnsOther',
    color: colors.orange['500'],
  },
  {
    key: 'tcp',
    labelId: 'Measurement.Observations.Failure.Tcp',
    color: colors.teal['500'],
  },
  {
    key: 'tls',
    labelId: 'Measurement.Observations.Failure.Tls',
    color: colors.yellow['600'],
  },
  {
    key: 'https',
    labelId: 'Measurement.Observations.Failure.Https',
    color: colors.pink['500'],
  },
  {
    key: 'http',
    labelId: 'Measurement.Observations.Failure.Http',
    color: colors.green['700'],
  },
] as const

type FamilyKey = (typeof FAILURE_FAMILIES)[number]['key']

// Observations without a failure, in a quiet grey under the failures
const NONE_SERIES = {
  key: 'none',
  labelId: 'Measurement.Observations.Failure.None',
  color: colors.gray['300'],
} as const

export type Series = { key: string; labelId: string; color: string }

export const ALL_SERIES: Series[] = [NONE_SERIES, ...FAILURE_FAMILIES]

export type DayBucket = {
  day: string // YYYY-MM-DD
  total: number
  none: number
  byFamily: Record<FamilyKey, number>
  // Exact failure -> count, for the tooltip
  details: Map<string, number>
}

export const familyOf = (failure: string): FamilyKey | null => {
  const family = failure.split('.', 1)[0]
  return FAILURE_FAMILIES.some((f) => f.key === family)
    ? (family as FamilyKey)
    : null
}

export const seriesColor = (key: string) =>
  ALL_SERIES.find((s) => s.key === key)?.color ?? colors.gray['300']

export const bucketByDay = (
  entries: AggregationEntry[],
  since: string,
  until: string,
): DayBucket[] => {
  const buckets = new Map<string, DayBucket>()
  const start = new Date(`${since.slice(0, 10)}T00:00:00Z`).getTime()
  const end = new Date(`${until.slice(0, 10)}T00:00:00Z`).getTime()
  for (let t = start; t <= end; t += DAY) {
    const day = new Date(t).toISOString().slice(0, 10)
    buckets.set(day, {
      day,
      total: 0,
      none: 0,
      byFamily: Object.fromEntries(
        FAILURE_FAMILIES.map((f) => [f.key, 0]),
      ) as Record<FamilyKey, number>,
      details: new Map(),
    })
  }

  for (const { timestamp, failure, observation_count: count } of entries) {
    const bucket = timestamp && buckets.get(timestamp.slice(0, 10))
    if (!bucket || !failure) continue
    bucket.total += count
    if (failure === 'none') {
      bucket.none += count
      continue
    }
    const family = familyOf(failure)
    if (!family) continue
    bucket.byFamily[family] += count
    bucket.details.set(failure, (bucket.details.get(failure) ?? 0) + count)
  }
  return [...buckets.values()]
}

const stackHeight = (b: DayBucket) =>
  b.none + FAILURE_FAMILIES.reduce((sum, f) => sum + b.byFamily[f.key], 0)

export const maxStack = (buckets: DayBucket[]) =>
  Math.max(0, ...buckets.map(stackHeight))

// The series that have any observations, for the legend
export const presentSeries = (buckets: DayBucket[]): Series[] =>
  ALL_SERIES.filter((s) =>
    buckets.some((b) =>
      s.key === NONE_SERIES.key
        ? b.none > 0
        : b.byFamily[s.key as FamilyKey] > 0,
    ),
  )
