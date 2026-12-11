import { checkBotId } from 'botid/server'
import type { NextApiRequest, NextApiResponse } from 'next'

export type BotVerdict = 'human' | 'bot' | 'verified-bot' | 'error'

type ResponseData =
  | { verdict: BotVerdict; verifiedBotName?: string }
  | { error: string }

type BotIdResult = Awaited<ReturnType<typeof checkBotId>>

const toVerdict = (result: BotIdResult): BotVerdict => {
  if (result.isVerifiedBot) return 'verified-bot'
  if (result.isBot) return 'bot'
  return 'human'
}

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
      advancedOptions: { headers: req.headers },
    })
  } catch (e) {
    console.error('[botid] verification failed', e)
    return res.status(200).json({ verdict: 'error' })
  }

  const verdict = toVerdict(result)
  const verifiedBotName =
    'verifiedBotName' in result ? result.verifiedBotName : undefined

  if (mode === 'enforce' && verdict !== 'human') {
    return res.status(403).json({ verdict, verifiedBotName })
  }

  return res.status(200).json({ verdict, verifiedBotName })
}

export default verifyHandler
