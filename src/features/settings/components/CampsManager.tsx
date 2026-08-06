import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useUiStore } from '@/app/store/ui-store'
import { Button } from '@/components/ui/button'
import { confirm } from '@/components/confirm-dialog'
import { selectClassName } from '@/components/forms/field-styles'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { CampForm } from '@/features/camps/components/CampForm'
import {
  campFormValuesToInput,
  emptyToNull,
  type CampFormValues,
} from '@/features/camps/schemas/camp.schema'
import { SectionForm } from '@/features/sections/components/SectionForm'
import type { SectionFormValues } from '@/features/sections/schemas/section.schema'
import { useCamps } from '@/hooks/useCamps'
import { useSections } from '@/hooks/useSections'
import { translateMessage } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { Camp, Section } from '@/types/entities'

export function CampsManager() {
  const { t } = useTranslation()
  const locale = useUiStore((state) => state.locale)
  const sheetSide = locale === 'ar' ? 'left' : 'right'
  const {
    camps,
    isLoading: campsLoading,
    error: campError,
    isSaving: isCampSaving,
    createCamp,
    updateCamp,
    deleteCamp,
  } = useCamps()

  const [selectedCampId, setSelectedCampId] = useState('')
  const activeCampId = selectedCampId || camps[0]?.id || ''

  const {
    sections,
    isLoading: sectionsLoading,
    isSaving: isSectionSaving,
    error: sectionError,
    createSection,
    updateSection,
    deleteSection,
  } = useSections(activeCampId || undefined)

  const [campSheetMode, setCampSheetMode] = useState<'create' | 'edit' | null>(
    null,
  )
  const [editingCamp, setEditingCamp] = useState<Camp | null>(null)
  const [sectionSheetMode, setSectionSheetMode] = useState<
    'create' | 'edit' | null
  >(null)
  const [editingSection, setEditingSection] = useState<Section | null>(null)

  const campSheetOpen = campSheetMode != null
  const sectionSheetOpen = sectionSheetMode != null

  async function handleCreateCamp(values: CampFormValues) {
    const camp = await createCamp(campFormValuesToInput(values))
    setCampSheetMode(null)
    setEditingCamp(null)
    if (camp?.id) setSelectedCampId(camp.id)
    toast.success(t('common.toast.created'))
  }

  async function handleUpdateCamp(values: CampFormValues) {
    if (!editingCamp) return
    await updateCamp(editingCamp.id, campFormValuesToInput(values))
    setCampSheetMode(null)
    setEditingCamp(null)
    toast.success(t('common.toast.updated'))
  }

  async function handleDeleteCamp(camp: Camp) {
    const confirmed = await confirm({
      title: t('settings.camps.confirmDeleteTitle'),
      description: t('settings.camps.confirmDeleteDescription', {
        name: camp.name,
      }),
      confirmLabel: t('common.delete'),
      variant: 'destructive',
      icon: 'trash',
    })
    if (!confirmed) return
    await deleteCamp(camp.id)
    if (selectedCampId === camp.id) setSelectedCampId('')
    if (editingCamp?.id === camp.id) {
      setEditingCamp(null)
      setCampSheetMode(null)
    }
    toast.success(t('common.toast.deleted'))
  }

  async function handleCreateSection(values: SectionFormValues) {
    try {
      await createSection({
        campId: values.campId,
        name: values.name,
        code: emptyToNull(values.code),
        notes: emptyToNull(values.notes),
      })
      setSelectedCampId(values.campId)
      setSectionSheetMode(null)
      setEditingSection(null)
      toast.success(t('common.toast.created'))
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.createSection'
      toast.error(translateMessage(t, message))
    }
  }

  async function handleUpdateSection(values: SectionFormValues) {
    if (!editingSection) return
    try {
      await updateSection(editingSection.id, {
        name: values.name,
        code: emptyToNull(values.code),
        notes: emptyToNull(values.notes),
      })
      setSectionSheetMode(null)
      setEditingSection(null)
      toast.success(t('common.toast.updated'))
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.updateSection'
      toast.error(translateMessage(t, message))
    }
  }

  async function handleDeleteSection(section: Section) {
    const confirmed = await confirm({
      title: t('settings.sections.confirmDeleteTitle'),
      description: t('settings.sections.confirmDeleteDescription', {
        name: section.name,
      }),
      confirmLabel: t('common.delete'),
      variant: 'destructive',
      icon: 'trash',
    })
    if (!confirmed) return
    try {
      await deleteSection(section.id)
      if (editingSection?.id === section.id) {
        setEditingSection(null)
        setSectionSheetMode(null)
      }
      toast.success(t('common.toast.deleted'))
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.deleteSection'
      toast.error(translateMessage(t, message))
    }
  }

  return (
    <div className="space-y-6 text-start">
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">{t('settings.camps.title')}</h2>
            <p className="text-sm text-muted-foreground">
              {t('settings.camps.hint')}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingCamp(null)
              setCampSheetMode('create')
            }}
          >
            <Plus data-icon="inline-start" />
            {t('settings.camps.new')}
          </Button>
        </div>

        {campError ? (
          <p className="text-sm text-destructive">
            {translateMessage(t, campError)}
          </p>
        ) : null}

        {campsLoading ? (
          <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : camps.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('settings.camps.empty')}
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {camps.map((camp) => (
              <li
                key={camp.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <button
                  type="button"
                  className={cn(
                    'min-w-0 text-start text-sm font-medium hover:underline',
                    activeCampId === camp.id && 'text-foreground',
                  )}
                  onClick={() => {
                    setSelectedCampId(camp.id)
                    setSectionSheetMode(null)
                    setEditingSection(null)
                  }}
                >
                  <span>{camp.name}</span>
                  <span
                    className={cn(
                      'ms-2 inline-flex rounded-md px-1.5 py-0.5 text-xs font-medium',
                      camp.isActive
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {camp.isActive
                      ? t('settings.camps.active')
                      : t('settings.camps.inactive')}
                  </span>
                </button>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingCamp(camp)
                      setSelectedCampId(camp.id)
                      setCampSheetMode('edit')
                    }}
                  >
                    {t('common.edit')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={isCampSaving}
                    onClick={() => void handleDeleteCamp(camp)}
                  >
                    {t('common.delete')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">
              {t('settings.sections.title')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t('settings.sections.hint')}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={camps.length === 0}
            onClick={() => {
              setEditingSection(null)
              setSectionSheetMode('create')
            }}
          >
            <Plus data-icon="inline-start" />
            {t('settings.sections.new')}
          </Button>
        </div>

        <label className="block max-w-sm space-y-1.5 text-sm">
          <span className="font-medium">{t('common.camp')}</span>
          <select
            className={selectClassName}
            value={activeCampId}
            onChange={(event) => {
              setSelectedCampId(event.target.value)
              setSectionSheetMode(null)
              setEditingSection(null)
            }}
          >
            <option value="">{t('families.selectCamp')}</option>
            {camps.map((camp) => (
              <option key={camp.id} value={camp.id}>
                {camp.name}
              </option>
            ))}
          </select>
        </label>

        {sectionError ? (
          <p className="text-sm text-destructive">
            {translateMessage(t, sectionError)}
          </p>
        ) : null}

        {sectionsLoading ? (
          <p className="text-sm text-muted-foreground">
            {t('settings.sections.loading')}
          </p>
        ) : !activeCampId ? (
          <p className="text-sm text-muted-foreground">
            {t('settings.sections.selectCampHint')}
          </p>
        ) : sections.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('settings.sections.empty')}
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {sections.map((section) => (
              <li
                key={section.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">{section.name}</p>
                  {section.notes?.trim() ? (
                    <p className="text-sm text-muted-foreground">
                      {section.notes.trim()}
                    </p>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingSection(section)
                      setSectionSheetMode('edit')
                    }}
                  >
                    {t('common.edit')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={isSectionSaving}
                    onClick={() => void handleDeleteSection(section)}
                  >
                    {t('common.delete')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Sheet
        open={campSheetOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCampSheetMode(null)
            setEditingCamp(null)
          }
        }}
      >
        <SheetContent
          side={sheetSide}
          className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-lg"
        >
          <SheetHeader className="border-b border-border px-4 py-3 text-start">
            <SheetTitle>
              {campSheetMode === 'edit' && editingCamp
                ? t('settings.camps.editNamed', { name: editingCamp.name })
                : t('settings.camps.new')}
            </SheetTitle>
            <SheetDescription>
              {campSheetMode === 'edit'
                ? t('settings.camps.editDescription')
                : t('settings.camps.createDescription')}
            </SheetDescription>
          </SheetHeader>
          <div className="p-4">
            {campSheetMode === 'edit' && editingCamp ? (
              <CampForm
                key={editingCamp.id + editingCamp.updatedAt}
                initial={editingCamp}
                submitLabel={t('settings.camps.save')}
                isSaving={isCampSaving}
                onSubmit={handleUpdateCamp}
                onCancel={() => {
                  setCampSheetMode(null)
                  setEditingCamp(null)
                }}
              />
            ) : campSheetMode === 'create' ? (
              <CampForm
                submitLabel={t('settings.camps.create')}
                isSaving={isCampSaving}
                onSubmit={handleCreateCamp}
                onCancel={() => {
                  setCampSheetMode(null)
                  setEditingCamp(null)
                }}
              />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet
        open={sectionSheetOpen}
        onOpenChange={(open) => {
          if (!open) {
            setSectionSheetMode(null)
            setEditingSection(null)
          }
        }}
      >
        <SheetContent
          side={sheetSide}
          className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md"
        >
          <SheetHeader className="border-b border-border px-4 py-3 text-start">
            <SheetTitle>
              {sectionSheetMode === 'edit' && editingSection
                ? t('settings.sections.editNamed', {
                    name: editingSection.name,
                  })
                : t('settings.sections.new')}
            </SheetTitle>
            <SheetDescription>
              {sectionSheetMode === 'edit'
                ? t('settings.sections.editDescription')
                : t('settings.sections.createDescription')}
            </SheetDescription>
          </SheetHeader>
          <div className="p-4">
            {sectionSheetMode === 'edit' && editingSection ? (
              <SectionForm
                key={editingSection.id}
                initial={editingSection}
                camps={camps}
                allowCampChange={false}
                submitLabel={t('settings.sections.save')}
                isSaving={isSectionSaving}
                onSubmit={handleUpdateSection}
                onCancel={() => {
                  setSectionSheetMode(null)
                  setEditingSection(null)
                }}
              />
            ) : sectionSheetMode === 'create' ? (
              <SectionForm
                key={`create-${activeCampId}`}
                camps={camps}
                defaultCampId={activeCampId}
                allowCampChange
                submitLabel={t('settings.sections.create')}
                isSaving={isSectionSaving}
                onSubmit={handleCreateSection}
                onCancel={() => {
                  setSectionSheetMode(null)
                  setEditingSection(null)
                }}
              />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
