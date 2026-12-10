import Link from 'next/link'
import { useContext } from 'react'
import { defineMessages, FormattedMessage } from 'react-intl'
import { hostnameFromUrl } from 'utils'

import { EmbeddedViewContext } from '../../pages/m/[measurement_uid]'
import ConditionalWrapper from '../ConditionalWrapper'
import {
  formatBlockingReason,
  getOptimalVideoQuality,
  hasHeaderTampering,
  isDashFailed,
  isFacebookMessengerWorking,
  isSignalBlocked,
} from './testKeys'

const messages = defineMessages({
  webConnectivityConfirmed: {
    id: 'Measurement.Metadata.WebConnectivity.ConfirmedBlocked',
    defaultMessage: '{hostname} was blocked in {country}',
  },
  webConnectivityAnomaly: {
    id: 'Measurement.Metadata.WebConnectivity.Anomaly',
    defaultMessage: '{hostname} showed signs of {reason} in {country}',
  },
  webConnectivityAccessible: {
    id: 'Measurement.Metadata.WebConnectivity.Accessible',
    defaultMessage: '{hostname} was accessible in {country}',
  },
  webConnectivityDown: {
    id: 'Measurement.Metadata.WebConnectivity.Down',
    defaultMessage: '{hostname} was down in {country}',
  },
  webConnectivityFailed: {
    id: 'Measurement.Metadata.WebConnectivity.Failed',
    defaultMessage: '{hostname} failed to be measured in {country}',
  },
  dash: {
    id: 'Measurement.Metadata.Dash',
    defaultMessage:
      '{videoQuality} quality video streaming at {speed} Mbit/s speed in {country}',
  },
  ndt: {
    id: 'Measurement.Metadata.Ndt',
    defaultMessage: 'Speed test result (NDT Test) in {country}',
  },
  httpHeaderManipulationMiddleboxes: {
    id: 'Measurement.Metadata.HTTPHeaderManipulation.MiddleboxesDetected',
    defaultMessage: 'HTTP header manipulation was detected in {country}',
  },
  httpHeaderManipulationNoMiddleboxes: {
    id: 'Measurement.Metadata.HTTPHeaderManipulation.NoMiddleboxesDetected',
    defaultMessage: 'HTTP header manipulation was not detected in {country}',
  },
  httpInvalidReqLineMiddleboxes: {
    id: 'Measurement.Metadata.HTTPInvalidReqLine.Middleboxes',
    defaultMessage: 'Network traffic manipulation was detected in {country}',
  },
  httpInvalidReqLineNoMiddleboxes: {
    id: 'Measurement.Metadata.HTTPInvalidReqLine.NoMiddleboxes',
    defaultMessage:
      'Network traffic manipulation was not detected in {country}',
  },
  vanillaTorReachable: {
    id: 'Measurement.Metadata.VanillaTor.Reachable',
    defaultMessage: 'Vanilla Tor was able to bootstrap in {country}',
  },
  vanillaTorUnReachable: {
    id: 'Measurement.Metadata.VanillaTor.UnReachable',
    defaultMessage: 'Vanilla Tor was NOT able to bootstrap in {country}',
  },
  whatsappReachable: {
    id: 'Measurement.Metadata.Whatsapp.Reachable',
    defaultMessage: 'WhatsApp was reachable in {country}',
  },
  whatsappUnReachable: {
    id: 'Measurement.Metadata.Whatsapp.UnReachable',
    defaultMessage: 'WhatsApp was likely blocked in {country}',
  },
  signalReachable: {
    id: 'Measurement.Metadata.Telegram.Reachable',
    defaultMessage: 'Signal was reachable in {country}',
  },
  signalBlocked: {
    id: 'Measurement.Metadata.Telegram.Blocked',
    defaultMessage: 'Signal was NOT reachable in {country}',
  },
  telegramReachable: {
    id: 'Measurement.Metadata.Telegram.Reachable',
    defaultMessage: 'Telegram was reachable in {country}',
  },
  telegramUnReachable: {
    id: 'Measurement.Metadata.Telegram.UnReachable',
    defaultMessage: 'Telegram was NOT reachable in {country}',
  },
  tor: {
    id: 'Measurement.Metadata.Tor',
    defaultMessage: 'Tor censorship test result in {country}',
  },
  psiphonReachable: {
    id: 'Measurement.Metadata.Psiphon.Reachable',
    defaultMessage: 'Psiphon was reachable in {country}',
  },
  psiphonUnReachable: {
    id: 'Measurement.Metadata.Psiphon.UnReachable',
    defaultMessage: 'Psiphon was NOT reachable in {country}',
  },
  facebookMessengerReachable: {
    id: 'Measurement.Metadata.FacebookMessenger.Reachable',
    defaultMessage: 'Facebook Messenger was reachable in {country}',
  },
  facebookMessengerNotReachable: {
    id: 'Measurement.Metadata.FacebookMessenger.NotReachable',
    defaultMessage: 'Facebook Messenger was NOT reachable in {country}',
  },
  torSnowflakeReachable: {
    id: 'Measurement.Metadata.TorSnowflake.Reachable',
    defaultMessage: '',
  },
  torSnowflakeUnReachable: {
    id: 'Measurement.Metadata.TorSnowflake.UnReachable',
    defaultMessage: '',
  },
  torSnowflakeError: {
    id: 'Measurement.Metadata.TorSnowflake.Error',
    defaultMessage: '',
  },
})

