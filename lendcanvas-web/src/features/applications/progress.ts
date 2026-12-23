import type { Field, FormSection } from '../../generated/lender-config'
import type { Answer } from './FormField'

export function visibleFields(
  section: FormSection,
  answers: Record<string, Answer>,
): Field[] {
  return section.fields.filter(
    (field) =>
      !field.visibleWhen ||
      answers[field.visibleWhen.fieldId] === field.visibleWhen.value,
  )
}

export function isComplete(field: Field, answer: Answer | undefined): boolean {
  if (field.type === 'consent') return answer === true
  if (typeof answer !== 'string' || !answer.trim()) return false
  if (field.type === 'number' || field.type === 'currency') {
    const number = Number(answer)
    return (
      Number.isInteger(number) &&
      number >= field.minimum &&
      number <= field.maximum
    )
  }
  if (field.type === 'select')
    return field.options.some((option) => option.value === answer)
  if ('maxLength' in field && answer.length > field.maxLength) return false
  if (field.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answer)
  if (field.type === 'phone')
    return /^(?:91)?[6-9][0-9]{9}$/.test(answer.replace(/\D/g, ''))
  return true
}

export function requiredProgress(
  sections: FormSection[],
  answers: Record<string, Answer>,
) {
  const required = sections
    .flatMap((section) => visibleFields(section, answers))
    .filter((field) => field.required)
  const completed = required.filter((field) =>
    isComplete(field, answers[field.id]),
  ).length
  return {
    completed,
    total: required.length,
    percentage: required.length
      ? Math.round((completed / required.length) * 100)
      : 0,
  }
}

export function firstIncompleteSection(
  sections: FormSection[],
  answers: Record<string, Answer>,
): number {
  return sections.findIndex((section) =>
    visibleFields(section, answers).some(
      (field) => field.required && !isComplete(field, answers[field.id]),
    ),
  )
}
