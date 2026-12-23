import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CircleCheck,
  ShieldCheck,
  UserRound,
  WalletCards,
} from 'lucide-react'
import type { Workspace } from '../../shared/api/workspace'
import { SectionHeading } from '../../shared/ui/SectionHeading'
import { FormField } from './FormField'
import type { Answer } from './FormField'
import { FundingProgress } from './FundingProgress'
import {
  isComplete,
  requiredProgress,
  visibleFields,
  firstIncompleteSection,
} from './progress'
import './application-wizard.css'

const stepIcons = {
  applicant: UserRound,
  business: Building2,
  loan: WalletCards,
  consent: ShieldCheck,
}

export function ApplicationPreview({
  workspace,
  embedded = false,
}: {
  workspace: Workspace
  embedded?: boolean
}) {
  const { config, t } = workspace
  const [answers, setAnswers] = useState<Record<string, Answer>>({
    requestedAmount: String(config.products[0].amount.minimum),
  })
  const [step, setStep] = useState(0)
  const [error, setError] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const legend = useRef<HTMLLegendElement>(null)
  const previousStep = useRef(step)
  useEffect(() => {
    if (previousStep.current === step) return
    previousStep.current = step
    legend.current?.focus({ preventScroll: true })
    legend.current?.scrollIntoView({ block: 'nearest' })
  }, [step])
  const sections = config.application.sections
  const isLastStep = step === sections.length - 1
  const firstIncomplete = firstIncompleteSection(sections, answers)
  const lastReachable =
    firstIncomplete === -1 ? sections.length - 1 : firstIncomplete
  const progress = requiredProgress(config.application.sections, answers)
  const section = config.application.sections[step]
  function changeAnswer(fieldId: string, value: Answer) {
    setSubmitted(false)
    setError(false)
    setAnswers((previous) => {
      const next = { ...previous, [fieldId]: value }
      for (const item of config.application.sections) {
        for (const field of item.fields) {
          if (
            field.visibleWhen &&
            next[field.visibleWhen.fieldId] !== field.visibleWhen.value
          )
            delete next[field.id]
        }
      }
      return next
    })
  }
  function goToStep(index: number) {
    setStep(index)
    setError(false)
    setSubmitted(false)
  }
  function advance() {
    if (!form.current?.reportValidity()) {
      setError(true)
      return
    }
    if (
      visibleFields(section, answers).some(
        (field) => field.required && !isComplete(field, answers[field.id]),
      )
    ) {
      setError(true)
      return
    }
    if (!isLastStep) {
      goToStep(step + 1)
      return
    }
    if (firstIncomplete !== -1) {
      setStep(firstIncomplete)
      setError(true)
      return
    }
    setSubmitted(true)
  }
  return (
    <>
      <SectionHeading
        level={embedded ? 'h2' : 'h1'}
        title={t('platform.ui.form')}
        body={t('platform.ui.formBody')}
      />
      <FundingProgress
        workspace={workspace}
        amount={Number(answers.requestedAmount) || 0}
        onAmount={(value) => changeAnswer('requestedAmount', String(value))}
        {...progress}
      />
      <form
        className="application-preview"
        ref={form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          advance()
        }}
      >
        <div className="form-heading">
          <div>
            <span className="eyebrow">{t('platform.form.previewLabel')}</span>
            <h3>{t(config.application.titleKey)}</h3>
            <p className="form-step-count">
              {t('platform.form.stepCount', {
                current: step + 1,
                total: sections.length,
              })}
            </p>
          </div>
          <ShieldCheck size={26} aria-hidden="true" />
        </div>
        <nav
          className="form-stepper"
          aria-label={t('platform.accessibility.applicationProgress')}
        >
          {config.application.sections.map((item, index) => {
            const Icon = stepIcons[item.id]
            const done = visibleFields(item, answers)
              .filter((field) => field.required)
              .every((field) => isComplete(field, answers[field.id]))
            return (
              <button
                type="button"
                key={item.id}
                aria-current={step === index ? 'step' : undefined}
                disabled={index > lastReachable}
                onClick={() => goToStep(index)}
              >
                <span className="step-icon" data-complete={done}>
                  {done ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    <Icon size={16} aria-hidden="true" />
                  )}
                </span>
                <span>{t(item.titleKey)}</span>
              </button>
            )
          })}
        </nav>
        <fieldset key={section.id}>
          <legend ref={legend} tabIndex={-1}>
            {t(section.titleKey)}
          </legend>
          <div className="field-grid">
            {visibleFields(section, answers).map((field) => (
              <FormField
                key={field.id}
                field={field}
                invalid={
                  error &&
                  field.required &&
                  !isComplete(field, answers[field.id])
                }
                value={answers[field.id] ?? ''}
                onChange={(value) => changeAnswer(field.id, value)}
                t={t}
              />
            ))}
          </div>
        </fieldset>
        {error ? (
          <p className="form-alert" role="alert">
            {t('platform.form.incomplete')}
          </p>
        ) : null}
        {submitted ? (
          <p className="form-success" role="status">
            <CircleCheck size={18} aria-hidden="true" />
            {t('platform.form.submittedPreview')}
          </p>
        ) : null}
        <div className="form-footer">
          <button
            type="button"
            className="secondary-button"
            disabled={step === 0}
            onClick={() => goToStep(step - 1)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {t('platform.form.previous')}
          </button>
          {isLastStep ? (
            <button
              key="submit"
              className="primary-button"
              type="submit"
              disabled={submitted}
            >
              {t(config.application.submitLabelKey)}
              <Check size={16} aria-hidden="true" />
            </button>
          ) : (
            <button
              key="continue"
              className="primary-button"
              type="button"
              onClick={advance}
            >
              {t('platform.form.continue')}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="preview-footnote">
          {t('platform.form.submitPreviewNote')}
        </p>
      </form>
    </>
  )
}
