export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'

const SESSION_KEY = `lendcanvas.demo.name-session:${API_BASE_URL}`
let sessionPromise: Promise<string> | undefined

export class DemoApiError extends Error {
  readonly messageKey?: string

  constructor(status: number, messageKey?: string) {
    super(`Demo API returned ${status}`)
    this.messageKey = messageKey
  }
}

async function loadSession(): Promise<string> {
  let previous: string | null = null
  try {
    previous = localStorage.getItem(SESSION_KEY)
  } catch {
    /* Storage may be disabled. */
  }
  const response = await fetch(`${API_BASE_URL}/v1/demo/site-names/session`, {
    method: 'POST',
    headers: previous ? { 'X-LendCanvas-Demo-Session': previous } : {},
    signal: AbortSignal.timeout(2000),
  })
  if (!response.ok) throw new DemoApiError(response.status)
  const body: unknown = await response.json()
  if (
    !body ||
    typeof body !== 'object' ||
    !('mode' in body) ||
    body.mode !== 'demo' ||
    !('sessionToken' in body) ||
    typeof body.sessionToken !== 'string' ||
    body.sessionToken.length < 40 ||
    body.sessionToken.length > 128
  ) {
    throw new Error('Invalid demo session response')
  }
  try {
    localStorage.setItem(SESSION_KEY, body.sessionToken)
  } catch {
    /* Session remains usable in memory. */
  }
  return body.sessionToken
}

export async function demoSessionHeaders(): Promise<Record<string, string>> {
  sessionPromise ??= loadSession().catch((error) => {
    sessionPromise = undefined
    throw error
  })
  return { 'X-LendCanvas-Demo-Session': await sessionPromise }
}

export async function postDemo(
  path: string,
  payload: unknown,
): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}/v1/demo/chat/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(await demoSessionHeaders()),
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(35000),
  })
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    let messageKey: string | undefined
    if (
      body &&
      typeof body === 'object' &&
      'detail' in body &&
      body.detail &&
      typeof body.detail === 'object' &&
      'messageKey' in body.detail &&
      typeof body.detail.messageKey === 'string'
    ) {
      messageKey = body.detail.messageKey
    }
    throw new DemoApiError(response.status, messageKey)
  }
  return response.json()
}
