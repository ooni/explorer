import { BOTID_VERIFY_PATH, type BotVerdict } from 'lib/botid'
import { useEffect, useState } from 'react'

export type BotVerificationStatus = 'pending' | 'allowed' | 'blocked'

type Outcome = {
  status: Exclude<BotVerificationStatus, 'pending'>
  // `unavailable` means the check could not be completed at all
  verdict: BotVerdict | 'unavailable'
}

const VERIFY_TIMEOUT_MS = 5000

const FAIL_OPEN: Outcome = { status: 'allowed', verdict: 'unavailable' }

const requestVerification = async (): Promise<Outcome> => {
  const response = await fetch(BOTID_VERIFY_PATH, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
  })
  const body = await response.json().catch(() => null)

  return {
    // Only an explicit refusal blocks. The server decides whether bots are
    // refused (BOTID_MODE), so every other response lets the visitor through.
    status: response.status === 403 ? 'blocked' : 'allowed',
    verdict: body?.verdict ?? 'unavailable',
  }
}

const verify = async (): Promise<Outcome> => {
  let timer: ReturnType<typeof setTimeout> | undefined

  // BotID's patched `fetch` waits for its challenge script before sending the
  // request, and rejects if that script is blocked. Aborting the request would
  // not interrupt that wait, hence the race against a plain timer.
  const timeout = new Promise<Outcome>((resolve) => {
    timer = setTimeout(() => resolve(FAIL_OPEN), VERIFY_TIMEOUT_MS)
  })

  const outcome = await Promise.race([
    requestVerification().catch(() => FAIL_OPEN),
    timeout,
  ])
  clearTimeout(timer)

  window.umami?.track('botid-verdict', {
    verdict: outcome.verdict,
    status: outcome.status,
  })

  return outcome
}

// One verification per page load, shared by every component and reused across
// client-side navigations.
let verification: Promise<Outcome> | null = null

/**
 * Asks the server whether Vercel BotID considers this visitor a bot.
 *
 * Returns `pending` until the answer arrives, then `allowed` or `blocked`.
 * Callers should hold back expensive data requests until it is `allowed`.
 * Anything other than an explicit refusal (network error, timeout, blocked
 * script) resolves to `allowed`.
 */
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
