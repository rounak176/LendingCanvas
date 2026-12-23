import { Blocks, PanelLeftClose, PanelLeftOpen, Radio } from 'lucide-react'
import type { Workspace } from '../../shared/api/workspace'
import { navigation } from './items'
import type { WorkspaceView } from './items'

interface Props {
  workspace: Workspace
  view: WorkspaceView
  collapsed: boolean
  onToggle: () => void
  onNavigate: (view: WorkspaceView) => void
}

export function WorkspaceSidebar({
  workspace: { config, t, source },
  view,
  collapsed,
  onToggle,
  onNavigate,
}: Props) {
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const toggleLabel = t(
    collapsed ? 'platform.navigation.expand' : 'platform.navigation.collapse',
  )
  return (
    <aside className="sidebar" id="workspace-sidebar">
      <div className="sidebar-heading">
        <a
          className="wordmark"
          href="#"
          aria-label={t('platform.scaffold.brand')}
          title={t('platform.scaffold.brand')}
          onClick={(event) => {
            event.preventDefault()
            onNavigate('chat')
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            <Blocks size={21} />
          </span>
          <span className="wordmark-label">{t('platform.scaffold.brand')}</span>
        </a>
        <button
          className="sidebar-toggle icon-button"
          onClick={onToggle}
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={!collapsed}
          aria-controls="workspace-navigation"
        >
          <ToggleIcon size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="workspace-name" title={config.branding.displayName}>
        <span className="tenant-avatar" aria-hidden="true">
          {config.branding.displayName.slice(0, 1)}
        </span>
        <div className="tenant-details">
          <strong>{config.branding.displayName}</strong>
          <small>{t('platform.scaffold.workspace')}</small>
        </div>
      </div>
      <nav
        className="workspace-nav"
        id="workspace-navigation"
        aria-label={t('platform.scaffold.navigation')}
      >
        <p className="nav-caption">{t('platform.ui.workspace')}</p>
        {navigation.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              aria-label={t(item.labelKey)}
              title={t(item.labelKey)}
              aria-current={view === item.id ? 'page' : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              <span className="nav-label">{t(item.labelKey)}</span>
            </button>
          )
        })}
      </nav>
      <div
        className="sidebar-bottom"
        title={t(`platform.scaffold.backend.${source}`)}
      >
        <Radio size={14} aria-hidden="true" />
        <span>{t(`platform.scaffold.backend.${source}`)}</span>
      </div>
    </aside>
  )
}
