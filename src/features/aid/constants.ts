import type {
  AidDistributionStatus,
  AidDistributionType,
  AidEntryStatus,
} from '@/types/entities'

export const AID_DISTRIBUTION_TYPES: {
  value: AidDistributionType
  labelKey: string
}[] = [
  { value: 'FOOD', labelKey: 'aid.types.FOOD' },
  { value: 'HEALTH', labelKey: 'aid.types.HEALTH' },
  { value: 'BREAD', labelKey: 'aid.types.BREAD' },
  { value: 'MEALS', labelKey: 'aid.types.MEALS' },
  { value: 'CASH', labelKey: 'aid.types.CASH' },
  { value: 'OTHER', labelKey: 'aid.types.OTHER' },
]

/** Includes legacy values so older rows still resolve a label. */
export const AID_DISTRIBUTION_TYPE_LABELS: Record<
  AidDistributionType,
  string
> = {
  FOOD: 'aid.types.FOOD',
  HEALTH: 'aid.types.HEALTH',
  BREAD: 'aid.types.BREAD',
  MEALS: 'aid.types.MEALS',
  CASH: 'aid.types.CASH',
  OTHER: 'aid.types.OTHER',
  NON_FOOD: 'aid.types.NON_FOOD',
}

export function aidTypeLabelKey(type: AidDistributionType): string {
  return AID_DISTRIBUTION_TYPE_LABELS[type] ?? type
}

export const AID_DISTRIBUTION_STATUSES: {
  value: AidDistributionStatus
  labelKey: string
}[] = [
  { value: 'DRAFT', labelKey: 'aid.statuses.DRAFT' },
  { value: 'OPEN', labelKey: 'aid.statuses.OPEN' },
  { value: 'COMPLETED', labelKey: 'aid.statuses.COMPLETED' },
]

export const AID_ENTRY_STATUSES: {
  value: AidEntryStatus
  labelKey: string
}[] = [
  { value: 'PENDING', labelKey: 'aid.entryStatuses.PENDING' },
  { value: 'RECEIVED', labelKey: 'aid.entryStatuses.RECEIVED' },
  { value: 'NOT_RECEIVED', labelKey: 'aid.entryStatuses.NOT_RECEIVED' },
  { value: 'CANCELLED', labelKey: 'aid.entryStatuses.CANCELLED' },
]
