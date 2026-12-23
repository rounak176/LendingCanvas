import { ArrowDown, ArrowUpRight, ScanLine } from 'lucide-react'
import type { MouseEvent } from 'react'
import type { Translate } from '../../shared/content/provider'
import { chapters, sceneIcons } from './tour-data'
import type { TourChapter } from './tour-data'
import { useScrollStory } from './useScrollStory'

export function StoryScenes({
  t,
  motion,
  onOpen,
}: {
  t: Translate
  motion: boolean
  onOpen: (view: TourChapter['view']) => void
}) {
  const { story, screen, progress, active } = useScrollStory(motion)
  function scrollToChapter(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.detail === 0 || !motion) return
    event.preventDefault()
    document
      .getElementById(`tour-${id}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  return (
    <section
      className="creation-story"
      aria-label={t('platform.tour.process')}
      ref={story}
    >
      <div className="story-chapters">
        {chapters.map((chapter, index) => {
          const Icon = sceneIcons[chapter.icon as keyof typeof sceneIcons]
          return (
            <article
              className="story-chapter"
              id={`tour-${chapter.id}`}
              key={chapter.id}
              data-story-chapter
              data-active={active === index}
            >
              <span className="story-step">
                <Icon size={18} aria-hidden="true" />
                {String(index + 1).padStart(2, '0')} /{' '}
                {String(chapters.length).padStart(2, '0')}
              </span>
              <h2>{t(chapter.titleKey)}</h2>
              <p>{t(chapter.bodyKey)}</p>
              <div className="story-tags">
                {chapter.tags.map((key) => (
                  <span key={key}>{t(key)}</span>
                ))}
              </div>
              <img
                className="story-mobile-poster"
                src={chapter.poster}
                alt={t(chapter.altKey)}
                width={864}
                height={608}
                loading="lazy"
              />
              <button
                className="text-button"
                onClick={() => onOpen(chapter.view)}
              >
                {t('platform.tour.try')}
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
              {index < chapters.length - 1 ? (
                <a
                  className="story-next"
                  href={`#tour-${chapters[index + 1].id}`}
                  onClick={(event) =>
                    scrollToChapter(event, chapters[index + 1].id)
                  }
                >
                  {t('platform.tour.keepScrolling')}
                  <ArrowDown size={14} aria-hidden="true" />
                </a>
              ) : null}
            </article>
          )
        })}
      </div>
      <div className="story-visual">
        <div className="story-scene-label">
          <ScanLine size={15} aria-hidden="true" />
          <span>{t('platform.tour.recorded')}</span>
          <span className="numeric">
            0{active + 1} / {String(chapters.length).padStart(2, '0')}
          </span>
        </div>
        <div className="story-screen" ref={screen}>
          <div className="story-window-bar">
            <span aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>{t('platform.tour.previewLabel')}</span>
          </div>
          <div className="story-image-stack">
            {chapters.map((chapter, index) => (
              <img
                key={chapter.id}
                src={chapter.poster}
                alt={t(chapter.altKey)}
                width={864}
                height={608}
                data-active={active === index}
                aria-hidden={active !== index}
                loading="eager"
              />
            ))}
          </div>
        </div>
        <div className="story-progress" aria-hidden="true">
          <span ref={progress} />
        </div>
        <p className="story-caption" aria-live="polite">
          {t(chapters[active].detailKey)}
        </p>
        <nav className="story-index" aria-label={t('platform.tour.chapters')}>
          {chapters.map((chapter, index) => (
            <a
              key={chapter.id}
              href={`#tour-${chapter.id}`}
              aria-current={active === index ? 'step' : undefined}
              onClick={(event) => scrollToChapter(event, chapter.id)}
            >
              <span className="numeric">0{index + 1}</span>
              {t(chapter.titleKey)}
            </a>
          ))}
        </nav>
      </div>
    </section>
  )
}
