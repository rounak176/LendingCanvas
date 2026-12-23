import { ArrowUpRight, Inbox } from 'lucide-react'
import type { Workspace } from '../../shared/api/workspace'
import { ProgressBar } from '../../shared/ui/ProgressBar'
import type { SampleApplication } from './ApplicationSnapshot'
interface Props {
  workspace: Workspace
  records: SampleApplication[]
  filtered: SampleApplication[]
  selected: string | null
  setSelected: (value: string | null) => void
}
export function ApplicationQueue({
  workspace: { config, t },
  records,
  filtered,
  selected,
  setSelected,
}: Props) {
  const money = (value: number) =>
    new Intl.NumberFormat(config.content.defaultLocale, {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value)
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {config.dashboard.columns.map((column) => (
              <th scope="col" key={column}>
                {t(`platform.dashboard.columns.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.map((record) => (
            <tr
              key={record.reference}
              data-selected={selected === record.reference}
            >
              {config.dashboard.columns.map((column) => (
                <td key={column}>
                  {column === 'reference' ? (
                    <button
                      className="record-button"
                      aria-label={t('platform.application.reference', {
                        reference: record.reference,
                      })}
                      aria-expanded={selected === record.reference}
                      aria-controls="application-snapshot"
                      onClick={() =>
                        setSelected(
                          selected === record.reference
                            ? null
                            : record.reference,
                        )
                      }
                    >
                      {record.reference}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  ) : column === 'requested_amount' ? (
                    <div className="amount-cell">
                      <strong>{money(record.requested_amount)}</strong>
                      <ProgressBar
                        label={t('platform.dashboard.amountShare')}
                        value={record.requested_amount}
                        max={config.products[0].amount.maximum}
                      />
                    </div>
                  ) : column === 'status' ? (
                    <span className={`status-pill status-${record.status}`}>
                      {t(`platform.status.${record.status}`)}
                    </span>
                  ) : column === 'screening_result' ? (
                    <span
                      className={`screening-result screening-${record.screening_result}`}
                    >
                      {t(`platform.screening.${record.screening_result}`)}
                    </span>
                  ) : column === 'created_at' ? (
                    new Intl.DateTimeFormat(config.content.defaultLocale, {
                      day: 'numeric',
                      month: 'short',
                      timeZone: config.appointments.timeZone,
                    }).format(new Date(record.created_at))
                  ) : (
                    record.applicant_name
                  )}
                </td>
              ))}
            </tr>
          ))}
          {filtered.length === 0 ? (
            <tr>
              <td
                className="empty-state"
                colSpan={config.dashboard.columns.length}
              >
                <Inbox size={28} aria-hidden="true" />
                <p>
                  {t(
                    records.length
                      ? 'platform.dashboard.noResults'
                      : 'platform.dashboard.empty',
                  )}
                </p>
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  )
}
