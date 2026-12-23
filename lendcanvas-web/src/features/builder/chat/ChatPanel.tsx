import { useEffect, useRef } from 'react'
import type { ConfigurationChat } from './useConfigurationChat'
import { ChatComposer } from './ChatComposer'
import { ProposalCard } from './ProposalCard'
import { PaletteChoices } from './PaletteChoices'
import {
  ArrowUpRight,
  Bot,
  CornerDownRight,
  LoaderCircle,
  Sparkles,
} from 'lucide-react'

const examples = [
  'platform.chat.example.name',
  'platform.chat.example.amount',
  'platform.chat.example.appointments',
]

export function ChatPanel({ chat }: { chat: ConfigurationChat }) {
  const {
    workspace: { t, config, chat: provider },
    messages,
    proposal,
    busy,
    errorKey,
    suggestions,
  } = chat
  const firstLoad = messages.length === 1
  const options = firstLoad
    ? examples.map((key) => t(key))
    : chat.paletteOptions
      ? []
      : suggestions
  const transcript = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const container = transcript.current
    if (container) container.scrollTop = container.scrollHeight
  }, [messages, proposal, busy, errorKey])
  return (
    <section className="chat-panel" aria-label={t('platform.chat.title')}>
      <header className="chat-panel-header">
        <span className="assistant-mark" aria-hidden="true">
          <Bot size={22} aria-hidden="true" />
        </span>
        <div>
          <h2>{t('platform.chat.title')}</h2>
          <p>{t('platform.chat.subtitle')}</p>
        </div>
        <span className="chat-demo-badge">
          {t(
            provider.configured
              ? 'platform.chat.gemini.badge'
              : 'platform.chat.gemini.setupBadge',
          )}
        </span>
      </header>
      {chat.resetNotice ? (
        <p className="chat-reset-notice" role="status">
          {t('platform.chat.reset.done')}
        </p>
      ) : null}
      <div
        className="chat-transcript"
        ref={transcript}
        role="log"
        aria-live="polite"
        aria-label={t('platform.chat.conversation')}
      >
        {messages.map((message) => (
          <article
            className={`chat-message chat-message-${message.role}`}
            key={message.id}
          >
            <span className="chat-author">
              {t(`platform.chat.author.${message.role}`)}
            </span>
            <p>{message.text}</p>
          </article>
        ))}
        {proposal ? (
          <ProposalCard
            proposal={proposal}
            t={t}
            locale={config.content.defaultLocale}
            busy={busy !== null}
            onConfirm={() => void chat.confirm()}
            onDiscard={chat.discard}
          />
        ) : null}
        {busy ? (
          <p className="chat-progress" role="status">
            <LoaderCircle size={15} aria-hidden="true" />
            {t(
              busy === 'resetting'
                ? 'platform.chat.reset.busy'
                : busy === 'sending'
                  ? 'platform.chat.thinking'
                  : 'platform.chat.applying',
            )}
          </p>
        ) : null}
        {errorKey ? (
          <p className="chat-error" role="alert">
            {t(errorKey)}
          </p>
        ) : null}
      </div>
      {!busy && !proposal && (firstLoad || chat.paletteOptions) ? (
        <PaletteChoices
          t={t}
          current={config.branding.theme.palette}
          disabled={!provider.configured}
          onChoose={(message) => void chat.send(message)}
        />
      ) : null}
      {!busy && !proposal && options.length > 0 ? (
        <div className="chat-example-area">
          <p>
            <Sparkles size={12} aria-hidden="true" />
            {t(
              firstLoad
                ? 'platform.chat.demo.suggestions'
                : 'platform.chat.contextSuggestions',
            )}
          </p>
          <div className="chat-examples" data-starters={firstLoad}>
            {options.map((option) => (
              <button
                key={option}
                disabled={
                  busy !== null || proposal !== null || !provider.configured
                }
                onClick={() => void chat.send(option)}
              >
                {option}
                <ArrowUpRight size={13} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {proposal ? (
        <p className="chat-context-hint">
          <CornerDownRight size={14} aria-hidden="true" />
          {t('platform.chat.proposal.pending')}
        </p>
      ) : null}
      <ChatComposer
        t={t}
        disabled={busy !== null || proposal !== null || !provider.configured}
        onSend={(message) => void chat.send(message)}
      />
      <p className="chat-demo-notice">
        {t(
          provider.configured
            ? 'platform.chat.gemini.notice'
            : 'platform.chat.gemini.setupNotice',
        )}
      </p>
    </section>
  )
}
