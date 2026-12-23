import Ajv from 'ajv'
import type { LendCanvasLenderConfiguration } from '../../generated/lender-config'
import { parseConfiguration } from '../config/validation'
import { postDemo } from './transport'

type Operation =
  | { kind: 'palette'; palette: 'navy_teal' | 'indigo_slate' }
  | { kind: 'maximum_amount'; amount: number }
  | { kind: 'appointments'; enabled: boolean }
  | { kind: 'site_name'; name: string }

export interface Proposal {
  operation: Operation
  labelKey: string
  before: string
  after: string
  baseHash: string
}

interface ChatReply {
  mode: 'demo'
  replyKey: string
  proposal: Proposal | null
  replyText: string | null
  paletteOptions: boolean
  suggestions: string[]
}

const ajv = new Ajv()
const validateReply = ajv.compile<ChatReply>({
  type: 'object',
  required: [
    'mode',
    'replyKey',
    'proposal',
    'replyText',
    'suggestions',
    'paletteOptions',
  ],
  additionalProperties: false,
  properties: {
    mode: { const: 'demo' },
    replyKey: { type: 'string' },
    paletteOptions: { type: 'boolean' },
    suggestions: {
      type: 'array',
      maxItems: 3,
      items: { type: 'string', minLength: 1, maxLength: 160 },
    },
    replyText: { type: ['string', 'null'], minLength: 1, maxLength: 1200 },
    proposal: {
      anyOf: [
        { type: 'null' },
        {
          type: 'object',
          additionalProperties: false,
          required: ['operation', 'labelKey', 'before', 'after', 'baseHash'],
          properties: {
            labelKey: { type: 'string' },
            before: { type: 'string' },
            after: { type: 'string' },
            baseHash: { type: 'string', pattern: '^[a-f0-9]{64}$' },
            operation: {
              oneOf: [
                {
                  type: 'object',
                  additionalProperties: false,
                  required: ['kind', 'name'],
                  properties: {
                    kind: { const: 'site_name' },
                    name: { type: 'string', minLength: 1, maxLength: 120 },
                  },
                },
                {
                  type: 'object',
                  additionalProperties: false,
                  required: ['kind', 'palette'],
                  properties: {
                    kind: { const: 'palette' },
                    palette: { enum: ['navy_teal', 'indigo_slate'] },
                  },
                },
                {
                  type: 'object',
                  additionalProperties: false,
                  required: ['kind', 'amount'],
                  properties: {
                    kind: { const: 'maximum_amount' },
                    amount: {
                      type: 'integer',
                      minimum: 1,
                      maximum: 1000000000,
                    },
                  },
                },
                {
                  type: 'object',
                  additionalProperties: false,
                  required: ['kind', 'enabled'],
                  properties: {
                    kind: { const: 'appointments' },
                    enabled: { type: 'boolean' },
                  },
                },
              ],
            },
          },
        },
      ],
    },
  },
})

export async function sendDemoMessage(
  message: string,
  configuration: LendCanvasLenderConfiguration,
  history: { role: 'user' | 'assistant'; text: string }[],
) {
  const reply = await postDemo('messages', { message, configuration, history })
  if (!validateReply(reply)) throw new Error('Invalid demo chat response')
  return reply
}

export async function applyDemoProposal(
  proposal: Proposal,
  configuration: LendCanvasLenderConfiguration,
) {
  const reply = await postDemo('apply', { proposal, configuration })
  return parseConfigurationReply(reply)
}

export async function resetDemoConfiguration() {
  return parseConfigurationReply(await postDemo('reset', {}))
}

function parseConfigurationReply(reply: unknown) {
  if (
    !reply ||
    typeof reply !== 'object' ||
    !('mode' in reply) ||
    reply.mode !== 'demo' ||
    !('configuration' in reply) ||
    !('replyKey' in reply) ||
    typeof reply.replyKey !== 'string'
  ) {
    throw new Error('Invalid demo application response')
  }
  return {
    configuration: parseConfiguration(reply.configuration),
    replyKey: reply.replyKey,
  }
}
