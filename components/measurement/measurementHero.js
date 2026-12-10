import Link from 'next/link'
import { MdFlashOn } from 'react-icons/md'
import { FormattedMessage } from 'react-intl'
import { hostnameFromUrl } from 'utils'

import ConditionalWrapper from '../ConditionalWrapper'
import { InfoBoxItem } from './InfoBoxItem'
import { mlabServerDetails } from './mlab_utils'
import StatusInfo from './StatusInfo'
import {
  formatBlockingReason,
  getOptimalVideoQuality,
  hasHeaderTampering,
  isDashFailed,
  isFacebookMessengerWorking,
  isSignalBlocked,
} from './testKeys'

/**
 * Hero for tests whose result is just error / anomaly / reachable, each with
 * its own message. `field` is the hero prop the message goes into.
 */
const outcomeHero = (
  { isFailure, isAnomaly },
  { error, anomaly, reachable },
  field = 'info',
) => {
  if (isFailure && error) {
    return { status: 'error', [field]: <FormattedMessage id={error} /> }
  }
  if (isAnomaly) {
    return { status: 'anomaly', [field]: <FormattedMessage id={anomaly} /> }
  }
  return { status: 'reachable', [field]: <FormattedMessage id={reachable} /> }
}

const getWebConnectivityHero = ({
  measurement,
  blockingType,
  isConfirmed,
  isAnomaly,
  isFailure,
  input,
  intl,
  isEmbeddedView,
}) => {
  const { accessible, blocking } = measurement?.test_keys ?? {}

  let status = 'error'
  let reason = null

  if (isFailure) {
    status = 'error'
  } else if (isConfirmed) {
    status = 'confirmed'
  } else if (isAnomaly) {
    status = 'anomaly'
    reason = formatBlockingReason(intl, blockingType, blocking)
  } else if (accessible) {
    status = 'reachable'
  } else if (blocking === false) {
    status = 'down'
  }

  return {
    status,
    info: (
      <StatusInfo
        title={
          <ConditionalWrapper
            condition={!isEmbeddedView}
            wrapper={(children) => (
              <Link
                className="text-white underline hover:text-white"
                href={`/domain/${hostnameFromUrl(input)}`}
              >
                {children}
              </Link>
            )}
          >
            {input}
          </ConditionalWrapper>
        }
        message={reason}
      />
    ),
  }
}

const getDashHero = ({ measurement, intl }) => {
  const testKeys = measurement?.test_keys ?? {}
  if (isDashFailed(testKeys)) return { status: 'error' }

  return {
    status: 'default',
    statusIcon: <MdFlashOn />,
    statusLabel: intl.formatMessage({
      id: 'Measurement.Hero.Status.Dash.Title',
    }),
    info: (
      <div className="w-full">
        <div className="flex justify-around">
          <InfoBoxItem
            label={intl.formatMessage({
              id: 'Measurement.Status.Info.Label.VideoQuality',
            })}
            content={getOptimalVideoQuality(testKeys.simple.median_bitrate)}
          />
          <InfoBoxItem
            label={intl.formatMessage({
              id: 'Measurement.Status.Info.Label.Bitrate',
            })}
            content={(testKeys.simple.median_bitrate / 1000).toFixed(2)}
            unit="Mbit/s"
          />
          <InfoBoxItem
            label={intl.formatMessage({
              id: 'Measurement.Status.Info.Label.Delay',
            })}
            content={testKeys.simple.min_playout_delay.toFixed(2)}
            unit="s"
          />
        </div>
      </div>
    ),
  }
}

// NDT is reported differently for ndt4/5 and for ndt7.
// See https://github.com/ooni/explorer/issues/452
const getNdtHero = ({ measurement, intl }) => {
  const testKeys = measurement?.test_keys ?? {}
  const isFailed = testKeys.failure !== null
  const isNdt7 = testKeys.protocol === 7
  const simple = (isNdt7 ? testKeys.summary : testKeys.simple) || {}
  const serverAddress = isNdt7
    ? testKeys.server?.hostname
    : testKeys.server_address
  const server = serverAddress ? mlabServerDetails(serverAddress, isNdt7) : null

  return {
    status: 'default',
    statusIcon: <MdFlashOn />,
    statusLabel: intl.formatMessage({
      id: 'Measurement.Hero.Status.NDT.Title',
    }),
    info: (
      <div className="w-full">
        <div className="flex justify-around">
          {isFailed ? (
            <h4>Failed Test</h4>
          ) : (
            <>
              <InfoBoxItem
                label={intl.formatMessage({
                  id: 'Measurement.Status.Info.Label.Download',
                })}
                content={simple.download && (simple.download / 1000).toFixed(2)}
                unit="Mbps"
              />
              <InfoBoxItem
                label={intl.formatMessage({
                  id: 'Measurement.Status.Info.Label.Upload',
                })}
                content={simple.upload && (simple.upload / 1000).toFixed(2)}
                unit="Mbps"
              />
              <InfoBoxItem
                label={intl.formatMessage({
                  id: 'Measurement.Status.Info.Label.Ping',
                })}
                content={simple.ping?.toFixed(1)}
                unit="ms"
              />
              <InfoBoxItem
                label={intl.formatMessage({
                  id: 'Measurement.Status.Info.Label.Server',
                })}
                content={
                  server ? `${server.city}, ${server.countryName}` : 'N/A'
                }
              />
            </>
          )}
        </div>
      </div>
    ),
  }
}

