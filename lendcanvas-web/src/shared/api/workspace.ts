import configuration from '../../generated/contracts/lender.example.json'
import platform from '../../generated/contracts/platform.en-IN.json'
import lender from '../../generated/contracts/lender-demo.en-IN.json'
import {
  parseConfiguration,
  parseContent,
  verifyContentVersion,
} from '../config/validation'
import { BundledContentProvider, createTranslator } from '../content/provider'
import { API_BASE_URL, demoSessionHeaders } from './transport'

function parseWorkspace(
  configuration: unknown,
  catalogs: unknown,
  source: 'connected' | 'offline',
  chat: unknown,
) {
  const config = parseConfiguration(configuration)
  const content = parseContent(catalogs)
  verifyContentVersion(config, content)
  if (
    !chat ||
    typeof chat !== 'object' ||
    !('provider' in chat) ||
    chat.provider !== 'gemini' ||
    !('configured' in chat) ||
    typeof chat.configured !== 'boolean' ||
    !('model' in chat) ||
    !(chat.model === null || typeof chat.model === 'string')
  ) {
    throw new Error('Invalid chat provider status')
  }
  return {
    config,
    content,
    t: createTranslator(content),
    source,
    chat: {
      provider: 'gemini' as const,
      configured: chat.configured,
      model: chat.model,
    },
  }
}

export type Workspace = ReturnType<typeof parseWorkspace>

export async function loadWorkspace(): Promise<Workspace> {
  const provider = new BundledContentProvider({ platform, lender })
  const bundledContent = await provider.load()
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/v1/demo/configuration`, {
      headers: await demoSessionHeaders(),
      signal: AbortSignal.timeout(2000),
    })
  } catch {
    // A disconnected backend is expected in local fixture mode and visibly labeled.
    return parseWorkspace(configuration, bundledContent, 'offline', {
      provider: 'gemini',
      configured: false,
      model: null,
    })
  }
  if (!response.ok) throw new Error(`Demo API returned ${response.status}`)
  const payload: unknown = await response.json()
  if (
    !payload ||
    typeof payload !== 'object' ||
    !('mode' in payload) ||
    payload.mode !== 'fixture' ||
    !('configuration' in payload) ||
    !('catalogs' in payload) ||
    !('chat' in payload)
  ) {
    throw new Error('Invalid fixture API envelope')
  }
  return parseWorkspace(
    payload.configuration,
    payload.catalogs,
    'connected',
    payload.chat,
  )
}
