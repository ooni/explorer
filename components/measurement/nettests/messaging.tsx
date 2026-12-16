import { FormattedMessage } from 'react-intl'
import type { Measurement } from '../measurement'
import StatusInfo from '../StatusInfo'
import { byOutcome, fromMessages, type Nettest } from './shared'

const whatsappSummary = ({ outcome, scores }: Measurement) => {
  const { whatsapp_endpoints_accessible, whatsapp_web_accessible } =
    scores?.analysis ?? {}
  if (!outcome.isAnomaly) {
    return 'Measurement.Details.SummaryText.WhatsApp.Reachable'
  }
  if (!whatsapp_endpoints_accessible) {
    return 'Measurement.Details.SummaryText.WhatsApp.AppFailure'
  }
  if (!whatsapp_web_accessible) {
    return 'Measurement.Details.SummaryText.WhatsApp.DesktopFailure'
  }
  return 'Measurement.Details.SummaryText.WhatsApp.Reachable'
}

export const whatsapp: Nettest = {
  usesObservations: true,
  interpret: (context) =>
    context.measurement.outcome.isAnomaly
      ? fromMessages(context, 'anomaly', {
          hero: 'Measurement.Status.Hint.WhatsApp.Blocked',
          summary: whatsappSummary(context.measurement),
          metadata: 'Measurement.Metadata.Whatsapp.UnReachable',
        })
      : fromMessages(context, 'reachable', {
          hero: 'Measurement.Details.Hint.WhatsApp.Reachable',
          summary: whatsappSummary(context.measurement),
          metadata: 'Measurement.Metadata.Whatsapp.Reachable',
        }),
}

export const telegram = byOutcome({
  usesObservations: true,
  anomaly: {
    hero: 'Measurement.Status.Hint.Telegram.Blocked',
    summary: 'Measurement.Details.SummaryText.Telegram.DesktopAndAppFailure',
    metadata: 'Measurement.Metadata.Telegram.UnReachable',
  },
  reachable: {
    hero: 'Measurement.Status.Hint.Telegram.Reachable',
    summary: 'Measurement.Details.SummaryText.Telegram.Reachable',
    metadata: 'Measurement.Metadata.Telegram.Reachable',
  },
})

export const signal = byOutcome({
  usesObservations: true,
  anomaly: {
    hero: 'Measurement.Status.Hint.Signal.Blocked',
    summary: 'Measurement.Details.SummaryText.Signal.Blocked',
    metadata: 'Measurement.Metadata.Signal.Blocked',
  },
  reachable: {
    hero: 'Measurement.Status.Hint.Signal.Reachable',
    summary: 'Measurement.Details.SummaryText.Signal.Reachable',
    metadata: 'Measurement.Metadata.Signal.Reachable',
  },
})

export const facebookMessenger: Nettest = {
  usesObservations: true,
  interpret: ({ measurement, summary, metadata }) =>
    measurement.outcome.isAnomaly
      ? {
          status: 'anomaly',
          hero: (
            <StatusInfo
              title={
                <FormattedMessage id="Measurement.Status.Hint.FacebookMessenger.Blocked" />
              }
            />
          ),
          metadata: metadata(
            'Measurement.Metadata.FacebookMessenger.NotReachable',
          ),
        }
      : {
          status: 'reachable',
          hero: (
            <StatusInfo
              title={
                <FormattedMessage id="Measurement.Status.Hint.FacebookMessenger.Reachable" />
              }
            />
          ),
          summary: summary(
            'Measurement.Details.SummaryText.FacebookMessenger.Reachable',
          ),
          metadata: metadata(
            'Measurement.Metadata.FacebookMessenger.Reachable',
          ),
        },
}
