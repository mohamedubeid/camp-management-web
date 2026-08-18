import { Link } from 'react-router-dom'
import { Pencil, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  DetailEmpty,
  DetailGrid,
  DetailItem,
  DetailSection,
} from '@/components/common/DetailFields'
import {
  GenderBadge,
  HeadBadge,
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
import { ROUTES } from '@/constants/routes'
import { formatAgeFromBirthDate } from '@/features/families/schemas/household.schema'
import { formatDateOnly } from '@/lib/utils'
import type { Gender, MaritalStatus, Person } from '@/types/entities'

export type PersonDetailsView = {
  person: Person
  name: string
  roleLabel: string
  isHead: boolean
  headName: string
  headNationalId: string
  phone: string
  alternatePhone: string
  sectionId: string | null
  sectionName: string
  campName: string
  genderLabel: string
  maritalLabel: string
  maritalValue: MaritalStatus | null
  age: number | null
  birthDateLabel: string
  diseaseNames: string
  disabilityNames: string
  conditionNames: string
}

type PersonDetailsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  person: PersonDetailsView | null
  onEdit?: (person: Person) => void
}

function FlagBadge({ value, yes, no }: { value: boolean; yes: string; no: string }) {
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

export function PersonDetailsDialog({
  open,
  onOpenChange,
  person: view,
  onEdit,
}: PersonDetailsDialogProps) {
  const { t, i18n } = useTranslation()
  const dash = t('common.emDash')
  const yes = t('common.yes')
  const no = t('common.no')

  if (!view) return null

  const { person } = view

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{view.name}</DialogTitle>
          <DialogDescription>
            {[
              view.campName !== dash
                ? t('families.details.campName', { name: view.campName })
                : null,
              view.sectionName !== dash
                ? t('families.details.sectionName', { name: view.sectionName })
                : null,
            ]
              .filter(Boolean)
              .join(' · ') || t('people.detailsTitle')}
          </DialogDescription>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <RoleBadge role={person.familyRole}>{view.roleLabel}</RoleBadge>
            {view.isHead ? (
              <HeadBadge>{t('people.headBadge')}</HeadBadge>
            ) : null}
            <GenderBadge gender={person.gender as Gender}>
              {view.genderLabel}
            </GenderBadge>
            {person.isDeceased ? (
              <Badge variant="destructive">{t('people.deceased')}</Badge>
            ) : null}
          </div>
        </DialogHeader>

        <DialogBody className="space-y-6">
          <DetailSection title={t('people.details.identity')}>
            <DetailGrid>
              <DetailItem label={t('people.columns.nationalId')}>
                {person.nationalId?.trim() || <DetailEmpty label={dash} />}
              </DetailItem>
              <DetailItem label={t('people.columns.birthDate')}>
                {view.birthDateLabel !== dash ? (
                  view.birthDateLabel
                ) : (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('people.columns.age')}>
                {formatAgeFromBirthDate(person.birthDate ?? undefined, t) || (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('people.columns.maritalStatus')}>
                {view.maritalValue ? (
                  <MaritalBadge status={view.maritalValue}>
                    {view.maritalLabel}
                  </MaritalBadge>
                ) : (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('people.columns.occupation')}>
                {person.occupation?.trim() || <DetailEmpty label={dash} />}
              </DetailItem>
              <DetailItem label={t('people.columns.student')}>
                <FlagBadge value={person.student} yes={yes} no={no} />
              </DetailItem>
            </DetailGrid>
          </DetailSection>

          <DetailSection title={t('people.details.household')}>
            <DetailGrid>
              <DetailItem label={t('people.columns.camp')}>
                {view.campName !== dash ? (
                  view.campName
                ) : (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('people.columns.section')}>
                {view.sectionName !== dash ? (
                  <SectionBadge sectionId={view.sectionId}>
                    {view.sectionName}
                  </SectionBadge>
                ) : (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('people.columns.head')}>
                {view.isHead ? (
                  <HeadBadge>{yes}</HeadBadge>
                ) : (
                  <DetailEmpty label={no} />
                )}
              </DetailItem>
              <DetailItem label={t('people.columns.headName')}>
                {view.headName !== dash ? (
                  view.headName
                ) : (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('people.columns.headNationalId')}>
                {view.headNationalId !== dash ? (
                  view.headNationalId
                ) : (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('people.columns.phone')}>
                {view.phone !== dash ? (
                  view.phone
                ) : (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
              <DetailItem label={t('people.columns.alternatePhone')}>
                {view.alternatePhone !== dash ? (
                  view.alternatePhone
                ) : (
                  <DetailEmpty label={dash} />
                )}
              </DetailItem>
            </DetailGrid>
          </DetailSection>

          <DetailSection title={t('people.details.status')}>
            <DetailGrid>
              <DetailItem label={t('people.columns.pregnant')}>
                <FlagBadge value={person.isPregnant} yes={yes} no={no} />
              </DetailItem>
              {person.isPregnant ? (
                <DetailItem label={t('people.fields.pregnancyMonth')}>
                  {person.pregnancyMonth ?? <DetailEmpty label={dash} />}
                </DetailItem>
              ) : null}
              <DetailItem label={t('people.columns.breastfeeding')}>
                <FlagBadge value={person.isBreastfeeding} yes={yes} no={no} />
              </DetailItem>
              <DetailItem label={t('people.columns.deceased')}>
                {person.isDeceased ? (
                  <Badge variant="destructive">{yes}</Badge>
                ) : (
                  <Badge variant="muted">{no}</Badge>
                )}
              </DetailItem>
              {person.isDeceased ? (
                <DetailItem label={t('people.fields.dateOfDeath')}>
                  {formatDateOnly(person.dateOfDeath, i18n.language) || (
                    <DetailEmpty label={dash} />
                  )}
                </DetailItem>
              ) : null}
            </DetailGrid>
          </DetailSection>

          <DetailSection title={t('people.details.health')}>
            <DetailGrid>
              <DetailItem label={t('people.columns.diseases')} fullWidth>
                <ChipList text={view.diseaseNames} empty={dash} />
              </DetailItem>
              <DetailItem label={t('people.columns.disabilities')} fullWidth>
                <ChipList text={view.disabilityNames} empty={dash} />
              </DetailItem>
              <DetailItem
                label={t('people.columns.specialConditions')}
                fullWidth
              >
                <ChipList text={view.conditionNames} empty={dash} />
              </DetailItem>
              <DetailItem label={t('people.columns.healthNotes')} fullWidth>
                {person.healthNotes?.trim() || <DetailEmpty label={dash} />}
              </DetailItem>
            </DetailGrid>
          </DetailSection>

          {person.notes?.trim() ? (
            <DetailSection title={t('people.columns.notes')}>
              <p className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap">
                {person.notes.trim()}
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
          <Button
            asChild
            type="button"
            variant="outline"
            className="border-emerald-500/30 text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            <Link to={ROUTES.familyDetail(person.familyId)}>
              <Users data-icon="inline-start" />
              {t('people.openFamily')}
            </Link>
          </Button>
          {onEdit ? (
            <Button
              type="button"
              variant="outline"
              className="border-amber-500/35 text-amber-800 hover:bg-amber-500/10 hover:text-amber-900 dark:text-amber-300 dark:hover:text-amber-200"
              onClick={() => {
                onOpenChange(false)
                onEdit(person)
              }}
            >
              <Pencil data-icon="inline-start" />
              {t('common.edit')}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
