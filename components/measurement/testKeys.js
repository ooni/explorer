// Interpretation of legacy test_keys shared by the measurement hero and summary

/*
 * This table is derived from:
 * https://support.google.com/youtube/answer/1722171?hl=en-GB
 * Note: we use SFR rather than HFR because SFR is more common
 */
const minimumBitrateForVideo = [
  { sfr_min_bitrate: 600, type: '240p' },
  { sfr_min_bitrate: 1000, type: '360p' },
  { sfr_min_bitrate: 2500, type: '480p' },
  { sfr_min_bitrate: 5000, type: '720p (HD)' },
  { sfr_min_bitrate: 8000, type: '1080p (full HD)' },
  { sfr_min_bitrate: 16000, type: '1440p (2k)' },
  { sfr_min_bitrate: 35000, type: '2160p (4k)' },
]

// Best video quality the median bitrate can sustain (240p at the very least)
export const getOptimalVideoQuality = (medianBitrate) => {
  let optimalQuality = minimumBitrateForVideo[0]
  for (const rate of minimumBitrateForVideo) {
    if (medianBitrate >= rate.sfr_min_bitrate) {
      optimalQuality = rate
    }
  }
  return optimalQuality.type
}

export const isDashFailed = (testKeys) =>
  testKeys.failure === true ||
  typeof testKeys.simple === 'undefined' ||
  typeof testKeys.receiver_data === 'undefined'

export const hasHeaderTampering = (testKeys) =>
  Object.values(testKeys?.tampering ?? {}).some((value) => value === true)

export const isFacebookMessengerWorking = (testKeys) =>
  testKeys.facebook_dns_blocking === false &&
  testKeys.facebook_tcp_blocking === false

export const isSignalBlocked = (testKeys) =>
  testKeys?.signal_backend_status === 'blocked'

const blockingReasonMessages = {
  'http-diff': {
    id: 'Measurement.SummaryText.Websites.Anomaly.BlockingReason.HTTP-diff',
    defaultMessage: '',
  },
  'http-failure': {
    id: 'Measurement.SummaryText.Websites.Anomaly.BlockingReason.HTTP-failure',
    defaultMessage: '',
  },
  dns: {
    id: 'Measurement.SummaryText.Websites.Anomaly.BlockingReason.DNS',
    defaultMessage: '',
  },
  tcp_ip: {
    id: 'Measurement.SummaryText.Websites.Anomaly.BlockingReason.TCP',
    defaultMessage: '',
  },
}

// Localised web_connectivity blocking reason, preferring the pipeline
// analysis over the legacy `blocking` test key; null when unknown
export const formatBlockingReason = (intl, blockingType, blocking) => {
  const message = blockingReasonMessages[blockingType ?? blocking]
  return message ? intl.formatMessage(message) : null
}
