import { useState } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  Clapperboard,
  Pause,
  Play,
  ShieldCheck,
} from 'lucide-react'
import type { Workspace } from '../../shared/api/workspace'
import { ScrollReveal } from '../../shared/motion/ScrollReveal'
import { useReducedMotion } from '../../shared/motion/useReducedMotion'
import { StoryScenes } from './StoryScenes'
import { chapters } from './tour-data'
import type { TourChapter } from './tour-data'
import { ProjectFilm } from './ProjectFilm'
import './tour.css'

export function ProductTour({
  workspace: { t },
  onOpen,
}: {
  workspace: Workspace
  onOpen: (view: TourChapter['view']) => void
}) {
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const motion = !reduced && !paused
  return (
    <div className="product-tour" data-motion={motion ? 'on' : 'off'}>
      <section className="tour-hero">
        <div className="tour-kicker">
          <span />
          <Clapperboard size={14} aria-hidden="true" />
          {t('platform.tour.eyebrow')}
        </div>
        <h1>
          {t('platform.tour.title')}
          <em>{t('platform.tour.titleAccent')}</em>
        </h1>
        <p>{t('platform.tour.intro')}</p>
        <div className="tour-hero-actions">
          <button className="primary-button" onClick={() => onOpen('chat')}>
            {t('platform.tour.start')}
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>
          <a href="#tour-setup" className="tour-scroll">
            {t('platform.tour.explore')}
            <ArrowDown size={16} aria-hidden="true" />
          </a>
        </div>
        <div className="tour-orbit" aria-hidden="true">
          <div className="tour-orbit-ring" />
          <img
            className="orbit-card orbit-card-left"
            src={chapters[2].poster}
            alt=""
            width={864}
            height={608}
          />
          <img
            className="orbit-card orbit-card-right"
            src={chapters[1].poster}
            alt=""
            width={864}
            height={608}
          />
          <img
            className="orbit-card orbit-card-front"
            src={chapters[0].poster}
            alt=""
            width={864}
            height={608}
          />
          <span className="orbit-label">{t('platform.tour.orbit')}</span>
        </div>
        <div className="tour-controls">
          <p>
            <ShieldCheck size={14} aria-hidden="true" />
            {t('platform.tour.notice')}
          </p>
          <button
            className="secondary-button"
            disabled={reduced}
            onClick={() => setPaused(!paused)}
            aria-pressed={paused}
          >
            {motion ? (
              <Pause size={14} aria-hidden="true" />
            ) : (
              <Play size={14} aria-hidden="true" />
            )}
            {t(
              reduced
                ? 'platform.tour.reduced'
                : paused
                  ? 'platform.tour.resumeMotion'
                  : 'platform.tour.pauseMotion',
            )}
          </button>
        </div>
      </section>
      <StoryScenes t={t} motion={motion} onOpen={onOpen} />
      <section
        className="tour-gallery"
        aria-label={t('platform.tour.galleryTitle')}
      >
        <ScrollReveal disabled={!motion}>
          <div className="tour-section-heading">
            <span className="eyebrow">{t('platform.tour.galleryEyebrow')}</span>
            <h2>{t('platform.tour.galleryTitle')}</h2>
            <p>{t('platform.tour.galleryBody')}</p>
          </div>
        </ScrollReveal>
        <div className="film-grid">
          {chapters.map((chapter) => (
            <ScrollReveal key={chapter.id} disabled={!motion}>
              <ProjectFilm
                chapter={chapter}
                t={t}
                motion={motion}
                onOpen={() => onOpen(chapter.view)}
              />
            </ScrollReveal>
          ))}
        </div>
      </section>
      <ScrollReveal disabled={!motion}>
        <section className="tour-finish">
          <span className="eyebrow">{t('platform.tour.finishEyebrow')}</span>
          <h2>{t('platform.tour.finishTitle')}</h2>
          <button className="primary-button" onClick={() => onOpen('chat')}>
            {t('platform.tour.start')}
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>
          <p>{t('platform.tour.boundary')}</p>
        </section>
      </ScrollReveal>
    </div>
  )
}
