import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArchiveRestore, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  DetailEmpty,
  DetailGrid,
  DetailItem,
  DetailSection,
} from '@/components/common/DetailFields'
import {
  CountBadge,
  GenderBadge,
  MaritalBadge,
  RoleBadge,
  SectionBadge,
} from '@/components/common/ValueBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  FAMILY_ROLE_OPTIONS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import { formatAgeFromBirthDate } from '@/features/families/schemas/household.schema'
import {
  personFourPartName,
  type FamilyReportContext,
} from '@/features/reports/lib/family-column-catalog'
import { useFamilyReceivedAids } from '@/hooks/useAidDistributions'
import { useAllPersonHealthLinks } from '@/hooks/useAllPersonHealthLinks'
import {
  useDisabilityTypes,
  useDiseases,
  useNeeds,
  useSpecialConditions,
} from '@/hooks/useLookups'
import { formatDateOnly, formatDateTime } from '@/lib/utils'
import type { FamilyReceivedAid } from '@/services/aid-distribution.service'
import { personService } from '@/services/person.service'
import type { Gender, MaritalStatus, Person } from '@/types/entities'
import { useLiveQuery } from 'dexie-react-hooks'

type FamilyDetailsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  context: FamilyReportContext | null
  /** Active families can edit; archived are read-only with restore/purge. */
  variant?: 'active' | 'archived'
  onRestore?: () => void
  onPermanentDelete?: () => void
  isBusy?: boolean
}

function FlagBadge({
  value,
  yes,
  no,
}: {
  value: boolean
  yes: string
  no: string
}) {
  return value ? (
    <Badge variant="success">{yes}</Badge>
  ) : (
    <Badge variant="muted">{no}</Badge>
  )
}

function ChipList({ text, empty }: { text: string; empty: string }) {
  const parts = text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length === 0) {
    return <DetailEmpty label={empty} />
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {parts.map((part) => (
        <Badge key={part} variant="secondary">
          {part}
        </Badge>
      ))}
    </div>
  )
}

function genderLabel(t: (key: string) => string, gender: Gender | undefined) {
  if (!gender) return null
  const key = GENDER_OPTIONS.find((option) => option.value === gender)?.labelKey
  return key ? t(key) : gender
}

function maritalLabel(
  t: (key: string) => string,
  status: MaritalStatus | null | undefined,
) {
  if (!status) return null
  const key = MARITAL_STATUS_OPTIONS.find((option) => option.value === status)
    ?.labelKey
  return key ? t(key) : status
}

function roleLabel(t: (key: string) => string, person: Person) {
  const key = FAMILY_ROLE_OPTIONS.find(
    (option) => option.value === person.familyRole,
  )?.labelKey
  return key ? t(key) : person.familyRole
}

function joinLookupNames(
  ids: string[] | undefined,
  nameById: Map<string, string>,
) {
  if (!ids?.length) return ''
  return ids
    .map((id) => nameById.get(id))
    .filter(Boolean)
    .join(', ')
}

const AGE_BANDS = [
  { key: '0_2' as const, labelKey: 'reports.columns.ageBand0_2' },
  { key: '3_5' as const, labelKey: 'reports.columns.ageBand3_5' },
  { key: '6_18' as const, labelKey: 'reports.columns.ageBand6_18' },
  { key: '19_60' as const, labelKey: 'reports.columns.ageBand19_60' },
  { key: '60_plus' as const, labelKey: 'reports.columns.ageBand60Plus' },
]