const unformatted = (message) => ({ message, formatted: false })

// Summary given as a message id, which `SummaryText` formats with the common
// values, plus the matching head metadata message
const summary = (summaryText, metadataMessage) => ({
  summaryText,
  headMetadata: unformatted(metadataMessage),
})

const noSummary = { summaryText: null, headMetadata: null }

const getSearchHref = (input) =>
  `${process.env.NEXT_PUBLIC_EXPLORER_URL}/search?input=${input}`

const UrlWrapper = ({ href }) => {
  const isEmbeddedView = useContext(EmbeddedViewContext)

  return (
    <ConditionalWrapper
      condition={!isEmbeddedView}
      wrapper={(children) => (
        <Link
          href={getSearchHref(href)}
          className="inline"
          style={{ direction: 'ltr' }}
        >
          {children}
        </Link>
      )}
    >
      {href}
    </ConditionalWrapper>
  )
}

const getWebConnectivitySummary = ({
  measurement,
  status,
  blockingType,
  isConfirmed,
  isAnomaly,
  isFailure,
  input,
  country,
  date,
  probe_asn,
  intl,
  isEmbeddedView,
}) => {
  const { accessible, blocking } = measurement?.test_keys ?? {}
  const isAccessible = status ? status === 'reachable' : accessible
  const isDown = status ? status === 'down' : blocking === false
  const hostname = hostnameFromUrl(input)
  const values = {
    date,
    WebsiteURL: <UrlWrapper href={input} />,
    network: probe_asn,
    country,
  }
  // The head metadata interpolates the hostname, which `HeadMetadata` does not
  // provide, so these messages are formatted here and passed as ready text
  const formatted = (message, extra) => ({
    message: intl.formatMessage(message, { date, hostname, country, ...extra }),
    formatted: true,
  })
  const websitesSummary = (id, metadataMessage) => ({
    summaryText: <FormattedMessage id={id} values={values} />,
    headMetadata: metadataMessage ? formatted(metadataMessage) : null,
  })

  if (isFailure) {
    return websitesSummary('Measurement.SummaryText.Websites.Failed')
  }

  if (isConfirmed) {
    return websitesSummary(
      'Measurement.SummaryText.Websites.ConfirmedBlocked',
      messages.webConnectivityConfirmed,
    )
  }

  if (isAnomaly) {
    const reason = formatBlockingReason(intl, blockingType, blocking)
    return {
      summaryText: (
        <FormattedMessage
          id="Measurement.SummaryText.Websites.Anomaly"
          values={{
            ...values,
            reason,
            'link-to-docs': (string) =>
              isEmbeddedView ? (
                string
              ) : (
                <a href="https://ooni.org/support/faq/#why-do-false-positives-occur">
                  {string}
                </a>
              ),
          }}
        />
      ),
      headMetadata: formatted(messages.webConnectivityAnomaly, { reason }),
    }
  }

  if (isAccessible) {
    return websitesSummary(
      'Measurement.SummaryText.Websites.Accessible',
      messages.webConnectivityAccessible,
    )
  }

  if (isDown) {
    // When not accessible, but also not blocking, it must be down
    return websitesSummary(
      'Measurement.SummaryText.Websites.Down',
      messages.webConnectivityDown,
    )
  }

  // Fallback condition to handle older measurements not present in fastpath
  // See: https://github.com/ooni/explorer/issues/426#issuecomment-612094244
  return websitesSummary(
    'Measurement.SummaryText.Websites.Failed',
    messages.webConnectivityFailed,
  )
}

