import { ArrowUpRight, WalletCards } from 'lucide-react'
import type { Workspace } from '../../shared/api/workspace'
import { ProgressBar } from '../../shared/ui/ProgressBar'

interface Props {
  workspace: Workspace
  amount: number
  onAmount: (amount: number) => void
  completed: number
  total: number
  percentage: number
}

export function FundingProgress({
  workspace: { config, t },
  amount,
  onAmount,
  completed,
  total,
  percentage,
}: Props) {
  const { minimum, maximum } = config.products[0].amount
  const money = (value: number) =>
    new Intl.NumberFormat(config.content.defaultLocale, {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value)
  const presets = [
    ...new Set([minimum, Math.round((minimum + maximum) / 2), maximum]),
  ]
  return (
    <div className="funding-progress-grid">
      <section className="funding-card">
        <div className="card-eyebrow">
          <WalletCards size={16} aria-hidden="true" />
          {t('platform.form.amount')}
        </div>
        <strong className="funding-value">
          {money(amount)}
          <ArrowUpRight size={23} aria-hidden="true" />
        </strong>
        <ProgressBar
          label={t('platform.form.amount')}
          value={amount}
          max={maximum}
        />
        <label className="sr-only" htmlFor="funding-slider">
          {t('platform.form.amountSlider')}
        </label>
        <input
          id="funding-slider"
          className="amount-slider"
          type="range"
          min={minimum}
          max={maximum}
          step={1}
          value={Math.min(maximum, Math.max(minimum, amount))}
          onChange={(event) => onAmount(Number(event.target.value))}
        />
        <div className="range-limits">
          <span>{money(minimum)}</span>
          <span>{money(maximum)}</span>
        </div>
        <div className="amount-presets">
          {presets.map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={value === amount}
              onClick={() => onAmount(value)}
            >
              {money(value)}
            </button>
          ))}
        </div>
      </section>
      <section className="completion-card">
        <p className="card-eyebrow">{t('platform.form.progress')}</p>
        <strong className="completion-value">
          {percentage}
          <span>%</span>
        </strong>
        <ProgressBar
          label={t('platform.form.progress')}
          value={percentage}
          tone="mint"
        />
        <p>
          <span className="numeric">
            {completed} / {total}
          </span>{' '}
          {t('platform.form.requiredAnswers')}
        </p>
      </section>
    </div>
  )
}
