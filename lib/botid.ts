// Shared Vercel BotID configuration.
//
// The browser script (see instrumentation-client.ts) attaches BotID headers
// only to same-origin requests matching an entry in `botIdProtectedRoutes`,
// and every route listed here must call `checkBotId()` on the server. A route
// that calls `checkBotId()` without being listed is treated as a bot for
// every visitor.

export const BOTID_VERIFY_PATH = '/api/verify'

// Pinned on both the client and the server so that enabling Deep Analysis in
// the Vercel dashboard cannot start billing for these checks. The two sides
// must use the same level or verification fails.
export const BOTID_CHECK_LEVEL = 'basic' as const

export const botIdProtectedRoutes = [
  {
    path: BOTID_VERIFY_PATH,
    method: 'POST',
    advancedOptions: { checkLevel: BOTID_CHECK_LEVEL },
  },
]

export type BotVerdict = 'human' | 'bot' | 'verified-bot' | 'error'
