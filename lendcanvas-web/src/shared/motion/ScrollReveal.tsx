import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useReducedMotion } from './useReducedMotion'
import './motion.css'

// One reveal per marketing section. Content stays visible without an observer.
export function ScrollReveal({
  children,
  disabled = false,
}: {
  children: ReactNode
  disabled?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const element = ref.current
    if (!element || reduced || disabled || !('IntersectionObserver' in window))
      return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.dataset.visible = 'true'
          observer.disconnect()
        }
      },
      { threshold: 0.08 },
    )
    element.dataset.observed = 'true'
    observer.observe(element)
    return () => {
      observer.disconnect()
      delete element.dataset.observed
    }
  }, [reduced, disabled])
  return (
    <div className="scroll-reveal-container" ref={ref}>
      <div className="scroll-reveal">{children}</div>
    </div>
  )
}
