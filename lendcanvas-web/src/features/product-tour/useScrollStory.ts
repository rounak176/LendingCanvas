import { useEffect, useRef, useState } from 'react'

export function useScrollStory(motion: boolean) {
  const story = useRef<HTMLDivElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLSpanElement>(null)
  const [active, setActive] = useState(0)
  useEffect(() => {
    const root = story.current
    if (!root) return
    const screenElement = screen.current
    const progressElement = progress.current
    const chapters = [
      ...root.querySelectorAll<HTMLElement>('[data-story-chapter]'),
    ]
    let frame = 0
    function update() {
      frame = 0
      let next = 0
      chapters.forEach((chapter, index) => {
        if (chapter.getBoundingClientRect().top < innerHeight * 0.56)
          next = index
      })
      setActive((previous) => (previous === next ? previous : next))
      const bounds = root!.getBoundingClientRect()
      const ratio = Math.max(
        0,
        Math.min(
          1,
          (innerHeight * 0.65 - bounds.top) /
            Math.max(1, bounds.height - innerHeight * 0.35),
        ),
      )
      if (progressElement) progressElement.style.transform = `scaleX(${ratio})`
      if (screenElement)
        screenElement.style.transform =
          motion && !document.activeElement?.matches(':focus-visible')
            ? `perspective(1400px) rotateY(${-4 + ratio * 8}deg) rotateX(${3 - ratio * 6}deg) translateY(${8 - ratio * 16}px)`
            : 'none'
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (screenElement) screenElement.style.transform = 'none'
    }
  }, [motion])
  return { story, screen, progress, active }
}
