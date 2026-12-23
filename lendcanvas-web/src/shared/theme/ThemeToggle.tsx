import { Moon, Sun } from 'lucide-react'
import type { Translate } from '../content/provider'
import type { Theme } from './theme'
import './theme-toggle.css'

interface Props {
  theme: Theme
  onToggle: () => void
  t: Translate
}

export function ThemeToggle({ theme, onToggle, t }: Props) {
  const Icon = theme === 'dark' ? Sun : Moon
  const target = theme === 'dark' ? 'light' : 'dark'
  const label = t(`platform.theme.switchTo.${target}`)
  return (
    <button
      className="theme-toggle"
      onClick={onToggle}
      aria-label={label}
      title={label}
    >
      <Icon size={16} aria-hidden="true" />
      <span>{t(`platform.theme.${target}`)}</span>
    </button>
  )
}
