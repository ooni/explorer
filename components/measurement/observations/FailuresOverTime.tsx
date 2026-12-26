import { type BarDatum, type BarTooltipProps, ResponsiveBar } from '@nivo/bar'
import SpinLoader from 'components/vendor/SpinLoader'
import { colors } from 'ooni-components'
import { type ReactNode, useState } from 'react'
import { FormattedMessage } from 'react-intl'
import useSWR from 'swr'
import { DetailsBox } from '../DetailsBox'
import { fetchAggregatedObservations } from './api'
import {
  ALL_SERIES,
  bucketByDay,
  type DayBucket,
  familyOf,
  maxStack,
  presentSeries,
  seriesColor,
} from './model'
import { StatusMark, useFormatNumber } from './ui'

// Round up to a clean 1/2/5 x 10^k tick ceiling
const niceCeil = (v: number) => {
  if (v <= 0) return 1
  const mag = 10 ** Math.floor(Math.log10(v))
  return ([1, 2, 5].find((m) => m * mag >= v) ?? 10) * mag
}

const chartTheme = {
  text: { fontSize: 10, fill: colors.gray['600'] },
  axis: {
    ticks: { line: { stroke: 'transparent' } },
    domain: { line: { stroke: colors.gray['400'] } },
  },
  grid: { line: { stroke: colors.gray['200'] } },
  tooltip: {
    container: { padding: 0, background: 'transparent', boxShadow: '' },
  },
}

const DayTooltip = ({ bucket }: { bucket: DayBucket }) => {
  const fmt = useFormatNumber()
  return (
    <div className="bg-white border border-gray-300 rounded shadow-lg px-2.5 py-2 text-xs w-max max-w-[300px]">
      <div className="font-semibold mb-1 tabular-nums">{bucket.day}</div>
      {[...bucket.details.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([failure, count]) => (
          <div key={failure} className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-[3px] rounded-sm shrink-0"
              style={{ background: seriesColor(familyOf(failure) ?? '') }}
            />
            <strong className="tabular-nums">{fmt(count)}</strong>
            <span className="text-gray-600">{failure}</span>
          </div>
        ))}
      <div className="text-gray-600 mt-1">
        <FormattedMessage
          id="Measurement.Observations.Chart.Totals"
          values={{
            withoutFailure: fmt(bucket.none),
            total: fmt(bucket.total),
          }}
        />
      </div>
    </div>
  )
}

