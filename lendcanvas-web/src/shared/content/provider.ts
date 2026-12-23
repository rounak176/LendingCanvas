export interface Catalog {
  locale: string
  bundleVersion: string
  messages: Record<string, string>
}

export interface ContentBundle {
  platform: Catalog
  lender: Catalog
}

// A future HTTP provider implements this boundary without changing components.
export interface ContentProvider {
  load(): Promise<ContentBundle>
}

export class BundledContentProvider implements ContentProvider {
  private readonly bundle: ContentBundle

  constructor(bundle: ContentBundle) {
    this.bundle = bundle
  }

  async load(): Promise<ContentBundle> {
    return this.bundle
  }
}

export type Translate = (
  key: string,
  params?: Record<string, string | number>,
) => string

export function createTranslator(bundle: ContentBundle): Translate {
  const messages = { ...bundle.platform.messages, ...bundle.lender.messages }
  return (key, params = {}) => {
    const message = messages[key]
    if (message === undefined) throw new Error(`Missing content key: ${key}`)
    return message.replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (_, name: string) => {
      if (params[name] === undefined)
        throw new Error(`Missing parameter: ${key}.${name}`)
      return String(params[name])
    })
  }
}
