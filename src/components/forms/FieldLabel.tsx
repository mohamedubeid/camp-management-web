import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface FieldLabelProps {
  children: ReactNode
  required?: boolean
  htmlFor?: string
}

/** Label text with optional required asterisk. */
export function FieldLabel({ children, required = false }: FieldLabelProps) {
  return (
    <span className="text-sm font-medium text-foreground">
      {children}
      {required ? (
        <span className="text-destructive" aria-hidden="true">
          {' '}
          *
        </span>
      ) : null}
    </span>
  )
}

export function RequiredFieldsNote() {
  const { t } = useTranslation()
  return (
    <p className="text-xs text-muted-foreground">
      <span className="text-destructive">*</span> {t('validation.requiredLegend')}
    </p>
  )
}
