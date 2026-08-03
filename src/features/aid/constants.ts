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
  { value: 'NON_FOOD', labelKey: 'aid.types.NON_FOOD' },
  { value: 'CASH', labelKey: 'aid.types.CASH' },
  { value: 'OTHER', labelKey: 'aid.types.OTHER' },
]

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
