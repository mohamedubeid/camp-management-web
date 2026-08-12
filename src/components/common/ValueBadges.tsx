import type { ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { FamilyRole, Gender, MaritalStatus } from '@/types/entities'

import {
  GENDER_BADGE_CLASS,
  HEAD_YES_CLASS,
  MARITAL_BADGE_CLASS,
  ROLE_BADGE_CLASS,
  sectionBadgeClass,
} from './value-badge-classes'

interface ValueBadgeProps {
  children: ReactNode
  className?: string
}

function ValueBadge({ children, className }: ValueBadgeProps) {
  return (
    <Badge variant="muted" className={cn('max-w-full truncate', className)}>
      {children}
    </Badge>
  )
}

export function GenderBadge({
  gender,
  children,
}: {
  gender: Gender | null | undefined
  children: ReactNode
}) {
  return (
    <ValueBadge className={gender ? GENDER_BADGE_CLASS[gender] : undefined}>
      {children}
    </ValueBadge>
  )
}

export function RoleBadge({
  role,
  children,
}: {
  role: FamilyRole | null | undefined
  children: ReactNode
}) {
  return (
    <ValueBadge className={role ? ROLE_BADGE_CLASS[role] : undefined}>
      {children}
    </ValueBadge>
  )
}

export function MaritalBadge({
  status,
  children,
}: {
  status: MaritalStatus | null | undefined
  children: ReactNode
}) {
  return (
    <ValueBadge className={status ? MARITAL_BADGE_CLASS[status] : undefined}>
      {children}
    </ValueBadge>
  )
}

export function SectionBadge({
  sectionId,
  children,
}: {
  /** Stable id so the same section always gets the same color. */
  sectionId?: string | null
  children: ReactNode
}) {
  return (
    <ValueBadge className={sectionBadgeClass(sectionId)}>{children}</ValueBadge>
  )
}

export function HeadBadge({ children }: { children: ReactNode }) {
  return <ValueBadge className={HEAD_YES_CLASS}>{children}</ValueBadge>
}

export function CountBadge({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'male' | 'female'
  children: ReactNode
}) {
  const className =
    tone === 'male'
      ? GENDER_BADGE_CLASS.MALE
      : tone === 'female'
        ? GENDER_BADGE_CLASS.FEMALE
        : 'border-transparent bg-muted text-foreground'
  return <ValueBadge className={className}>{children}</ValueBadge>
}
