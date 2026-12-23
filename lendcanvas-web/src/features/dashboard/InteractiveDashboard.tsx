import { useState } from 'react'
import { FlaskConical } from 'lucide-react'
import type { Workspace } from '../../shared/api/workspace'
import { SectionHeading } from '../../shared/ui/SectionHeading'
import { ApplicationSnapshot } from './ApplicationSnapshot'
import fixture from '../../generated/contracts/dashboard.example.json'

import { DashboardMetrics, DashboardPipeline } from './DashboardOverview'
import { QueueFilters } from './QueueFilters'
import { ApplicationQueue } from './ApplicationQueue'

export function DashboardPreview({
  workspace,
  embedded = false,
}: {
  workspace: Workspace
  embedded?: boolean
}) {
  const { config, t } = workspace
  const [sample, setSample] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [screening, setScreening] = useState('all')
  const [date, setDate] = useState('all')
  const [sort, setSort] = useState('newest')
  const [selected, setSelected] = useState<string | null>(null)
  const records = sample ? fixture.records : []
  const filtered = records
    .filter(
      (item) =>
        `${item.reference} ${item.applicant_name}`
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (status === 'all' || item.status === status) &&
        (screening === 'all' || item.screening_result === screening) &&
        (date === 'all' || item.created_at.slice(0, 10) === date),
    )
    .sort((a, b) =>
      sort === 'amount'
        ? b.requested_amount - a.requested_amount
        : Date.parse(b.created_at) - Date.parse(a.created_at),
    )
  function reset() {
    setSearch('')
    setStatus('all')
    setScreening('all')
    setDate('all')
    setSort('newest')
  }
  return (
    <>
      <SectionHeading
        level={embedded ? 'h2' : 'h1'}
        title={t('platform.ui.dashboard')}
        body={t('platform.ui.dashboardBody')}
      />
      <div className="sample-notice">
        <div>
          <FlaskConical size={18} aria-hidden="true" />
          <span>{t('platform.dashboard.sampleNotice')}</span>
        </div>
        <button
          className="text-button"
          onClick={() => {
            setSample(!sample)
            setSelected(null)
            reset()
          }}
        >
          {t(
            sample
              ? 'platform.dashboard.emptyMode'
              : 'platform.dashboard.sampleMode',
          )}
        </button>
      </div>
      <DashboardMetrics
        workspace={workspace}
        records={records}
        onSelect={(metric) => {
          reset()
          if (metric === 'pending_review') setStatus('under_review')
          else if (metric === 'requested_amount_total') setSort('amount')
        }}
      />
      <DashboardPipeline
        workspace={workspace}
        records={records}
        status={status}
        setStatus={setStatus}
      />
      <div className="dashboard-workspace">
        <section className="dashboard-table">
          <div className="queue-header">
            <div>
              <h3>{t('platform.dashboard.reviewQueue')}</h3>
              <p>
                <span className="numeric">{filtered.length}</span>{' '}
                {t('platform.dashboard.results')}
              </p>
            </div>
            <span className="sample-badge">
              <FlaskConical size={13} aria-hidden="true" />
              {t('platform.dashboard.sample')}
            </span>
          </div>
          <QueueFilters
            workspace={workspace}
            records={records}
            search={search}
            status={status}
            screening={screening}
            date={date}
            sort={sort}
            setSearch={setSearch}
            setStatus={setStatus}
            setScreening={setScreening}
            setDate={setDate}
            setSort={setSort}
            reset={reset}
          />
          <ApplicationQueue
            workspace={workspace}
            records={records}
            filtered={filtered}
            selected={selected}
            setSelected={setSelected}
          />
        </section>
        <ApplicationSnapshot
          workspace={workspace}
          record={records.find((record) => record.reference === selected)}
          onClose={() => setSelected(null)}
        />
      </div>
      <div className="review-tools">
        <div>
          <h3>{t('platform.scaffold.tools')}</h3>
          <p>{t('platform.dashboard.actionsUnavailable')}</p>
        </div>
        <div>
          {config.dashboard.actions.map((action) => (
            <button className="secondary-button" disabled key={action}>
              {t(`platform.dashboard.actions.${action}`)}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
