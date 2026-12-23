import { useState } from 'react'
import { ArrowUp, CornerDownLeft } from 'lucide-react'
import type { Translate } from '../../../shared/content/provider'

interface Props {
  t: Translate
  disabled: boolean
  onSend: (message: string) => void
}

export function ChatComposer({ t, disabled, onSend }: Props) {
  const [value, setValue] = useState('')
  function submit() {
    if (disabled || !value.trim()) return
    onSend(value.trim())
    setValue('')
  }
  return (
    <form
      className="chat-composer"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <label className="sr-only" htmlFor="configuration-message">
        {t('platform.accessibility.chatInput')}
      </label>
      <textarea
        id="configuration-message"
        maxLength={2000}
        rows={3}
        disabled={disabled}
        value={value}
        placeholder={t('platform.chat.input.placeholder')}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault()
            submit()
          }
        }}
      />
      <div className="composer-footer">
        <small>
          <CornerDownLeft size={12} aria-hidden="true" />
          {t('platform.chat.input.hint')}
        </small>
        <button
          type="submit"
          className="send-button"
          disabled={disabled || !value.trim()}
          aria-label={t('platform.chat.send')}
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      </div>
    </form>
  )
}
