import { useState, useSyncExternalStore } from 'react'

// Tablets start with the icon rail, while an explicit choice survives resizing.
const tabletQuery = '(min-width: 768px) and (max-width: 1100px)'
function subscribe(onChange: () => void) {
  const media = window.matchMedia(tabletQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}
const getSnapshot = () => window.matchMedia(tabletQuery).matches

export function useSidebar() {
  const tablet = useSyncExternalStore(subscribe, getSnapshot, () => false)
  const [preference, setPreference] = useState<boolean | null>(null)
  const collapsed = preference ?? tablet
  return { collapsed, toggle: () => setPreference(!collapsed) }
}
