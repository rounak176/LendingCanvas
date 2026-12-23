import Ajv2020 from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import schema from '../../generated/contracts/lender-config.schema.json'
import type { LendCanvasLenderConfiguration } from '../../generated/lender-config'
import type { Catalog, ContentBundle } from '../content/provider'

const ajv = new Ajv2020({ allErrors: true })
addFormats(ajv)
const validateConfig = ajv.compile<LendCanvasLenderConfiguration>(schema)
const validateCatalog = ajv.compile<Catalog>({
  type: 'object',
  additionalProperties: false,
  required: ['locale', 'bundleVersion', 'messages'],
  properties: {
    locale: { type: 'string' },
    bundleVersion: { type: 'string' },
    messages: {
      type: 'object',
      additionalProperties: { type: 'string', minLength: 1 },
    },
  },
})

export function parseConfiguration(
  value: unknown,
): LendCanvasLenderConfiguration {
  if (!validateConfig(value))
    throw new Error(ajv.errorsText(validateConfig.errors))
  return value
}

export function parseContent(value: unknown): ContentBundle {
  if (
    !value ||
    typeof value !== 'object' ||
    !('platform' in value) ||
    !('lender' in value)
  ) {
    throw new Error('Missing catalog scopes')
  }
  if (!validateCatalog(value.platform) || !validateCatalog(value.lender)) {
    throw new Error('Invalid catalog structure')
  }
  const bundle = { platform: value.platform, lender: value.lender }
  for (const scope of ['platform', 'lender'] as const) {
    const catalog = bundle[scope]
    if (
      Object.keys(catalog.messages).some((key) => !key.startsWith(`${scope}.`))
    ) {
      throw new Error('Catalog ownership violation')
    }
  }
  return bundle
}

export function verifyContentVersion(
  config: LendCanvasLenderConfiguration,
  bundle: ContentBundle,
) {
  for (const catalog of Object.values(bundle)) {
    if (
      catalog.locale !== config.content.defaultLocale ||
      catalog.bundleVersion !== config.content.bundleVersion
    ) {
      throw new Error('Content version mismatch')
    }
  }
}