function MemberCard({
  member,
  isHead,
  diseaseNames,
  disabilityNames,
  needNames,
  conditionNames,
}: {
  member: Person
  isHead: boolean
  diseaseNames: string
  disabilityNames: string
  needNames: string
  conditionNames: string
}) {
  const { t, i18n } = useTranslation()
  const dash = t('common.emDash')
  const yes = t('common.yes')
  const no = t('common.no')
  const ageLabel = formatAgeFromBirthDate(member.birthDate ?? undefined, t)
  const birthDateLabel = formatDateOnly(member.birthDate, i18n.language)
  const gLabel = genderLabel(t, member.gender)
  const mLabel = maritalLabel(t, member.maritalStatus)

  return (
    <li className="space-y-3 px-3 py-3 sm:px-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="font-semibold text-foreground">
            {personFourPartName(member)}
            {isHead ? (
              <Badge variant="success" className="ms-2 align-middle">
                {t('people.headBadge')}
              </Badge>
            ) : null}
            {member.isDeceased ? (
              <Badge variant="destructive" className="ms-2 align-middle">
                {t('people.deceased')}
              </Badge>
            ) : null}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <RoleBadge role={member.familyRole}>
              {roleLabel(t, member)}
            </RoleBadge>
            {gLabel ? (
              <GenderBadge gender={member.gender}>{gLabel}</GenderBadge>
            ) : null}
            {mLabel && member.maritalStatus ? (
              <MaritalBadge status={member.maritalStatus}>{mLabel}</MaritalBadge>
            ) : null}
          </div>
        </div>
      </div>

      <DetailGrid>
        <DetailItem label={t('people.columns.nationalId')}>
          {member.nationalId?.trim() || <DetailEmpty label={dash} />}
        </DetailItem>
        <DetailItem label={t('people.columns.birthDate')}>
          {birthDateLabel || <DetailEmpty label={dash} />}
        </DetailItem>
        <DetailItem label={t('people.columns.age')}>
          {ageLabel || <DetailEmpty label={dash} />}
        </DetailItem>
        <DetailItem label={t('people.columns.occupation')}>
          {member.occupation?.trim() || <DetailEmpty label={dash} />}
        </DetailItem>
        <DetailItem label={t('people.columns.student')}>
          <FlagBadge value={member.student} yes={yes} no={no} />
        </DetailItem>
        <DetailItem label={t('people.columns.pregnant')}>
          <FlagBadge value={member.isPregnant} yes={yes} no={no} />
        </DetailItem>
        {member.isPregnant ? (
          <DetailItem label={t('people.fields.pregnancyMonth')}>
            {member.pregnancyMonth ?? <DetailEmpty label={dash} />}
          </DetailItem>
        ) : null}
        <DetailItem label={t('people.columns.breastfeeding')}>
          <FlagBadge value={member.isBreastfeeding} yes={yes} no={no} />
        </DetailItem>
        <DetailItem label={t('people.columns.deceased')}>
          {member.isDeceased ? (
            <Badge variant="destructive">{yes}</Badge>
          ) : (
            <Badge variant="muted">{no}</Badge>
          )}
        </DetailItem>
        {member.isDeceased ? (
          <DetailItem label={t('people.fields.dateOfDeath')}>
          {formatDateOnly(member.dateOfDeath, i18n.language) || (
            <DetailEmpty label={dash} />
          )}
          </DetailItem>
        ) : null}
        <DetailItem label={t('people.columns.diseases')} fullWidth>
          <ChipList text={diseaseNames} empty={dash} />
        </DetailItem>
        <DetailItem label={t('people.columns.disabilities')} fullWidth>
          <ChipList text={disabilityNames} empty={dash} />
        </DetailItem>
        <DetailItem label={t('people.columns.needs')} fullWidth>
          <ChipList text={needNames} empty={dash} />
        </DetailItem>
        <DetailItem label={t('people.columns.specialConditions')} fullWidth>
          <ChipList text={conditionNames} empty={dash} />
        </DetailItem>
        {member.healthNotes?.trim() ? (
          <DetailItem label={t('people.columns.healthNotes')} fullWidth>
            {member.healthNotes.trim()}
          </DetailItem>
        ) : null}
        {member.notes?.trim() ? (
          <DetailItem label={t('people.columns.notes')} fullWidth>
            {member.notes.trim()}
          </DetailItem>
        ) : null}
      </DetailGrid>
    </li>
  )
}

function ReceivedAidCard({ item }: { item: FamilyReceivedAid }) {
  const { t, i18n } = useTranslation()
  const dash = t('common.emDash')
  const { entry, distribution } = item
  const receivedAt = formatDateTime(entry.receivedAt, i18n.language)

  return (
    <li className="space-y-2 px-3 py-3 sm:px-4">
      <p className="font-semibold text-foreground">
        <Link
          to={ROUTES.aidDetail(distribution.id)}
          className="text-primary underline-offset-2 hover:underline"
        >
          {distribution.name}
        </Link>
      </p>
      <DetailGrid>
        <DetailItem label={t('aid.columns.receivedAt')}>
          {receivedAt || <DetailEmpty label={dash} />}
        </DetailItem>
      </DetailGrid>
    </li>
  )
}