const ChartTable = ({ buckets }: { buckets: DayBucket[] }) => {
  const fmt = useFormatNumber()
  const rows = buckets.flatMap((b) =>
    [
      ...(b.none > 0 ? [['none', b.none] as const] : []),
      ...b.details.entries(),
    ].map(([failure, count]) => ({ day: b.day, failure, count })),
  )

  return (
    <details className="mt-1">
      <summary className="text-xs text-gray-600 cursor-pointer">
        <FormattedMessage id="Measurement.Observations.Chart.ViewAsTable" />
      </summary>
      <div className="max-h-48 overflow-y-auto mt-1">
        <table className="min-w-full text-xs divide-y divide-gray-300">
          <thead>
            <tr>
              <th className="py-1 pe-3 text-start font-semibold">
                <FormattedMessage id="Measurement.Observations.Chart.Table.Day" />
              </th>
              <th className="py-1 pe-3 text-start font-semibold">
                <FormattedMessage id="Measurement.Observations.Chart.Table.Failure" />
              </th>
              <th className="py-1 text-end font-semibold">
                <FormattedMessage id="Measurement.Observations.Chart.Table.Count" />
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ day, failure, count }) => (
              <tr key={day + failure} className="even:bg-gray-50">
                <td className="py-1 pe-3 tabular-nums">{day}</td>
                <td className="py-1 pe-3">{failure}</td>
                <td className="py-1 text-end tabular-nums">{fmt(count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

// `yMax` is shared by the charts shown side by side, so they compare directly
const FailureChart = ({
  title,
  buckets,
  yMax,
}: {
  title: ReactNode
  buckets: DayBucket[]
  yMax: number
}) => {
  const fmt = useFormatNumber()
  const yCeil = niceCeil(yMax)
  // Counts are whole numbers, so drop the midpoint when it isn't one
  const yTicks = Number.isInteger(yCeil / 2)
    ? [0, yCeil / 2, yCeil]
    : [0, yCeil]
  // Label about every fifth day so tick labels never collide
  const every = Math.max(1, Math.ceil(buckets.length / 6))
  const tickValues = buckets.filter((_, i) => i % every === 0).map((b) => b.day)

  const data: BarDatum[] = buckets.map((b) => ({
    day: b.day,
    none: b.none,
    ...b.byFamily,
  }))

  const renderTooltip = ({ index }: BarTooltipProps<BarDatum>) => {
    const bucket = buckets[index]
    return bucket?.total ? <DayTooltip bucket={bucket} /> : null
  }

  return (
    <div>
      <h4 className="text-sm font-semibold mb-1">{title}</h4>
      <div className="relative h-[200px] rounded bg-gray-50">
        <ResponsiveBar
          data={data}
          keys={ALL_SERIES.map((s) => s.key)}
          indexBy="day"
          margin={{ top: 12, right: 8, bottom: 22, left: 44 }}
          padding={0.2}
          innerPadding={1}
          groupMode="stacked"
          valueScale={{ type: 'linear', min: 0, max: yCeil }}
          indexScale={{ type: 'band', round: false }}
          colors={({ id }) => seriesColor(String(id))}
          enableLabel={false}
          enableGridX={false}
          gridYValues={yTicks}
          axisTop={null}
          axisRight={null}
          axisLeft={{
            tickSize: 0,
            tickPadding: 6,
            tickValues: yTicks,
            format: (v) => fmt(Number(v)),
          }}
          axisBottom={{
            tickSize: 0,
            tickPadding: 6,
            tickValues,
            format: (v) => String(v).slice(5),
          }}
          theme={chartTheme}
          tooltip={renderTooltip}
          animate={false}
          role="img"
          ariaLabel={typeof title === 'string' ? title : undefined}
        />
        {!buckets.some((b) => b.total > 0) && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-600">
            <FormattedMessage id="Measurement.Observations.Chart.NoObservations" />
          </div>
        )}
      </div>
      <ChartTable buckets={buckets} />
    </div>
  )
}

type ChartKey = [
  'observations-aggregation',
  string[],
  number,
  number,
  string,
  string,
]

const fetchCharts = async ([
  ,
  hostnames,
  probeASN,
  resolverASN,
  since,
  until,
]: ChartKey) => {
  const [isp, all] = await Promise.all([
    fetchAggregatedObservations({
      hostnames,
      probeASN,
      resolverASN,
      since,
      until,
    }),
    fetchAggregatedObservations({ hostnames, probeASN, since, until }),
  ])
  return {
    isp: bucketByDay(isp, since, until),
    all: bucketByDay(all, since, until),
  }
}

// Collapsed at first; the aggregations are only fetched once it is opened
const FailuresOverTime = ({
  hostnames,
  probeASN,
  resolverASN,
  since,
  until,
}: {
  hostnames: string[]
  probeASN: number
  resolverASN: number | null
  since: string
  until: string
}) => {
  const chartResolverASN = resolverASN ?? probeASN
  const [hasOpened, setHasOpened] = useState(false)
  const { data, error, isLoading } = useSWR(
    hasOpened && hostnames.length > 0
      ? ([
          'observations-aggregation',
          hostnames,
          probeASN,
          chartResolverASN,
          since,
          until,
        ] satisfies ChartKey)
      : null,
    fetchCharts,
  )

  if (hostnames.length === 0) return null

  const yMax = data ? Math.max(maxStack(data.isp), maxStack(data.all)) : 0
  const legend = data ? presentSeries([...data.isp, ...data.all]) : []

  return (
    <DetailsBox
      className="my-0"
      collapsed
      onOpen={() => setHasOpened(true)}
      title={<FormattedMessage id="Measurement.Observations.OverTime" />}
    >
      <p className="mb-3 mt-0">
        <FormattedMessage
          id="Measurement.Observations.OverTime.Description"
          values={{ asn: probeASN, hostnames: hostnames.length }}
        />
      </p>
      {error && (
        <StatusMark tone="fail">
          <FormattedMessage
            id="Measurement.Observations.Chart.Error"
            values={{ error: error.message }}
          />
        </StatusMark>
      )}
      {isLoading && (
        <div className="flex justify-center py-4">
          <SpinLoader />
        </div>
      )}
      {data && (
        <>
          {legend.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2">
              {legend.map((s) => (
                <span key={s.key} className="flex items-center gap-1.5 text-xs">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-sm"
                    style={{ background: s.color }}
                  />
                  <FormattedMessage id={s.labelId} />
                </span>
              ))}
            </div>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <FailureChart
              title={
                <FormattedMessage
                  id="Measurement.Observations.Chart.ProbeResolver"
                  values={{ asn: chartResolverASN }}
                />
              }
              buckets={data.isp}
              yMax={yMax}
            />
            <FailureChart
              title={
                <FormattedMessage id="Measurement.Observations.Chart.AllResolvers" />
              }
              buckets={data.all}
              yMax={yMax}
            />
          </div>
        </>
      )}
    </DetailsBox>
  )
}

export default FailuresOverTime
