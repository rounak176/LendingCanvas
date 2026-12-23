import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App.tsx'
import { initializeTheme } from './shared/theme/theme'
import { loadWorkspace } from './shared/api/workspace'
import platform from './generated/contracts/platform.en-IN.json'

initializeTheme()

const root = createRoot(document.getElementById('root')!)

try {
  const workspace = await loadWorkspace()
  document.title = workspace.t('platform.scaffold.brand')
  root.render(
    <StrictMode>
      <App workspace={workspace} />
    </StrictMode>,
  )
} catch (error) {
  console.error(error)
  root.render(
    <main className="bootstrap-error" role="alert">
      {platform.messages['platform.errors.invalidConfiguration']}
    </main>,
  )
}
