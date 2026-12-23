import type { Field } from '../../generated/lender-config'
import type { Translate } from '../../shared/content/provider'

export type Answer = string | boolean
interface Props {
  invalid?: boolean
  field: Field
  value: Answer
  onChange: (value: Answer) => void
  t: Translate
}

export function FormField({
  field,
  value,
  onChange,
  t,
  invalid = false,
}: Props) {
  const inputId = `field-${field.id}`
  const common = {
    id: inputId,
    name: field.id,
    required: field.required,
    'aria-describedby': `${inputId}-hint`,
    'aria-invalid': invalid || undefined,
  }
  let input
  switch (field.type) {
    case 'consent':
      input = (
        <div className="consent-input">
          <input
            {...common}
            type="checkbox"
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
          />
          <label htmlFor={inputId}>{t(field.labelKey)}</label>
          <a href={field.noticeUrl} target="_blank" rel="noreferrer">
            {t('lender.links.privacy')}
          </a>
        </div>
      )
      break
    case 'select':
      input = (
        <select
          {...common}
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{t('platform.scaffold.select')}</option>
          {field.options.map((option) => (
            <option value={option.value} key={option.value}>
              {t(option.labelKey)}
            </option>
          ))}
        </select>
      )
      break
    case 'textarea':
      input = (
        <textarea
          {...common}
          maxLength={field.maxLength}
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      )
      break
    default: {
      const numeric = field.type === 'number' || field.type === 'currency'
      const type = numeric
        ? 'number'
        : field.type === 'phone'
          ? 'tel'
          : field.type
      input = (
        <input
          {...common}
          type={type}
          value={String(value)}
          min={numeric ? field.minimum : undefined}
          max={numeric ? field.maximum : undefined}
          step={numeric ? 1 : undefined}
          maxLength={'maxLength' in field ? field.maxLength : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )
    }
  }
  const constraint =
    field.type === 'number' || field.type === 'currency'
      ? t('platform.validation.numericRange', {
          minimum: field.minimum,
          maximum: field.maximum,
        })
      : 'maxLength' in field
        ? t('platform.validation.maxLength', { maxLength: field.maxLength })
        : ''
  return (
    <div
      className={`form-field ${field.type === 'consent' || field.type === 'textarea' ? 'full-width' : ''}`}
    >
      {field.type !== 'consent' ? (
        <label htmlFor={inputId}>
          {t(field.labelKey)}
          {field.required ? <span aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      {input}
      <small id={`${inputId}-hint`}>
        {field.type === 'consent'
          ? t(field.noticeKey)
          : field.helpKey
            ? t(field.helpKey)
            : constraint}
      </small>
    </div>
  )
}
