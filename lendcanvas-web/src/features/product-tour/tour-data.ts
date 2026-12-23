import { Bot, LayoutDashboard, PanelsTopLeft } from 'lucide-react'
import config from './tour.config.json'

export const sceneIcons = {
  conversation: Bot,
  website: PanelsTopLeft,
  dashboard: LayoutDashboard,
}
export type TourChapter = Omit<(typeof config.chapters)[number], 'view'> & {
  view: 'chat' | 'application' | 'dashboard'
}
export const chapters = config.chapters as TourChapter[]
