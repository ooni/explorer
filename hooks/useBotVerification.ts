import type { BotVerdict } from 'pages/api/verify'
import { useEffect, useState } from 'react'

export type BotVerificationStatus = 'pending' | 'allowed' | 'blocked'

type Outcome = {
  status: Exclude<BotVerificationStatus, 'pending'>
  // `unavailable` means the check could not be completed at all
  verdict: BotVerdict | 'unavailable'
  // Set for verified bots, e.g. a search engine crawler
  verifiedBotName?: string
}

const VERIFY_TIMEOUT_MS = 5000

const FAIL_OPEN: Outcome = { status: 'allowed', verdict: 'unavailable' }

const requestVerification = async (): Promise<Outcome> => {
  const response = await fetch('/api/verify', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
  })
  const body = await response.json().catch(() => null)

  return {
    status: response.status === 403 ? 'blocked' : 'allowed',
    verdict: body?.verdict ?? 'unavailable',
    verifiedBotName: body?.verifiedBotName,
  }
}

const verify = async (): Promise<Outcome> => {
  let timer: ReturnType<typeof setTimeout> | undefined

  const timeout = new Promise<Outcome>((resolve) => {
    timer = setTimeout(() => resolve(FAIL_OPEN), VERIFY_TIMEOUT_MS)
  })

  const outcome = await Promise.race([
    requestVerification().catch(() => FAIL_OPEN),
    timeout,
  ])
  clearTimeout(timer)

  const { verdict, status, verifiedBotName } = outcome
  window.umami?.track('botid-verdict', {
    verdict,
    status,
    ...(verifiedBotName && { verifiedBotName }),
  })

  return outcome
}

let verification: Promise<Outcome> | null = null

export const useBotVerification = (): BotVerificationStatus => {
  const [status, setStatus] = useState<BotVerificationStatus>('pending')

  useEffect(() => {
    let active = true

    verification ??= verify()
    verification.then((outcome) => {
      if (active) setStatus(outcome.status)
    })

    return () => {
      active = false
    }
  }, [])

  return status
}
