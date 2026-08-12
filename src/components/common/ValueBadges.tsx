import type { ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { FamilyRole, Gender, MaritalStatus } from '@/types/entities'

/**
 * Soft categorical colors for dense tables.
 * Same meaning always uses the same hue so users can scan by color.
 */
export const GENDER_BADGE_CLASS: Record<Gender, string> = {
  MALE: 'border-transparent bg-sky-500/12 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  FEMALE:
    'border-transparent bg-rose-500/12 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
}

export const ROLE_BADGE_CLASS: Record<FamilyRole, string> = {
  HUSBAND:
    'border-transparent bg-indigo-500/12 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
  WIFE: 'border-transparent bg-fuchsia-500/12 text-fuchsia-800 dark:bg-fuchsia-500/15 dark:text-fuchsia-300',
  CHILD:
    'border-transparent bg-teal-500/12 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300',
  SINGLE_WOMAN:
    'border-transparent bg-violet-500/12 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
  SINGLE_FAMILY_PROVIDER:
    'border-transparent bg-cyan-500/12 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300',
}

export const MARITAL_BADGE_CLASS: Record<MaritalStatus, string> = {
  SINGLE:
    'border-transparent bg-slate-500/12 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300',
  MARRIED:
    'border-transparent bg-emerald-500/12 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  WIDOWED:
    'border-transparent bg-amber-500/12 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300',
  DIVORCED:
    'border-transparent bg-orange-500/12 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
  POLYGAMOUS:
    'border-transparent bg-purple-500/12 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
}

const HEAD_YES_CLASS =
  'border-transparent bg-emerald-500/12 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'

/** Distinct soft hues for dynamic section names (stable per id). */
const SECTION_PALETTE = [
  'border-transparent bg-indigo-500/12 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
  'border-transparent bg-cyan-500/12 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300',
  'border-transparent bg-amber-500/12 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300',
  'border-transparent bg-emerald-500/12 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  'border-transparent bg-violet-500/12 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
  'border-transparent bg-rose-500/12 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
  'border-transparent bg-sky-500/12 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  'border-transparent bg-orange-500/12 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
  'border-transparent bg-teal-500/12 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300',
  'border-transparent bg-fuchsia-500/12 text-fuchsia-800 dark:bg-fuchsia-500/15 dark:text-fuchsia-300',
  'border-transparent bg-lime-600/12 text-lime-800 dark:bg-lime-500/15 dark:text-lime-300',
  'border-transparent bg-blue-500/12 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300',
] as const

const SECTION_FALLBACK_CLASS =
  'border-transparent bg-muted text-muted-foreground'

function hashSeed(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

export function sectionBadgeClass(sectionId?: string | null): string {
  if (!sectionId) return SECTION_FALLBACK_CLASS
  return SECTION_PALETTE[hashSeed(sectionId) % SECTION_PALETTE.length]
}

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
