import type { Proposal } from '../../../shared/api/demo-chat'
import type { Translate } from '../../../shared/content/provider'
import { PaletteSwatches } from './PaletteChoices'
import { isPalette } from './palettes'
import { ArrowRight, Check, GitCompareArrows, X } from 'lucide-react'

interface Props {
  proposal: Proposal
  t: Translate
  locale: string
  busy: boolean
  onConfirm: () => void
  onDiscard: () => void
}

export function ProposalCard({
  proposal,
  t,
  locale,
  busy,
  onConfirm,
  onDiscard,
}: Props) {
  function display(value: string) {
    switch (proposal.operation.kind) {
      case 'site_name':
        return value
      case 'palette':
        return t(`platform.chat.palette.${value}`)
      case 'appointments':
        return t(
          value === 'true' ? 'platform.chat.enabled' : 'platform.chat.disabled',
        )
      case 'maximum_amount':
        return new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(Number(value))
    }
  }
  return (
    <section
      className="chat-proposal"
      aria-label={t('platform.chat.proposal.title')}
    >
      <p className="chat-proposal-eyebrow">
        <GitCompareArrows size={14} aria-hidden="true" />
        {t('platform.chat.proposal.title')}
      </p>
      <h3>{t(proposal.labelKey)}</h3>
      <div className="proposal-comparison">
        <div>
          <span>{t('platform.chat.proposal.before')}</span>
          <strong>{display(proposal.before)}</strong>
          {proposal.operation.kind === 'palette' &&
          isPalette(proposal.before) ? (
            <PaletteSwatches palette={proposal.before} />
          ) : null}
        </div>
        <ArrowRight size={16} aria-hidden="true" />
        <div>
          <span>{t('platform.chat.proposal.after')}</span>
          <strong>{display(proposal.after)}</strong>
          {proposal.operation.kind === 'palette' ? (
            <PaletteSwatches palette={proposal.operation.palette} />
          ) : null}
        </div>
      </div>
      <div className="proposal-actions">
        <button className="primary-button" disabled={busy} onClick={onConfirm}>
          <Check size={15} aria-hidden="true" />
          {t('platform.chat.proposal.apply')}
        </button>
        <button className="text-button" disabled={busy} onClick={onDiscard}>
          <X size={14} aria-hidden="true" />
          {t('platform.chat.proposal.discard')}
        </button>
      </div>
    </section>
  )
}
