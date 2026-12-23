import { Check } from 'lucide-react'
import type { Translate } from '../../../shared/content/provider'
import { palettes } from './palettes'
import type { Palette } from './palettes'
import './palette-choices.css'

export function PaletteSwatches({ palette }: { palette: Palette }) {
  return (
    <span className="palette-swatches" aria-hidden="true">
      {palettes[palette].colors.map((color) => (
        <span key={color} style={{ backgroundColor: color }} />
      ))}
    </span>
  )
}

export function PaletteChoices({
  t,
  current,
  disabled,
  onChoose,
}: {
  t: Translate
  current: Palette
  disabled: boolean
  onChoose: (message: string) => void
}) {
  return (
    <section
      className="palette-choices"
      aria-label={t('platform.chat.palette.title')}
    >
      <h3>{t('platform.chat.palette.title')}</h3>
      <p>{t('platform.chat.palette.hint')}</p>
      <div className="palette-choice-grid">
        {(Object.keys(palettes) as Palette[]).map((palette) => (
          <button
            key={palette}
            type="button"
            aria-pressed={current === palette}
            aria-label={t('platform.chat.palette.choose', {
              palette: t(`platform.chat.palette.${palette}`),
            })}
            disabled={disabled || current === palette}
            onClick={() =>
              onChoose(t(`platform.chat.palette.request.${palette}`))
            }
          >
            <PaletteSwatches palette={palette} />
            <strong>{t(`platform.chat.palette.${palette}`)}</strong>
            {current === palette ? (
              <small>
                <Check size={12} aria-hidden="true" />
                {t('platform.chat.palette.current')}
              </small>
            ) : null}
          </button>
        ))}
      </div>
    </section>
  )
}
