import { ArrowUpRight, Building2, CircleX, ShieldCheck, X } from 'lucide-react'
import type { Workspace } from '../../shared/api/workspace'
import { ProgressBar } from '../../shared/ui/ProgressBar'
import fixture from '../../generated/contracts/dashboard.example.json'

export type SampleApplication = (typeof fixture.records)[number]
interface Props {
  record: SampleApplication | undefined
  workspace: Workspace
  onClose: () => void
}

export function ApplicationSnapshot({
  record,
  workspace: { config, t },
  onClose,
}: Props) {
  const money = (value: number) =>
    new Intl.NumberFormat(config.content.defaultLocale, {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value)
  return (
    <section
      className="application-snapshot"
      id="application-snapshot"
      aria-label={t('platform.dashboard.detailsTitle')}
    >
      <div className="snapshot-header">
        <div className="card-eyebrow">
          <Building2 size={17} aria-hidden="true" />
          {t('platform.dashboard.detailsTitle')}
        </div>
        {record ? (
          <button
            className="icon-button"
            onClick={onClose}
            aria-label={t('platform.dashboard.closeDetails')}
          >
            <X size={18} />
          </button>
        ) : null}
      </div>
      {record ? (
        <>
          <span className={`status-pill status-${record.status}`}>
            {t(`platform.status.${record.status}`)}
          </span>
          <h3>{record.applicant_name}</h3>
          <span className="numeric muted">{record.reference}</span>
          <strong className="snapshot-amount">
            {money(record.requested_amount)}
            <ArrowUpRight size={22} aria-hidden="true" />
          </strong>
          <ProgressBar
            label={t('platform.dashboard.amountShare')}
            value={record.requested_amount}
            max={config.products[0].amount.maximum}
            tone="amber"
          />
          <p className="snapshot-caption">
            {t('platform.dashboard.amountShare')}
          </p>
          <dl className="snapshot-facts">
            <div>
              <dt>{t('platform.dashboard.years')}</dt>
              <dd>{record.yearsOperating}</dd>
            </div>
            <div>
              <dt>{t('platform.dashboard.revenue')}</dt>
              <dd>{money(record.annualRevenue)}</dd>
            </div>
            <div>
              <dt>{t('platform.dashboard.purpose')}</dt>
              <dd>
                {t(
                  record.purpose === 'equipment'
                    ? 'lender.options.equipment'
                    : 'lender.options.workingCapital',
                )}
              </dd>
            </div>
          </dl>
          <div className="screening-note">
            <ShieldCheck size={20} aria-hidden="true" />
            <div>
              <span>{t('platform.dashboard.screening')}</span>
              <strong>
                {t(`platform.screening.${record.screening_result}`)}
              </strong>
            </div>
          </div>
        </>
      ) : (
        <div className="snapshot-empty">
          <CircleX size={30} aria-hidden="true" />
          <p>{t('platform.dashboard.selectRecord')}</p>
        </div>
      )}
    </section>
  )
}
