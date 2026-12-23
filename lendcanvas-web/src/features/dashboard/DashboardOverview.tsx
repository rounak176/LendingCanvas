import { ChartNoAxesCombined, CircleDollarSign, UsersRound } from 'lucide-react'
import type { Workspace } from '../../shared/api/workspace'
import { ProgressBar } from '../../shared/ui/ProgressBar'
import type { SampleApplication } from './ApplicationSnapshot'
import { statuses } from './sample-data'
const metricIcons = {
  total_applications: UsersRound,
  pending_review: ChartNoAxesCombined,
  requested_amount_total: CircleDollarSign,
}
type Metric = keyof typeof metricIcons
interface OverviewProps {
  workspace: Workspace
  records: SampleApplication[]
  onSelect: (metric: Metric) => void
}
export function DashboardMetrics({
  workspace: { config, t },
  records,
  onSelect,
}: OverviewProps) {
  const metrics = {
    total_applications: records.length,
    pending_review: records.filter((item) => item.status === 'under_review')
      .length,
    requested_amount_total: records.reduce(
      (sum, item) => sum + item.requested_amount,
      0,
    ),
  }
  const money = (value: number) =>
    new Intl.NumberFormat(config.content.defaultLocale, {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value)
  return (
    <div className="metric-grid">
      {config.dashboard.metrics.map((metric) => {
        const Icon = metricIcons[metric]
        return (
          <button
            className="metric-card"
            key={metric}
            onClick={() => {
              onSelect(metric)
            }}
          >
            <div>
              <span>{t(`platform.dashboard.metrics.${metric}`)}</span>
              <Icon size={19} aria-hidden="true" />
            </div>
            <strong>
              {metric === 'requested_amount_total'
                ? money(metrics[metric])
                : metrics[metric]}
            </strong>
            <p className="metric-hint">
              {t(`platform.dashboard.metricHint.${metric}`)}
            </p>
            <ProgressBar
              label={t(
                metric === 'requested_amount_total'
                  ? 'platform.dashboard.capacityShare'
                  : metric === 'pending_review'
                    ? 'platform.dashboard.reviewShare'
                    : 'platform.dashboard.queueShare',
              )}
              value={
                metric === 'requested_amount_total'
                  ? metrics[metric]
                  : metric === 'pending_review'
                    ? metrics[metric]
                    : records.length
              }
              max={
                metric === 'requested_amount_total'
                  ? Math.max(
                      records.length * config.products[0].amount.maximum,
                      1,
                    )
                  : Math.max(records.length, 1)
              }
              tone={
                metric === 'requested_amount_total'
                  ? 'amber'
                  : metric === 'pending_review'
                    ? 'mint'
                    : 'violet'
              }
            />
          </button>
        )
      })}
    </div>
  )
}
interface PipelineProps {
  workspace: Workspace
  records: SampleApplication[]
  status: string
  setStatus: (status: string) => void
}
export function DashboardPipeline({
  workspace: { t },
  records,
  status,
  setStatus,
}: PipelineProps) {
  return (
    <section className="pipeline-card">
      <div className="pipeline-heading">
        <div>
          <h3>{t('platform.dashboard.pipeline')}</h3>
          <p>{t('platform.dashboard.pipelineHint')}</p>
        </div>
        <ChartNoAxesCombined size={21} aria-hidden="true" />
      </div>
      <div className="pipeline-stages">
        {statuses.map((stage) => {
          const count = records.filter((item) => item.status === stage).length
          return (
            <button
              key={stage}
              aria-pressed={status === stage}
              onClick={() => setStatus(status === stage ? 'all' : stage)}
            >
              <span>{t(`platform.status.${stage}`)}</span>
              <strong>{count}</strong>
              <ProgressBar
                label={t(`platform.status.${stage}`)}
                value={count}
                max={Math.max(records.length, 1)}
                tone={
                  stage === 'under_review'
                    ? 'mint'
                    : stage === 'needs_information'
                      ? 'amber'
                      : 'violet'
                }
              />
            </button>
          )
        })}
      </div>
    </section>
  )
}