const getDashSummary = ({ measurement, country, intl }) => {
  const testKeys = measurement?.test_keys ?? {}
  if (isDashFailed(testKeys)) return noSummary

  return {
    summaryText: null,
    headMetadata: {
      message: intl.formatMessage(messages.dash, {
        videoQuality: getOptimalVideoQuality(testKeys.simple.median_bitrate),
        speed: (testKeys.simple.median_bitrate / 1000).toFixed(2),
        country,
      }),
      formatted: true,
    },
  }
}

const getWhatsAppSummary = ({ measurement, scores, isAnomaly }) => {
  const testKeys = measurement?.test_keys ?? {}
  let endpointsAccessible
  let webAccessible

  try {
    endpointsAccessible = scores.analysis.whatsapp_endpoints_accessible
    webAccessible = scores.analysis.whatsapp_web_accessible
  } catch {
    endpointsAccessible = testKeys.whatsapp_endpoints_status === 'ok'
    webAccessible = testKeys.whatsapp_web_status === 'ok'
  }

  let summaryText = 'Measurement.Details.SummaryText.WhatsApp.Reachable'

  if (isAnomaly) {
    if (!endpointsAccessible) {
      summaryText = 'Measurement.Details.SummaryText.WhatsApp.AppFailure'
    } else if (!webAccessible) {
      summaryText = 'Measurement.Details.SummaryText.WhatsApp.DesktopFailure'
    }
  }

  return summary(
    summaryText,
    isAnomaly ? messages.whatsappUnReachable : messages.whatsappReachable,
  )
}

const getTelegramSummary = ({ measurement, isAnomaly }) => {
  const { telegram_web_status, telegram_tcp_blocking, telegram_http_blocking } =
    measurement?.test_keys ?? {}

  const webOK = telegram_web_status !== 'blocked'
  const desktopOK = !(
    telegram_tcp_blocking === true || telegram_http_blocking === true
  )

  let summaryText = 'Measurement.Details.SummaryText.Telegram.Reachable'

  if (!webOK) {
    summaryText = 'Measurement.Details.SummaryText.Telegram.AppFailure'
  }
  if (!desktopOK) {
    summaryText = 'Measurement.Details.SummaryText.Telegram.DesktopFailure'
  }
  if (isAnomaly || !webOK || !desktopOK) {
    summaryText =
      'Measurement.Details.SummaryText.Telegram.DesktopAndAppFailure'
  }

  const isReachable = webOK && desktopOK && !isAnomaly

  return summary(
    summaryText,
    isReachable ? messages.telegramReachable : messages.telegramUnReachable,
  )
}

const getSignalSummary = ({ measurement }) =>
  isSignalBlocked(measurement?.test_keys)
    ? summary(
        'Measurement.Details.SummaryText.Signal.Blocked',
        messages.signalBlocked,
      )
    : summary(
        'Measurement.Details.SummaryText.Signal.Reachable',
        messages.signalReachable,
      )

const getFacebookMessengerSummary = ({ measurement, intl }) => {
  const testKeys = measurement?.test_keys ?? {}

  if (isFacebookMessengerWorking(testKeys)) {
    return summary(
      'Measurement.Details.SummaryText.FacebookMessenger.Reachable',
      messages.facebookMessengerReachable,
    )
  }

  const text = [
    intl.formatMessage({
      id: testKeys.facebook_tcp_blocking
        ? 'Measurement.Details.SummaryText.FacebookMessenger.TCPFailure'
        : 'Measurement.Details.SummaryText.FacebookMessenger.TCPSuccess',
    }),
    intl.formatMessage({
      id: testKeys.facebook_dns_blocking
        ? 'Measurement.Details.SummaryText.FacebookMessenger.DNSFailure'
        : 'Measurement.Details.SummaryText.FacebookMessenger.DNSSuccess',
    }),
  ].join(' ')

  return {
    // SummaryText calls the function to get the already-formatted text
    summaryText: () => text,
    headMetadata: unformatted(messages.facebookMessengerNotReachable),
  }
}

