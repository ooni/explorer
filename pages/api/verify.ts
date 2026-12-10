import { checkBotId } from 'botid/server'
import { BOTID_CHECK_LEVEL, type BotVerdict } from 'lib/botid'
import type { NextApiRequest, NextApiResponse } from 'next'

type ResponseData = { verdict: BotVerdict } | { error: string }

type BotIdResult = Awaited<ReturnType<typeof checkBotId>>

const toVerdict = (result: BotIdResult): BotVerdict => {
  if (result.isVerifiedBot) return 'verified-bot'
  if (result.isBot) return 'bot'
  return 'human'
}

// Reports whether Vercel BotID considers the caller a bot. Pages call this
// before requesting data from the OONI API (see hooks/useBotVerification.ts).
//
// BOTID_MODE controls what happens to bots:
//   - unset / "monitor": the verdict is logged and returned, nobody is blocked
//   - "enforce": bots get a 403, which the client treats as "do not load data"
//
// A failing check never blocks anyone: it is reported as `error` with a 200.
const verifyHandler = async (
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>,
) => {
  res.setHeader('Cache-Control', 'private, no-store')

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const mode = process.env.BOTID_MODE === 'enforce' ? 'enforce' : 'monitor'

  let result: BotIdResult
  try {
    result = await checkBotId({
      advancedOptions: {
        // The Pages Router has no request context for botid to read from
        // outside of Vercel, so the headers are passed explicitly.
        headers: req.headers,
        checkLevel: BOTID_CHECK_LEVEL,
      },
    })
  } catch (e) {
    console.error('[botid] verification failed', e)
    return res.status(200).json({ verdict: 'error' })
  }

  const verdict = toVerdict(result)

  if (verdict !== 'human') {
    console.log(
      JSON.stringify({
        event: 'botid-verdict',
        verdict,
        verifiedBotName:
          'verifiedBotName' in result ? result.verifiedBotName : undefined,
        mode,
      }),
    )
  }

  if (mode === 'enforce' && result.isBot) {
    return res.status(403).json({ verdict })
  }

  return res.status(200).json({ verdict })
}

export default verifyHandler
