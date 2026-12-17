// @ts-expect-error
import { Cross, Tick } from 'ooni-components/icons'
import type { Key, ReactNode } from 'react'
import { MdPriorityHigh } from 'react-icons/md'
import { FormattedMessage, useIntl } from 'react-intl'
import type { ChipKind } from './model'

type Tone = 'ok' | 'fail' | 'warn'

const toneClass: Record<Tone, string> = {
  ok: 'text-green-700',
  fail: 'text-red-700',
  warn: 'text-yellow-800',
}

const toneIcon: Record<Tone, ReactNode> = {
  ok: <Tick size={16} />,
  fail: <Cross size={16} />,
  warn: <MdPriorityHigh size={14} />,
}

// Status is never colour alone: each mark pairs the colour with an icon
export const StatusMark = ({
  tone,
  children,
}: {
  tone: Tone
  children?: ReactNode
}) => (
  <span
    className={`inline-flex items-baseline gap-0.5 font-medium ${toneClass[tone]}`}
  >
    <span className="self-center shrink-0">{toneIcon[tone]}</span>
    {children}
  </span>
)

const chips: Record<ChipKind, { tone?: Tone; id: string }> = {
  inControlDns: {
    tone: 'ok',
    id: 'Measurement.Observations.Chip.InControlDns',
  },
  notInControlDns: {
    tone: 'warn',
    id: 'Measurement.Observations.Chip.NotInControlDns',
  },
  tlsConsistent: {
    tone: 'ok',
    id: 'Measurement.Observations.Chip.TlsConsistent',
  },
  notTlsConsistent: {
    tone: 'fail',
    id: 'Measurement.Observations.Chip.NotTlsConsistent',
  },
  cloud: { id: 'Measurement.Observations.Chip.Cloud' },
  bogon: { tone: 'warn', id: 'Measurement.Observations.Chip.Bogon' },
  probeAnswer: { tone: 'ok', id: 'Measurement.Observations.Chip.ProbeAnswer' },
}

export const Chips = ({ kinds }: { kinds: ChipKind[] }) =>
  kinds.map((kind) => {
    const { tone, id } = chips[kind]
    return (
      <span
        key={kind}
        className={`inline-block text-[0.65rem] leading-tight px-1.5 py-0.5 border rounded-full ${
          tone
            ? `${toneClass[tone]} border-current`
            : 'text-gray-700 border-gray-300'
        }`}
      >
        <FormattedMessage id={id} />
      </span>
    )
  })

export const NoData = () => <span className="text-gray-500">—</span>

export const UnknownHostname = () => (
  <FormattedMessage id="Measurement.Observations.UnknownHostname" />
)

export const AsnLabel = ({
  asn,
  orgName,
}: {
  asn: number | null | undefined
  orgName: string | null | undefined
}) =>
  asn == null ? null : (
    <span className="text-xs">
      AS{asn}
      {orgName ? ` • ${orgName}` : ''}
    </span>
  )

export const formatMs = (seconds: number | null) =>
  seconds != null ? `${(seconds * 1000).toFixed(0)}ms` : ''

export const useFormatNumber = () => {
  const intl = useIntl()
  return (n: number) => intl.formatNumber(n)
}

export type Column<Row> = {
  header: string
  align?: 'end'
  className?: string
  cell: (row: Row) => ReactNode
}

const thClass =
  'px-3 py-2 text-sm text-start font-semibold whitespace-nowrap border-b border-gray-400'
const tdClass = 'px-3 py-2 text-sm align-top'

const classes = (...names: (string | false | undefined)[]) =>
  names.filter(Boolean).join(' ')

// `false` columns are left out, for columns that only apply sometimes
export const DataTable = <Row,>({
  columns,
  rows,
  rowKey,
}: {
  columns: (Column<Row> | false)[]
  rows: Row[]
  rowKey: (row: Row) => Key
}) => {
  const shown = columns.filter((c): c is Column<Row> => !!c)
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse">
        <thead>
          <tr>
            {shown.map((c) => (
              <th
                key={c.header}
                className={classes(thClass, c.align === 'end' && 'text-end')}
              >
                <FormattedMessage id={c.header} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="even:bg-gray-50">
              {shown.map((c) => (
                <td
                  key={c.header}
                  className={classes(
                    tdClass,
                    c.align === 'end' && 'text-end',
                    c.className,
                  )}
                >
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
