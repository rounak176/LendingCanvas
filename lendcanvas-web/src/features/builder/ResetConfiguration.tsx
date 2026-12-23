import { useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { Translate } from '../../shared/content/provider'
import './reset-configuration.css'

interface Props {
  t: Translate
  busy: boolean
  offline: boolean
  onReset: () => Promise<boolean>
}

export function ResetConfiguration({ t, busy, offline, onReset }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [resetting, setResetting] = useState(false)
  const [failed, setFailed] = useState(false)

  async function confirm() {
    if (busy || resetting) return
    setResetting(true)
    setFailed(false)
    try {
      if (await onReset()) dialog.current?.close()
      else setFailed(true)
    } finally {
      setResetting(false)
    }
  }

  return (
    <>
      <button
        className="reset-preview-button"
        disabled={busy}
        aria-label={t('platform.chat.reset.action')}
        title={t('platform.chat.reset.action')}
        onClick={() => {
          setFailed(false)
          dialog.current?.showModal()
        }}
      >
        <RotateCcw size={15} aria-hidden="true" />
        <span>{t('platform.chat.reset.action')}</span>
      </button>
      <dialog
        className="reset-dialog"
        ref={dialog}
        aria-labelledby="reset-preview-title"
        aria-describedby="reset-preview-body"
        aria-busy={resetting}
        onCancel={(event) => {
          if (resetting) event.preventDefault()
        }}
      >
        <span className="reset-dialog-mark">
          <RotateCcw size={23} aria-hidden="true" />
        </span>
        <h2 id="reset-preview-title">{t('platform.chat.reset.title')}</h2>
        <p id="reset-preview-body">
          {t(
            offline
              ? 'platform.chat.reset.offlineBody'
              : 'platform.chat.reset.body',
          )}
        </p>
        {failed ? <p role="alert">{t('platform.chat.reset.error')}</p> : null}
        <div className="reset-dialog-actions">
          <button
            className="text-button"
            disabled={resetting}
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            {t('platform.common.cancel')}
          </button>
          <button
            className="primary-button"
            disabled={resetting || busy}
            onClick={() => void confirm()}
          >
            {t(
              resetting
                ? 'platform.chat.reset.busy'
                : 'platform.chat.reset.confirm',
            )}
          </button>
        </div>
      </dialog>
    </>
  )
}
