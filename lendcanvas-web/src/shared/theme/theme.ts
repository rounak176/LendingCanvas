import { useState } from 'react'

export type Theme = 'dark' | 'light'
const storageKey = 'lendcanvas.appearance.v1'

function storedTheme(): Theme {
  try {
    return localStorage.getItem(storageKey) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

// Apply before loading the workspace, so the first app render uses the saved mode.
export function initializeTheme() {
  document.documentElement.dataset.theme = storedTheme()
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(storedTheme)
  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    setTheme(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // Mode switching still works when browser storage is unavailable.
    }
  }
  return { theme, toggle }
}
