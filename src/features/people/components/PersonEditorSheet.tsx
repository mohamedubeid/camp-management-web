import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useUiStore } from '@/app/store/ui-store'
import { Button } from '@/components/ui/button'
import { FieldLabel } from '@/components/forms/FieldLabel'
import { selectClassName } from '@/components/forms/field-styles'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { personDisplayName } from '@/constants/demographics'
import {
  healthPayloadFromMember,
  memberFormFromPerson,
  toPersonFieldsFromMember,
} from '@/features/families/lib/household-mappers'
import {
  createEmptyMember,
  createMemberFormSchema,
  type MemberFormValues,
} from '@/features/families/schemas/household.schema'
import { HouseholdMemberFields } from '@/features/people/components/HouseholdMemberFields'
import { useFamilies } from '@/hooks/useFamilies'
import { useAllActivePeople, usePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
import { translateMessage } from '@/lib/i18n'
import { personHealthService } from '@/services/person-health.service'
import { personService } from '@/services/person.service'
import type { Person } from '@/types/entities'

interface PersonEditorSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  person?: Person | null
  onSaved?: () => void
}

export function PersonEditorSheet({
  open,
  onOpenChange,
  mode,
  person,
  onSaved,
}: PersonEditorSheetProps) {
  const { t } = useTranslation()
  const locale = useUiStore((state) => state.locale)
  const { families } = useFamilies()
  const { people } = usePeople()
  const { people: allActivePeople } = useAllActivePeople()
  const { sections } = useSections()
  const [familyId, setFamilyId] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(mode === 'create')
  const peopleRef = useRef(allActivePeople)

  useEffect(() => {
    peopleRef.current = allActivePeople
  }, [allActivePeople])

  const isHead =
    mode === 'edit' && person
      ? families.find((family) => family.id === person.familyId)?.headPersonId ===
        person.id
      : false

  const excludePersonId = mode === 'edit' ? person?.id : undefined

  const memberResolver = useMemo(() => {
    const resolve: Resolver<MemberFormValues> = async (
      values,
      context,
      options,
    ) => {
      const existingByNationalId = new Map<string, string>()
      for (const row of peopleRef.current) {
        const nationalId = row.nationalId?.trim()
        if (nationalId) existingByNationalId.set(nationalId, row.id)
      }
      const resolveWithSchema = zodResolver(
        createMemberFormSchema(existingByNationalId, excludePersonId),
      ) as Resolver<MemberFormValues>
      return resolveWithSchema(values, context, options)
    }
    return resolve
  }, [excludePersonId])

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<MemberFormValues>({
    resolver: memberResolver,
    defaultValues: createEmptyMember({ familyRole: 'CHILD' }),
  })

  useEffect(() => {
    if (!open) return

    let cancelled = false

    async function load() {
      setError(null)
      if (mode === 'create' || !person) {
        setFamilyId('')
        reset(createEmptyMember({ familyRole: 'CHILD' }))
        setReady(true)
        return
      }

      setReady(false)
      setFamilyId(person.familyId)
      const links = await personHealthService.getLinks(person.id)
      if (cancelled) return
      reset(memberFormFromPerson(person, links))
      setReady(true)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [open, mode, person, reset])

  const familyOptions = families.map((family) => {
    const head = family.headPersonId
      ? people.find((row) => row.id === family.headPersonId)
      : null
    const section = sections.find((row) => row.id === family.sectionId)
    const label = head
      ? personDisplayName(head)
      : t('people.familyPickerNoHead', {
          section: section?.name ?? t('common.section'),
        })
    return { id: family.id, label }
  })

  async function onSubmit(values: MemberFormValues) {
    setIsSaving(true)
    setError(null)
    try {
      if (mode === 'create') {
        if (!familyId) {
          setError('validation.familyRequired')
          return
        }
        const created = await personService.create({
          ...toPersonFieldsFromMember(values),
          familyId,
        })
        await personHealthService.replaceLinks(
          created.id,
          healthPayloadFromMember(values),
        )
      } else if (person) {
        await personService.update(
          person.id,
          toPersonFieldsFromMember(values, { forceLiving: isHead }),
        )
        await personHealthService.replaceLinks(
          person.id,
          healthPayloadFromMember(values),
        )
      }
      onOpenChange(false)
      toast.success(
        mode === 'create'
          ? t('common.toast.created')
          : t('common.toast.updated'),
      )
      onSaved?.()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'people.saveFailed',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={locale === 'ar' ? 'left' : 'right'}
        className="w-full gap-0 overflow-y-auto sm:max-w-lg"
      >
        <SheetHeader className="border-b border-border">
          <SheetTitle>
            {mode === 'create' ? t('people.new') : t('people.editTitle')}
          </SheetTitle>
          <SheetDescription>
            {mode === 'create'
              ? t('people.addDescription')
              : t('people.editDescription')}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 p-4">
          {error ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, error)}
            </p>
          ) : null}

          {!ready ? (
            <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
          ) : (
            <form
              onSubmit={handleSubmit((values) => void onSubmit(values))}
              className="space-y-4"
            >
              {mode === 'create' ? (
                <label className="block space-y-1.5 text-sm">
                  <FieldLabel required>{t('people.pickFamily')}</FieldLabel>
                  <select
                    className={selectClassName}
                    value={familyId}
                    onChange={(event) => setFamilyId(event.target.value)}
                  >
                    <option value="">{t('people.selectFamily')}</option>
                    {familyOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <HouseholdMemberFields
                control={control as never}
                register={register as never}
                setValue={setValue as never}
                errors={errors as never}
                isHead={isHead}
                showFamilyContactFields={false}
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  disabled={isSaving || (mode === 'create' && !familyId)}
                >
                  {isSaving
                    ? t('common.saving')
                    : mode === 'create'
                      ? t('people.create')
                      : t('people.save')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  {t('common.cancel')}
                </Button>
              </div>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
