import { useState } from 'react'
import {
  applyDemoProposal,
  sendDemoMessage,
  resetDemoConfiguration,
} from '../../../shared/api/demo-chat'
import type { Proposal } from '../../../shared/api/demo-chat'
import type { Workspace } from '../../../shared/api/workspace'
import { DemoApiError } from '../../../shared/api/transport'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
}

export function useConfigurationChat(initialWorkspace: Workspace) {
  const { t } = initialWorkspace
  const [configuration, setConfiguration] = useState(initialWorkspace.config)
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'assistant', text: t('platform.chat.demo.welcome') },
  ])
  const [proposal, setProposal] = useState<Proposal | null>(null)
  const [busy, setBusy] = useState<'sending' | 'applying' | 'resetting' | null>(
    null,
  )
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>([])

  const [paletteOptions, setPaletteOptions] = useState(false)
  const [generation, setGeneration] = useState(0)
  const [resetNotice, setResetNotice] = useState(false)

  async function reset() {
    if (busy) return false
    setBusy('resetting')
    setErrorKey(null)
    try {
      const defaults =
        initialWorkspace.source === 'connected'
          ? (await resetDemoConfiguration()).configuration
          : initialWorkspace.config
      setConfiguration(defaults)
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          text: t('platform.chat.demo.welcome'),
        },
      ])
      setProposal(null)
      setSuggestions([])
      setPaletteOptions(false)
      setResetNotice(true)
      setGeneration((previous) => previous + 1)
      return true
    } catch {
      setErrorKey('platform.chat.reset.error')
      return false
    } finally {
      setBusy(null)
    }
  }

  function errorMessage(error: unknown): string {
    if (error instanceof DemoApiError && error.messageKey) {
      try {
        t(error.messageKey)
        return error.messageKey
      } catch {
        /* Unknown server keys use the catalog's fallback. */
      }
    }
    return 'platform.chat.demo.connectionError'
  }

  function append(role: ChatMessage['role'], text: string) {
    setMessages((previous) => [
      ...previous,
      { id: crypto.randomUUID(), role, text },
    ])
  }

  async function send(message: string) {
    if (!message.trim() || busy || proposal) return
    setResetNotice(false)
    append('user', message.trim())
    setBusy('sending')
    setSuggestions([])
    setPaletteOptions(false)
    setErrorKey(null)
    try {
      const history = messages
        .slice(-8)
        .map(({ role, text }) => ({ role, text }))
      const reply = await sendDemoMessage(
        message.trim(),
        configuration,
        history,
      )
      const fallback = t(reply.replyKey)
      const text = reply.replyText ?? fallback
      if (reply.proposal) t(reply.proposal.labelKey)
      append('assistant', text)
      setProposal(reply.proposal)
      setSuggestions(reply.suggestions)
      setPaletteOptions(reply.paletteOptions)
    } catch (error) {
      setErrorKey(errorMessage(error))
    } finally {
      setBusy(null)
    }
  }

  async function confirm() {
    if (!proposal || busy) return
    setBusy('applying')
    setErrorKey(null)
    try {
      const reply = await applyDemoProposal(proposal, configuration)
      const text = t(reply.replyKey)
      setConfiguration(reply.configuration)
      setProposal(null)
      setPaletteOptions(false)
      append('assistant', text)
    } catch (error) {
      const key = errorMessage(error)
      setErrorKey(key)
      if (key === 'platform.siteName.taken') {
        setProposal(null)
        setSuggestions([])
        setPaletteOptions(false)
      }
    } finally {
      setBusy(null)
    }
  }

  function discard() {
    if (busy) return
    setProposal(null)
    setErrorKey(null)
    setSuggestions([])
    setPaletteOptions(false)
    append('assistant', t('platform.chat.demo.rejected'))
  }

  return {
    reset,
    generation,
    resetNotice,
    workspace: { ...initialWorkspace, config: configuration },
    messages,
    proposal,
    busy,
    errorKey,
    suggestions,
    paletteOptions,
    send,
    confirm,
    discard,
  }
}

export type ConfigurationChat = ReturnType<typeof useConfigurationChat>
