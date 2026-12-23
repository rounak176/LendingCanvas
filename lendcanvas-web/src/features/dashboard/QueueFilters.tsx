import {
  ArrowDownWideNarrow,
  CalendarDays,
  ListFilter,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import type { Workspace } from '../../shared/api/workspace'
import type { SampleApplication } from './ApplicationSnapshot'
import { statuses } from './sample-data'
interface Props {
  workspace: Workspace
  records: SampleApplication[]
  search: string
  status: string
  screening: string
  date: string
  sort: string
  setSearch: (value: string) => void
  setStatus: (value: string) => void
  setScreening: (value: string) => void
  setDate: (value: string) => void
  setSort: (value: string) => void
  reset: () => void
}
export function QueueFilters({
  workspace: { config, t },
  records,
  search,
  status,
  screening,
  date,
  sort,
  setSearch,
  setStatus,
  setScreening,
  setDate,
  setSort,
  reset,
}: Props) {
  return (
    <>
      <div className="queue-controls">
        <label className="search-label">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">{t('platform.dashboard.search')}</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('platform.dashboard.search')}
          />
        </label>
        <label className="select-control">
          <ArrowDownWideNarrow size={15} aria-hidden="true" />
          <span className="sr-only">{t('platform.dashboard.sort')}</span>
          <select
            aria-label={t('platform.dashboard.sort')}
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="newest">
              {t('platform.dashboard.sort.newest')}
            </option>
            <option value="amount">
              {t('platform.dashboard.sort.amount')}
            </option>
          </select>
        </label>
      </div>
      <div className="queue-filters">
        {config.dashboard.filters.includes('status') ? (
          <label className="select-control">
            <ListFilter size={15} aria-hidden="true" />
            <select
              aria-label={t('platform.dashboard.statusFilter')}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">{t('platform.dashboard.allStatuses')}</option>
              {statuses.map((item) => (
                <option key={item} value={item}>
                  {t(`platform.status.${item}`)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {config.dashboard.filters.includes('screening_result') ? (
          <label className="select-control">
            <SlidersHorizontal size={15} aria-hidden="true" />
            <select
              aria-label={t('platform.dashboard.filters.screening_result')}
              value={screening}
              onChange={(event) => setScreening(event.target.value)}
            >
              <option value="all">
                {t('platform.dashboard.allScreening')}
              </option>
              {['meets_initial_criteria', 'manual_review'].map((item) => (
                <option key={item} value={item}>
                  {t(`platform.screening.${item}`)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {config.dashboard.filters.includes('created_at') ? (
          <label className="select-control">
            <CalendarDays size={15} aria-hidden="true" />
            <select
              aria-label={t('platform.dashboard.filters.created_at')}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            >
              <option value="all">{t('platform.dashboard.allDates')}</option>
              {[
                ...new Set(records.map((item) => item.created_at.slice(0, 10))),
              ].map((item) => (
                <option key={item} value={item}>
                  {new Intl.DateTimeFormat(config.content.defaultLocale, {
                    day: 'numeric',
                    month: 'short',
                  }).format(new Date(item))}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <button className="text-button" onClick={reset}>
          {t('platform.dashboard.resetFilters')}
        </button>
      </div>
    </>
  )
}