const getHttpHeaderFieldManipulationHero = ({ measurement }) =>
  outcomeHero(
    { isAnomaly: hasHeaderTampering(measurement?.test_keys) },
    {
      anomaly:
        'Measurement.Hero.Status.HTTPHeaderManipulation.MiddleboxesDetected',
      reachable: 'Measurement.Hero.Status.HTTPHeaderManipulation.NoMiddleBoxes',
    },
    'statusLabel',
  )

const getHttpInvalidRequestLineHero = ({ measurement }) =>
  outcomeHero(
    { isAnomaly: measurement?.test_keys?.tampering === true },
    {
      anomaly: 'Measurement.Hero.Status.HTTPInvalidReqLine.MiddleboxesDetected',
      reachable: 'Measurement.Hero.Status.HTTPInvalidReqLine.NoMiddleBoxes',
    },
    'statusLabel',
  )

const getVanillaTorHero = ({ isAnomaly }) =>
  outcomeHero(
    { isAnomaly },
    {
      anomaly: 'Measurement.Hero.Status.TorVanilla.Blocked',
      reachable: 'Measurement.Hero.Status.TorVanilla.Reachable',
    },
    'statusLabel',
  )

const getWhatsAppHero = ({ isAnomaly }) =>
  outcomeHero(
    { isAnomaly },
    {
      anomaly: 'Measurement.Status.Hint.WhatsApp.Blocked',
      reachable: 'Measurement.Details.Hint.WhatsApp.Reachable',
    },
  )

const getSignalHero = ({ measurement }) =>
  outcomeHero(
    { isAnomaly: isSignalBlocked(measurement?.test_keys) },
    {
      anomaly: 'Measurement.Status.Hint.Signal.Blocked',
      reachable: 'Measurement.Status.Hint.Signal.Reachable',
    },
  )

const getTelegramHero = ({ isAnomaly }) =>
  outcomeHero(
    { isAnomaly },
    {
      anomaly: 'Measurement.Status.Hint.Telegram.Blocked',
      reachable: 'Measurement.Status.Hint.Telegram.Reachable',
    },
  )

const getTorHero = (outcome) =>
  outcomeHero(outcome, {
    error: 'Measurement.Status.Hint.Tor.Error',
    anomaly: 'Measurement.Status.Hint.Tor.Blocked',
    reachable: 'Measurement.Status.Hint.Tor.Reachable',
  })

const getTorSnowflakeHero = (outcome) =>
  outcomeHero(outcome, {
    error: 'Measurement.Status.Hint.TorSnowflake.Error',
    anomaly: 'Measurement.Status.Hint.TorSnowflake.Blocked',
    reachable: 'Measurement.Status.Hint.TorSnowflake.Reachable',
  })

// Psiphon reports a failure as an anomaly, not as an error
const getPsiphonHero = ({ measurement }) => {
  const { failure, bootstrap_time } = measurement?.test_keys ?? {}
  return outcomeHero(
    { isAnomaly: !!failure },
    {
      anomaly:
        bootstrap_time === 0
          ? 'Measurement.Status.Hint.Psiphon.BootstrappingError'
          : 'Measurement.Status.Hint.Psiphon.Blocked',
      reachable: 'Measurement.Status.Hint.Psiphon.Reachable',
    },
  )
}

const getFacebookMessengerHero = ({ measurement, intl }) => {
  const testKeys = measurement?.test_keys ?? {}
  const isWorking = isFacebookMessengerWorking(testKeys)

  const statusMessages = []
  if (!isWorking) {
    if (testKeys.facebook_tcp_blocking === true) {
      statusMessages.push(
        intl.formatMessage({
          id: 'Measurement.Details.FacebookMessenger.TCPFailed',
        }),
      )
    }
    if (testKeys.facebook_dns_blocking === true) {
      statusMessages.push(
        intl.formatMessage({
          id: 'Measurement.Details.FacebookMessenger.DNSFailed',
        }),
      )
    }
  }

  const statusTitle = intl.formatMessage({
    id: isWorking
      ? 'Measurement.Status.Hint.FacebookMessenger.Reachable'
      : 'Measurement.Status.Hint.FacebookMessenger.Blocked',
  })

  return {
    status: isWorking ? 'reachable' : 'anomaly',
    info: (
      <StatusInfo title={statusTitle} message={statusMessages.join('\n')} />
    ),
  }
}

const getDefaultHero = ({ isConfirmed, isAnomaly, isFailure }) => {
  if (isFailure) return { status: 'error' }
  if (isConfirmed) return { status: 'confirmed' }
  if (isAnomaly) return { status: 'anomaly' }
  return { status: 'default' }
}

const heroBuilders = {
  web_connectivity: getWebConnectivityHero,
  dash: getDashHero,
  ndt: getNdtHero,
  http_header_field_manipulation: getHttpHeaderFieldManipulationHero,
  http_invalid_request_line: getHttpInvalidRequestLineHero,
  vanilla_tor: getVanillaTorHero,
  whatsapp: getWhatsAppHero,
  signal: getSignalHero,
  telegram: getTelegramHero,
  tor: getTorHero,
  psiphon: getPsiphonHero,
  facebook_messenger: getFacebookMessengerHero,
  torsf: getTorSnowflakeHero,
}

/**
 * Props for the measurement `Hero`. The analysis `status`, when there is one,
 * overrides the status derived from the test keys, and the `scores` message
 * overrides the test's own info.
 */
export const getMeasurementHeroProps = (context) => {
  const buildHero = heroBuilders[context.testName] ?? getDefaultHero
  const hero = buildHero(context)

  return {
    status: context.status ?? hero.status,
    statusIcon: hero.statusIcon ?? null,
    statusLabel: hero.statusLabel ?? null,
    info: context.scores?.msg ?? hero.info ?? null,
  }
}