const getHttpHeaderFieldManipulationSummary = ({ measurement }) =>
  hasHeaderTampering(measurement?.test_keys)
    ? summary(
        'Measurement.HTTPHeaderManipulation.MiddleBoxesDetected.SummaryText',
        messages.httpHeaderManipulationMiddleboxes,
      )
    : summary(
        'Measurement.HTTPHeaderManipulation.NoMiddleBoxes.SummaryText',
        messages.httpHeaderManipulationNoMiddleboxes,
      )

const getHttpInvalidRequestLineSummary = ({ measurement }) =>
  measurement?.test_keys?.tampering === true
    ? summary(
        'Measurement.HTTPInvalidReqLine.MiddleboxesDetected.SummaryText',
        messages.httpInvalidReqLineMiddleboxes,
      )
    : summary(
        'Measurement.HTTPInvalidReqLine.NoMiddleBoxes.SummaryText',
        messages.httpInvalidReqLineNoMiddleboxes,
      )

const getVanillaTorSummary = ({ isAnomaly }) =>
  isAnomaly
    ? summary(
        'Measurement.Details.SummaryText.TorVanilla.Blocked',
        messages.vanillaTorUnReachable,
      )
    : summary(
        'Measurement.Details.SummaryText.TorVanilla.Reachable',
        messages.vanillaTorReachable,
      )

const getTorSummary = ({ isAnomaly, isFailure }) => {
  // https://github.com/ooni/spec/blob/master/nettests/ts-023-tor.md#possible-conclusions
  let summaryText = 'Measurement.Details.SummaryText.Tor.OK'
  if (isFailure) {
    summaryText = 'Measurement.Details.SummaryText.Tor.Error'
  } else if (isAnomaly) {
    summaryText = 'Measurement.Details.SummaryText.Tor.Blocked'
  }

  return summary(summaryText, messages.tor)
}

const getPsiphonSummary = ({ measurement }) => {
  const { failure, bootstrap_time } = measurement?.test_keys ?? {}

  if (failure) {
    return summary(
      bootstrap_time === 0
        ? 'Measurement.Details.SummaryText.Psiphon.BootstrappingError'
        : 'Measurement.Details.SummaryText.Psiphon.Blocked',
      messages.psiphonUnReachable,
    )
  }

  return summary(
    'Measurement.Details.SummaryText.Psiphon.OK',
    messages.psiphonReachable,
  )
}

const getTorSnowflakeSummary = ({ isAnomaly, isFailure }) => {
  if (isFailure) {
    return summary(
      'Measurement.Details.SummaryText.TorSnowflake.Error',
      messages.torSnowflakeError,
    )
  }
  if (isAnomaly) {
    return summary(
      'Measurement.Details.SummaryText.TorSnowflake.Blocked',
      messages.torSnowflakeUnReachable,
    )
  }
  return summary(
    'Measurement.Details.SummaryText.TorSnowflake.OK',
    messages.torSnowflakeReachable,
  )
}

const getNdtSummary = () => summary(null, messages.ndt)

const summaryBuilders = {
  web_connectivity: getWebConnectivitySummary,
  dash: getDashSummary,
  ndt: getNdtSummary,
  whatsapp: getWhatsAppSummary,
  facebook_messenger: getFacebookMessengerSummary,
  telegram: getTelegramSummary,
  signal: getSignalSummary,
  http_header_field_manipulation: getHttpHeaderFieldManipulationSummary,
  http_invalid_request_line: getHttpInvalidRequestLineSummary,
  vanilla_tor: getVanillaTorSummary,
  psiphon: getPsiphonSummary,
  tor: getTorSummary,
  torsf: getTorSnowflakeSummary,
}

/**
 * Builds the localised summary paragraph and the social/head metadata for a
 * measurement. Returns `summaryText` as either a message id (formatted by
 * `SummaryText` with the common values), a function returning ready text, a
 * React element, or null when the test has nothing to say.
 */
export const getMeasurementSummary = (context) => {
  const buildSummary = summaryBuilders[context.testName]
  return buildSummary ? buildSummary(context) : noSummary
}
