interface Props {
  label: string
  value: number
  max?: number
  tone?: 'violet' | 'mint' | 'amber'
}

export function ProgressBar({
  label,
  value,
  max = 100,
  tone = 'violet',
}: Props) {
  const bounded = Math.min(Math.max(value, 0), max)
  const ratio = max > 0 ? bounded / max : 0
  return (
    <div
      className="progress-track"
      data-tone={tone}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(bounded)}
    >
      <span
        className="progress-fill"
        style={{ transform: `scaleX(${ratio})` }}
      />
    </div>
  )
}
