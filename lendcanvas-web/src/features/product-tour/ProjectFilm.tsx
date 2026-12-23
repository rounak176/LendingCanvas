import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Download, Image, Pause, Play } from 'lucide-react'
import type { Translate } from '../../shared/content/provider'
import type { TourChapter } from './tour-data'
import { sceneIcons } from './tour-data'

export function ProjectFilm({
  chapter,
  t,
  motion,
  onOpen,
}: {
  chapter: TourChapter
  t: Translate
  motion: boolean
  onOpen: () => void
}) {
  const ref = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.1 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const playing = visible && motion && !paused
  const Icon = sceneIcons[chapter.icon as keyof typeof sceneIcons]
  return (
    <article className="project-film" ref={ref}>
      <div className="film-screen">
        <img
          src={playing ? chapter.film : chapter.poster}
          alt={t(chapter.altKey)}
          width={864}
          height={608}
          loading="lazy"
          decoding="async"
        />
        <span className="film-badge">{t('platform.tour.recorded')}</span>
        <button
          className="film-play"
          disabled={!motion}
          onClick={() => setPaused(!paused)}
          aria-label={t(
            playing ? 'platform.tour.pauseFilm' : 'platform.tour.playFilm',
          )}
          title={t(
            playing ? 'platform.tour.pauseFilm' : 'platform.tour.playFilm',
          )}
        >
          {playing ? (
            <Pause size={16} aria-hidden="true" />
          ) : (
            <Play size={16} aria-hidden="true" />
          )}
        </button>
      </div>
      <div className="film-description">
        <Icon size={20} aria-hidden="true" />
        <h3>{t(chapter.titleKey)}</h3>
        <p>{t(chapter.detailKey)}</p>
        <button className="text-button" onClick={onOpen}>
          {t('platform.tour.openPreview')}
          <ArrowUpRight size={15} aria-hidden="true" />
        </button>
        <div className="film-downloads">
          <a href={chapter.film} download>
            <Download size={13} aria-hidden="true" />
            {t('platform.tour.downloadGif')}
          </a>
          <a href={chapter.poster} download>
            <Image size={13} aria-hidden="true" />
            {t('platform.tour.screenshot')}
          </a>
        </div>
      </div>
    </article>
  )
}