export function FamilyDetailsDialog({
  open,
  onOpenChange,
  context,
  variant = 'active',
  onRestore,
  onPermanentDelete,
  isBusy = false,
}: FamilyDetailsDialogProps) {
  const { t } = useTranslation()
  const dash = t('common.emDash')
  const yes = t('common.yes')
  const no = t('common.no')
  const isArchived = variant === 'archived'
  const { diseases } = useDiseases()
  const { disabilityTypes } = useDisabilityTypes()
  const { specialConditions } = useSpecialConditions()
  const { needs } = useNeeds()
  const {
    diseaseIdsByPerson,
    disabilityIdsByPerson,
    conditionIdsByPerson,
    needIdsByPerson,
  } = useAllPersonHealthLinks()
  const familyId = context?.family.id
  const { items: receivedAids } = useFamilyReceivedAids(familyId)
  const familyPeopleQuery = useLiveQuery(
    () =>
      familyId
        ? personService.listByFamily(familyId)
        : Promise.resolve([] as Person[]),
    [familyId],
  )

  const members = useMemo(() => {
    if (familyPeopleQuery && familyPeopleQuery.length > 0) {
      return familyPeopleQuery
    }
    // Prefer DB list (includes deceased); fall back to report living members.
    if (familyId && familyPeopleQuery) return familyPeopleQuery
    return context?.members ?? []
  }, [context?.members, familyId, familyPeopleQuery])

  const diseaseNameById = useMemo(
    () => new Map(diseases.map((row) => [row.id, row.name])),
    [diseases],
  )
  const disabilityNameById = useMemo(
    () => new Map(disabilityTypes.map((row) => [row.id, row.name])),
    [disabilityTypes],
  )
  const conditionNameById = useMemo(
    () => new Map(specialConditions.map((row) => [row.id, row.name])),
    [specialConditions],
  )
  const needNameById = useMemo(
    () => new Map(needs.map((row) => [row.id, row.name])),
    [needs],
  )

  if (!context) return null

  const headName = context.head
    ? personFourPartName(context.head)
    : t('families.detailTitleNoHead')
  const headGender = genderLabel(t, context.head?.gender)
  const headMarital = maritalLabel(t, context.head?.maritalStatus)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>{headName}</DialogTitle>
          <DialogDescription>
            {[
              context.camp?.name
                ? t('families.details.campName', { name: context.camp.name })
                : null,
              context.section?.name
                ? t('families.details.sectionName', {
                    name: context.section.name,
                  })
                : null,
            ]
              .filter(Boolean)
              .join(' · ') || t('families.detailsTitle')}
          </DialogDescription>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {isArchived ? (
              <Badge variant="warning">{t('archive.badge')}</Badge>
            ) : null}
            {context.section ? (
              <SectionBadge sectionId={context.section.id}>
                {context.section.name}
              </SectionBadge>
            ) : null}
            {context.isWomanHeaded ? (
              <Badge variant="info">{t('families.columns.womanHeaded')}</Badge>
            ) : null}
            {context.hasDisability ? (
              <Badge variant="warning">
                {t('families.columns.hasDisability')}
              </Badge>
            ) : null}
            {context.hasChronicDisease ? (
              <Badge variant="warning">
                {t('families.columns.hasChronicDisease')}
              </Badge>
            ) : null}
          </div>
        </DialogHeader>

        <DialogBody className="space-y-6">
          <DetailSection title={t('families.details.contact')}>
            <DetailGrid>
              <DetailItem label={t('families.fields.phone')}>
                {context.family.phone?.trim() || (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('families.fields.alternatePhone')}>
                {context.family.alternatePhone?.trim() || (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('families.columns.headNationalId')}>
                {context.head?.nationalId?.trim() || (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('families.columns.headGender')}>
                {headGender && context.head ? (
                  <GenderBadge gender={context.head.gender}>
                    {headGender}
                  </GenderBadge>
                ) : (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('families.columns.headMaritalStatus')}>
                {headMarital || <DetailEmpty label={dash} />}
              </DetailItem>
            </DetailGrid>
          </DetailSection>

          <DetailSection title={t('families.details.location')}>
            <DetailGrid>
              <DetailItem label={t('families.fields.camp')}>
                {context.camp?.name || <DetailEmpty label={dash} />}
              </DetailItem>
              <DetailItem label={t('families.fields.section')}>
                {context.section?.name || <DetailEmpty label={dash} />}
              </DetailItem>
              <DetailItem label={t('families.fields.originGovernorate')}>
                {context.governorate?.name || <DetailEmpty label={dash} />}
              </DetailItem>
              <DetailItem label={t('families.fields.originCity')}>
                {context.cityName?.trim() || <DetailEmpty label={dash} />}
              </DetailItem>
              <DetailItem
                label={t('families.fields.addressDetails')}
                fullWidth
              >
                {context.family.originalAddressDetails?.trim() || (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
            </DetailGrid>
          </DetailSection>

          <DetailSection title={t('families.details.composition')}>
            <div className="flex flex-wrap gap-2">
              <CountBadge>
                {t('families.columns.memberCount')}: {context.familySize}
              </CountBadge>
              <CountBadge tone="male">
                {t('families.columns.maleCount')}: {context.maleCount}
              </CountBadge>
              <CountBadge tone="female">
                {t('families.columns.femaleCount')}: {context.femaleCount}
              </CountBadge>
              <CountBadge>
                {t('families.columns.childrenCount')}: {context.childrenCount}
              </CountBadge>
              <CountBadge>
                {t('families.columns.hasElderly')}:{' '}
                {context.hasElderly ? yes : no}
              </CountBadge>
            </div>
            <DetailGrid className="mt-3">
              {AGE_BANDS.map((band) => {
                const counts = context.ageBands[band.key]
                return (
                  <DetailItem key={band.key} label={t(band.labelKey)}>
                    <span className="inline-flex items-center gap-2">
                      <CountBadge tone="male">
                        {t('reports.columns.male')}: {counts.male}
                      </CountBadge>
                      <CountBadge tone="female">
                        {t('reports.columns.female')}: {counts.female}
                      </CountBadge>
                    </span>
                  </DetailItem>
                )
              })}
            </DetailGrid>
          </DetailSection>

          <DetailSection title={t('families.details.flags')}>
            <DetailGrid>
              <DetailItem label={t('families.columns.hasDisability')}>
                <FlagBadge value={context.hasDisability} yes={yes} no={no} />
              </DetailItem>
              <DetailItem label={t('families.columns.hasChronicDisease')}>
                <FlagBadge
                  value={context.hasChronicDisease}
                  yes={yes}
                  no={no}
                />
              </DetailItem>
              <DetailItem
                label={t('families.columns.pregnantOrBreastfeeding')}
              >
                <FlagBadge
                  value={context.hasPregnantOrBreastfeeding}
                  yes={yes}
                  no={no}
                />
              </DetailItem>
              <DetailItem label={t('families.columns.womanHeaded')}>
                <FlagBadge value={context.isWomanHeaded} yes={yes} no={no} />
              </DetailItem>
            </DetailGrid>
          </DetailSection>

          <DetailSection title={t('families.details.members')}>
            {members.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t('people.emptyInFamily')}
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {members.map((member) => (
                  <MemberCard
                    key={member.id}
                    member={member}
                    isHead={context.family.headPersonId === member.id}
                    diseaseNames={joinLookupNames(
                      diseaseIdsByPerson.get(member.id),
                      diseaseNameById,
                    )}
                    disabilityNames={joinLookupNames(
                      disabilityIdsByPerson.get(member.id),
                      disabilityNameById,
                    )}
                    needNames={joinLookupNames(
                      needIdsByPerson.get(member.id),
                      needNameById,
                    )}
                    conditionNames={joinLookupNames(
                      conditionIdsByPerson.get(member.id),
                      conditionNameById,
                    )}
                  />
                ))}
              </ul>
            )}
          </DetailSection>

          <DetailSection title={t('families.details.receivedAids')}>
            {receivedAids.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t('families.details.noReceivedAids')}
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {receivedAids.map((item) => (
                  <ReceivedAidCard key={item.entry.id} item={item} />
                ))}
              </ul>
            )}
          </DetailSection>

          {context.family.notes?.trim() ? (
            <DetailSection title={t('families.fields.notes')}>
              <p className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap">
                {context.family.notes.trim()}
              </p>
            </DetailSection>
          ) : null}
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t('common.close')}
          </Button>
          {isArchived ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => onRestore?.()}
              >
                <ArchiveRestore data-icon="inline-start" />
                {t('archive.restore')}
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={isBusy}
                onClick={() => onPermanentDelete?.()}
              >
                <Trash2 data-icon="inline-start" />
                {t('archive.deletePermanently')}
              </Button>
            </>
          ) : (
            <Button asChild type="button">
              <Link to={ROUTES.familyDetail(context.family.id)}>
                <Pencil data-icon="inline-start" />
                {t('common.edit')}
              </Link>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
