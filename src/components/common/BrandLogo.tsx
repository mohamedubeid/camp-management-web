import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

const LOGO_SRC = '/camp-logo.png'

type BrandLogoProps = {
  /** Visual size of the mark. */
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Hide decorative frame; useful when the PNG already has a circular seal. */
  bare?: boolean
}

const sizeClass = {
  sm: 'size-8',
  md: 'size-10',
  lg: 'size-16',
} as const

/**
 * Camp seal / brand mark from `/public/camp-logo.png`.
 */
export function BrandLogo({
  size = 'sm',
  className,
  bare = false,
}: BrandLogoProps) {
  const { t } = useTranslation()

  return (
    <img
      src={LOGO_SRC}
      alt={t('common.appName')}
      width={size === 'lg' ? 64 : size === 'md' ? 40 : 32}
      height={size === 'lg' ? 64 : size === 'md' ? 40 : 32}
      className={cn(
        sizeClass[size],
        'shrink-0 object-contain',
        !bare && 'rounded-full bg-background',
        className,
      )}
      decoding="async"
    />
  )
}
