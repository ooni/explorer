import Flag from 'components/Flag'
import Link from 'next/link'
// @ts-expect-error
import { Cross, Tick } from 'ooni-components/icons'
import { type ReactNode, useState } from 'react'
import { FaQuestion } from 'react-icons/fa'
import {
  MdOutlineFeedback,
  MdOutlineOpenInNew,
  MdPriorityHigh,
  MdWarning,
} from 'react-icons/md'
import {
  PiShieldBold,
  PiShieldCheckBold,
  PiShieldWarningBold,
} from 'react-icons/pi'
import { useIntl } from 'react-intl'
import { getLocalisedRegionName } from 'utils/i18nCountries'
import { useIsEmbeddedView } from './EmbeddedView'
import FeedbackBox from './FeedbackBox'
import { useMeasurementFeedback, useRawMeasurement } from './hooks'
import type { Measurement } from './measurement'
import type { HeroStatus, Interpretation } from './nettests/shared'

const ANON_CREDENTIALS_URL =
  'https://ooni.org/post/2025-announcing-ooni-new-anonymous-credential-system/'

const statusBackground: Partial<Record<HeroStatus, string>> = {
  anomaly: 'bg-yellow-900',
  reachable: 'bg-green-800',
  error: 'bg-gray-600',
  down: 'bg-gray-600',
  confirmed: 'bg-red-700',
}

const statusLabels: Partial<
  Record<HeroStatus, { id: string; icon: ReactNode }>
> = {
  anomaly: { id: 'General.Anomaly', icon: <MdPriorityHigh /> },
  reachable: { id: 'General.OK', icon: <Tick /> },
  error: { id: 'General.Error', icon: <FaQuestion size={36} /> },
  confirmed: { id: 'Measurement.Hero.Status.Confirmed', icon: <Cross /> },
  down: { id: 'Measurement.Hero.Status.Down', icon: <MdWarning /> },
}

const verificationBadges = {
  verified: {
    Icon: PiShieldCheckBold,
    iconClass: 'text-green-400',
    label: 'Measurement.CommonSummary.ProbeAuthenticated',
  },
  unverified: {
    Icon: PiShieldBold,
    iconClass: 'text-gray-400',
    label: 'Measurement.CommonSummary.ProbeUnauthenticated',
  },
  failed: {
    Icon: PiShieldWarningBold,
    iconClass: 'text-red-400',
    label: 'Measurement.CommonSummary.ProbeAuthenticationFailed',
  },
}

const VerificationBadge = ({ status }: { status: string | null }) => {
  const intl = useIntl()
  const badge = verificationBadges[status as keyof typeof verificationBadges]
  if (!badge) return null
  const { Icon, iconClass, label } = badge
  return (
    <div className="inline-flex gap-1.5 items-end mt-3">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5">
        <Icon className={`text-base shrink-0 ${iconClass}`} />
        <span className="text-sm font-bold text-white">
          {intl.formatMessage({ id: label })}
        </span>
      </div>
      <a
        href={ANON_CREDENTIALS_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-end gap-0.5 text-white/80 underline hover:text-white"
      >
        <span className="inline-block w-fit max-w-[16ch] text-balance text-xs leading-tight">
          {intl.formatMessage({
            id: 'Measurement.CommonSummary.ViaAnonymousCredentials',
          })}
          <MdOutlineOpenInNew
            className="inline mx-1 shrink-0 text-xs"
            aria-hidden
          />
        </span>
      </a>
    </div>
  )
}

// The "Verify measurement" button and the feedback form it opens
const VerifyMeasurement = ({ uid }: { uid: string }) => {
  const intl = useIntl()
  const [isOpen, setIsOpen] = useState(false)
  const { data: feedback, mutate } = useMeasurementFeedback(uid)

  return (
    <>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/40 px-3 py-1.5 text-white cursor-pointer hover:bg-black/10 transition-colors"
        onClick={() => setIsOpen(true)}
      >
        <MdOutlineFeedback className="text-base shrink-0" />
        <span className="text-sm font-bold">
          {intl.formatMessage({ id: 'Measurement.CommonSummary.Verify' })}
        </span>
      </button>
      {isOpen && (
        <FeedbackBox
          measurement_uid={uid}
          setShowModal={setIsOpen}
          previousFeedback={feedback?.user_feedback}
          mutateUserFeedback={mutate}
        />
      )}
    </>
  )
}

const Hero = ({
  status,
  icon,
  label,
  hero,
  isPreliminary,
}: Interpretation & { isPreliminary: boolean }) => {
  const intl = useIntl()
  const known = statusLabels[status]

  return (
    <div className="text-white my-8">
      <div className="font-normal text-2xl">
        <div className="flex my-2 justify-center items-center">
          {known?.icon ?? icon ?? <div />}{' '}
          <div>
            {label || (known ? intl.formatMessage({ id: known.id }) : '')}
          </div>
          {isPreliminary && (
            <span className="ms-3 rounded bg-black/30 px-2.5 py-1 text-sm font-semibold">
              {intl.formatMessage({ id: 'Measurement.Hero.Preliminary' })}
            </span>
          )}
        </div>
      </div>
      {hero && <div className="text-3xl font-light text-center">{hero}</div>}
    </div>
  )
}

// Embedded views (in the probe apps) don't link out
const MaybeLink = ({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) =>
  useIsEmbeddedView() ? (
    children
  ) : (
    <Link className="text-white hover:text-white block underline" href={href}>
      {children}
    </Link>
  )

const MeasurementHeader = ({
  measurement,
  interpretation,
}: {
  measurement: Measurement
  interpretation: Interpretation
}) => {
  const intl = useIntl()
  const isEmbeddedView = useIsEmbeddedView()
  const { data: rawMeasurement } = useRawMeasurement(measurement)
  const { uid, startTime, probeCc, probeAsn, outcome, verificationStatus } =
    measurement

  const background = outcome.isFailure
    ? statusBackground.error
    : (statusBackground[interpretation.status] ?? 'bg-blue-500')
  const date = new Intl.DateTimeFormat(intl.locale, {
    dateStyle: 'long',
    timeStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(startTime))

  return (
    <div className={`text-white ${background}`} data-testid="common-summary">
      <div className="container pb-8 pt-24">
        <div className="flex justify-between">
          <div className="text-base w-1/2">{date}</div>
          {!isEmbeddedView && <VerifyMeasurement uid={uid} />}
        </div>
        <Hero {...interpretation} isPreliminary={outcome.isPreliminary} />
        <div className="flex justify-between mt-2">
          <div className="lg:w-1/2">
            <MaybeLink href={`/country/${probeCc}`}>
              <div className="flex items-center text-xl">
                <div className="mr-2">
                  <Flag countryCode={probeCc} size={33} />
                </div>
                {getLocalisedRegionName(probeCc, intl.locale)}
              </div>
            </MaybeLink>
            <MaybeLink href={`/as/${probeAsn}`}>
              <div className="mt-2 text-base">
                {probeAsn} {rawMeasurement?.probe_network_name}
              </div>
            </MaybeLink>
          </div>
          <VerificationBadge status={verificationStatus} />
        </div>
      </div>
      {outcome.isPreliminary && (
        <div
          className={`h-3 w-full ${background}`}
          style={{
            backgroundImage:
              'repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.4) 0, rgba(255, 255, 255, 0.4) 6px, transparent 6px, transparent 12px)',
          }}
          aria-hidden
        />
      )}
    </div>
  )
}

export default MeasurementHeader
