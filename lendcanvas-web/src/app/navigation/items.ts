import {
  AppWindow,
  Bot,
  ClipboardList,
  Clapperboard,
  LayoutDashboard,
} from 'lucide-react'

export const navigation = [
  { id: 'chat', icon: Bot, labelKey: 'platform.scaffold.nav.chat' },
  { id: 'tour', icon: Clapperboard, labelKey: 'platform.tour.nav' },
  { id: 'website', icon: AppWindow, labelKey: 'platform.scaffold.nav.website' },
  {
    id: 'application',
    icon: ClipboardList,
    labelKey: 'platform.scaffold.nav.application',
  },
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    labelKey: 'platform.scaffold.nav.dashboard',
  },
] as const

export type WorkspaceView = (typeof navigation)[number]['id']
