import { useState } from 'react'
import { Clapperboard, Info, ShieldCheck } from 'lucide-react'
import type { Workspace } from '../shared/api/workspace'
import { WebsitePreview } from '../features/public-site/WebsitePreview'
import { ApplicationPreview } from '../features/applications/ApplicationWizard'
import { DashboardPreview } from '../features/dashboard/InteractiveDashboard'
import { ResetConfiguration } from '../features/builder/ResetConfiguration'
import { ChatWorkspace } from '../features/builder/ChatWorkspace'
import { useConfigurationChat } from '../features/builder/chat/useConfigurationChat'

import { navigation } from './navigation/items'
import type { WorkspaceView } from './navigation/items'
import { WorkspaceSidebar } from './navigation/WorkspaceSidebar'
import { useSidebar } from './navigation/useSidebar'
import { ThemeToggle } from '../shared/theme/ThemeToggle'
import { useTheme } from '../shared/theme/theme'
import { ProductTour } from '../features/product-tour/ProductTour'

export default function App({
  workspace: initialWorkspace,
}: {
  workspace: Workspace
}) {
  const [view, setView] = useState<WorkspaceView>('chat')
  function navigate(next: WorkspaceView) {
    setView(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const sidebar = useSidebar()
  const appearance = useTheme()
  const chat = useConfigurationChat(initialWorkspace)
  const workspace = chat.workspace
  const { config, t, source } = workspace
  const fieldCount = config.application.sections.reduce(
    (total, section) => total + section.fields.length,
    0,
  )
  return (
    <div className="workspace-shell" data-sidebar-collapsed={sidebar.collapsed}>
      <WorkspaceSidebar
        workspace={workspace}
        view={view}
        collapsed={sidebar.collapsed}
        onToggle={sidebar.toggle}
        onNavigate={navigate}
      />
      <main className="workspace-main">
        <header className="workspace-topbar">
          <span>
            {t(navigation.find((item) => item.id === view)!.labelKey)}
          </span>
          <div className="topbar-actions">
            <ResetConfiguration
              t={t}
              busy={chat.busy !== null}
              offline={source === 'offline'}
              onReset={async () => {
                const success = await chat.reset()
                if (success) navigate('chat')
                return success
              }}
            />
            {view !== 'tour' ? (
              <button
                className="tour-shortcut"
                onClick={() => navigate('tour')}
                aria-label={t('platform.tour.nav')}
                title={t('platform.tour.nav')}
              >
                <Clapperboard size={15} aria-hidden="true" />
                <span>{t('platform.tour.nav')}</span>
              </button>
            ) : null}
            <span className="badge">
              {t(`platform.scaffold.backend.${source}`)}
            </span>
            <ThemeToggle
              theme={appearance.theme}
              onToggle={appearance.toggle}
              t={t}
            />
          </div>
        </header>
        <div
          key={chat.generation}
          className={
            view === 'chat'
              ? 'workspace-content builder-content'
              : 'workspace-content'
          }
        >
          {view === 'chat' ? (
            <ChatWorkspace chat={chat} onTour={() => navigate('tour')} />
          ) : null}
          {view === 'tour' ? (
            <ProductTour workspace={workspace} onOpen={navigate} />
          ) : null}
          <div hidden={view !== 'website'}>
            <header className="intro">
              <div>
                <p className="eyebrow">{t('platform.scaffold.eyebrow')}</p>
                <h1>{t('platform.scaffold.title')}</h1>
                <p>{t('platform.scaffold.subtitle')}</p>
              </div>
              <div className="verification-badge">
                <ShieldCheck size={16} aria-hidden="true" />
                {t('platform.scaffold.verification')}
              </div>
            </header>
            <div className="summary-strip">
              {[
                ['platform.scaffold.sections', config.website.sections.length],
                ['platform.scaffold.questions', fieldCount],
                ['platform.scaffold.rules', config.eligibility.rules.length],
                ['platform.scaffold.version', config.schemaVersion],
              ].map(([key, value]) => (
                <div key={key}>
                  <strong>{value}</strong>
                  <span>{t(String(key))}</span>
                </div>
              ))}
            </div>
            <div className="fixture-notice" role="note">
              <Info size={15} aria-hidden="true" />
              {t('platform.scaffold.notice')}
            </div>
          </div>
          {view === 'website' ? (
            <WebsitePreview
              workspace={workspace}
              onApply={() => navigate('application')}
            />
          ) : null}
          {view === 'application' ? (
            <ApplicationPreview workspace={workspace} />
          ) : null}
          {view === 'dashboard' ? (
            <DashboardPreview workspace={workspace} />
          ) : null}
        </div>
      </main>
    </div>
  )
}
