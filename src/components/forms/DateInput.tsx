import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'

import { fieldClassName } from '@/components/forms/field-styles'
import { cn } from '@/lib/utils'
import { gregorianLocale } from '@/lib/utils/dates'

type DateInputProps = Omit<ComponentProps<'input'>, 'type'>

/**
 * Native date field locked to the Gregorian calendar.
 * Month names follow the app language (Arabic / English), not OS Hijri settings.
 */
export function DateInput({ className, ...props }: DateInputProps) {
  const { i18n } = useTranslation()

  return (
    <input
      type="date"
      className={cn(fieldClassName, className)}
      {...props}
      lang={gregorianLocale(i18n.language)}
    />
  )
}
