import { useState } from 'react'
import { WebsitePreview } from '../public-site/WebsitePreview'
import { ApplicationPreview } from '../applications/ApplicationWizard'
import { DashboardPreview } from '../dashboard/InteractiveDashboard'
import { ChatPanel } from './chat/ChatPanel'
import type { ConfigurationChat } from './chat/useConfigurationChat'
import './chat/chat.css'
import {
  AppWindow,
  Clapperboard,
  ClipboardList,
  LayoutDashboard,
  Radio,
} from 'lucide-react'

const previews = ['website', 'application', 'dashboard'] as const
const previewIcons = {
  website: AppWindow,
  application: ClipboardList,
  dashboard: LayoutDashboard,
}
type Preview = (typeof previews)[number]

export function ChatWorkspace({
  chat,
  onTour,
}: {
  chat: ConfigurationChat
  onTour: () => void
}) {
  const [preview, setPreview] = useState<Preview>('website')
  const { workspace } = chat
  const { t } = workspace
  return (
    <>
      <div className="builder-heading">
        <div>
          <p className="eyebrow">{t('platform.scaffold.eyebrow')}</p>
          <h1>{t('platform.chat.workspace.title')}</h1>
          <p>{t('platform.chat.workspace.subtitle')}</p>
        </div>
        <div className="builder-heading-actions">
          <button className="tour-shortcut" onClick={onTour}>
            <Clapperboard size={14} aria-hidden="true" />
            {t('platform.tour.watch')}
          </button>
          <span className="builder-session-label">
            {t('platform.chat.demo.session')}
          </span>
        </div>
      </div>
      <div className="builder-workspace">
        <ChatPanel chat={chat} />
        <section
          className="builder-preview"
          aria-label={t('platform.chat.preview.title')}
        >
          <header className="builder-preview-header">
            <div>
              <Radio size={15} aria-hidden="true" />
              <strong>{t('platform.chat.preview.title')}</strong>
            </div>
            <nav aria-label={t('platform.chat.preview.title')}>
              {previews.map((id) => {
                const Icon = previewIcons[id]
                return (
                  <button
                    key={id}
                    onClick={() => setPreview(id)}
                    aria-current={preview === id ? 'page' : undefined}
                  >
                    <Icon size={14} aria-hidden="true" />
                    {t(`platform.chat.preview.${id}`)}
                  </button>
                )
              })}
            </nav>
          </header>
          <div className="builder-preview-body">
            <div key={preview} className="preview-scene">
              {preview === 'website' ? (
                <WebsitePreview
                  workspace={workspace}
                  onApply={() => setPreview('application')}
                />
              ) : null}
              {preview === 'application' ? (
                <ApplicationPreview workspace={workspace} embedded />
              ) : null}
              {preview === 'dashboard' ? (
                <DashboardPreview workspace={workspace} embedded />
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
