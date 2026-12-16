import type { ReactNode } from 'react'
import { MdFlashOn } from 'react-icons/md'
import { FormattedMessage } from 'react-intl'
import { mlabServerDetails } from '../mlab_utils'
import PerformanceDetails from '../PerformanceDetails'
import type { DetailsProps, Nettest } from './shared'

type NdtSummary = {
  download?: number
  upload?: number
  ping?: number
  retransmit_rate?: number
  max_rtt?: number
  mss?: number
}

type NdtTestKeys = {
  failure?: string | null
  protocol?: number
  summary?: NdtSummary
  simple?: NdtSummary
  advanced?: {
    packet_loss?: number
    max_rtt?: number
    mss?: number
    timeouts?: number
  } | null
  server?: { hostname?: string }
  server_address?: string
}

type DashTestKeys = {
  failure?: boolean
  simple?: { median_bitrate: number; min_playout_delay: number }
  receiver_data?: unknown
}

// From https://support.google.com/youtube/answer/1722171 (SFR rather than
// HFR, as it is more common)
const minimumBitrateForVideo = [
  { bitrate: 600, quality: '240p' },
  { bitrate: 1000, quality: '360p' },
  { bitrate: 2500, quality: '480p' },
  { bitrate: 5000, quality: '720p (HD)' },
  { bitrate: 8000, quality: '1080p (full HD)' },
  { bitrate: 16000, quality: '1440p (2k)' },
  { bitrate: 35000, quality: '2160p (4k)' },
]

const videoQuality = (medianBitrate: number) =>
  minimumBitrateForVideo.findLast(({ bitrate }) => medianBitrate >= bitrate)
    ?.quality ?? minimumBitrateForVideo[0].quality

const Stat = ({
  labelId,
  value,
  unit,
}: {
  labelId: string
  value: ReactNode
  unit?: string
}) => (
  <div>
    <div className="text-2xl">
      {value} {unit && <small>{unit}</small>}
    </div>
    <div className="font-bold">
      <FormattedMessage id={labelId} />
    </div>
  </div>
)

const Stats = ({ children }: { children: ReactNode }) => (
  <div className="w-full">
    <div className="flex justify-around">{children}</div>
  </div>
)

export const dash: Nettest = {
  interpret: ({ testKeys, intl, metadata }) => {
    const { failure, simple, receiver_data } = testKeys as DashTestKeys
    if (failure === true || !simple || receiver_data === undefined) {
      return { status: 'error' }
    }

    const quality = videoQuality(simple.median_bitrate)
    const speed = (simple.median_bitrate / 1000).toFixed(2)
    return {
      status: 'default',
      icon: <MdFlashOn />,
      label: intl.formatMessage({ id: 'Measurement.Hero.Status.Dash.Title' }),
      hero: (
        <Stats>
          <Stat
            labelId="Measurement.Status.Info.Label.VideoQuality"
            value={quality}
          />
          <Stat
            labelId="Measurement.Status.Info.Label.Bitrate"
            value={speed}
            unit="Mbit/s"
          />
          <Stat
            labelId="Measurement.Status.Info.Label.Delay"
            value={simple.min_playout_delay.toFixed(2)}
            unit="s"
          />
        </Stats>
      ),
      metadata: metadata('Measurement.Metadata.Dash', {
        videoQuality: quality,
        speed,
      }),
    }
  },
}

// NDT is reported differently for ndt4/5 and for ndt7.
// See https://github.com/ooni/explorer/issues/452
const readNdt = (testKeys: NdtTestKeys) => {
  const isNdt7 = testKeys.protocol === 7
  const summary = (isNdt7 ? testKeys.summary : testKeys.simple) ?? {}
  const serverAddress = isNdt7
    ? testKeys.server?.hostname
    : testKeys.server_address
  return {
    isNdt7,
    isFailed: testKeys.failure !== null,
    summary,
    server: serverAddress ? mlabServerDetails(serverAddress, isNdt7) : null,
  }
}

const NdtDetails = ({ testKeys }: DetailsProps) => {
  const keys = testKeys as NdtTestKeys
  const { isNdt7, isFailed, summary } = readNdt(keys)
  if (isFailed) return null

  const ping = summary.ping?.toFixed(1)
  if (isNdt7) {
    return (
      <PerformanceDetails
        isNdt7
        averagePing={ping}
        maxPing={summary.max_rtt?.toFixed(0)}
        mss={summary.mss}
        packetLoss={
          summary.retransmit_rate && (summary.retransmit_rate * 100).toFixed(3)
        }
      />
    )
  }

  const { advanced } = keys
  if (!advanced) return null
  return (
    <PerformanceDetails
      isNdt7={false}
      averagePing={ping}
      maxPing={advanced.max_rtt?.toFixed(0)}
      mss={advanced.mss}
      packetLoss={
        advanced.packet_loss && (advanced.packet_loss * 100).toFixed(3)
      }
      timeouts={advanced.timeouts}
    />
  )
}

export const ndt: Nettest = {
  interpret: ({ testKeys, intl, metadata }) => {
    const { isFailed, summary, server } = readNdt(testKeys as NdtTestKeys)
    return {
      status: 'default',
      icon: <MdFlashOn />,
      label: intl.formatMessage({ id: 'Measurement.Hero.Status.NDT.Title' }),
      hero: (
        <Stats>
          {isFailed ? (
            <h4>Failed Test</h4>
          ) : (
            <>
              <Stat
                labelId="Measurement.Status.Info.Label.Download"
                value={summary.download && (summary.download / 1000).toFixed(2)}
                unit="Mbps"
              />
              <Stat
                labelId="Measurement.Status.Info.Label.Upload"
                value={summary.upload && (summary.upload / 1000).toFixed(2)}
                unit="Mbps"
              />
              <Stat
                labelId="Measurement.Status.Info.Label.Ping"
                value={summary.ping?.toFixed(1)}
                unit="ms"
              />
              <Stat
                labelId="Measurement.Status.Info.Label.Server"
                value={server ? `${server.city}, ${server.countryName}` : 'N/A'}
              />
            </>
          )}
        </Stats>
      ),
      metadata: metadata('Measurement.Metadata.Ndt'),
    }
  },
  Details: NdtDetails,
}
