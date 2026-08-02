import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { confirm } from '@/components/confirm-dialog'
import { selectClassName } from '@/components/forms/field-styles'
import { CampForm } from '@/features/camps/components/CampForm'
import type { CampFormValues } from '@/features/camps/schemas/camp.schema'
import { SectionForm } from '@/features/sections/components/SectionForm'
import type { SectionFormValues } from '@/features/sections/schemas/section.schema'
import { useCamps } from '@/hooks/useCamps'
import { useSections } from '@/hooks/useSections'
import { cn } from '@/lib/utils'
import type { Camp, Section } from '@/types/entities'

function toCampInput(values: CampFormValues) {
  return {
    name: values.name,
    description: values.description?.trim() ? values.description.trim() : null,
    isActive: values.isActive,
  }
}

function emptyToNull(value?: string) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function CampsManager() {
  const { t } = useTranslation()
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

  const [showCampCreate, setShowCampCreate] = useState(false)
  const [editingCamp, setEditingCamp] = useState<Camp | null>(null)
  const [showSectionCreate, setShowSectionCreate] = useState(false)
  const [editingSection, setEditingSection] = useState<Section | null>(null)

  async function handleCreateCamp(values: CampFormValues) {
    const camp = await createCamp(toCampInput(values))
    setShowCampCreate(false)
    if (camp?.id) setSelectedCampId(camp.id)
    toast.success(t('common.toast.created'))
  }

  async function handleUpdateCamp(values: CampFormValues) {
    if (!editingCamp) return
    await updateCamp(editingCamp.id, toCampInput(values))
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
    if (editingCamp?.id === camp.id) setEditingCamp(null)
    toast.success(t('common.toast.deleted'))
  }

  async function handleCreateSection(values: SectionFormValues) {
    if (!activeCampId) return
    await createSection({
      campId: activeCampId,
      name: values.name,
      code: emptyToNull(values.code),
      notes: emptyToNull(values.notes),
    })
    setShowSectionCreate(false)
    toast.success(t('common.toast.created'))
  }

  async function handleUpdateSection(values: SectionFormValues) {
    if (!editingSection) return
    await updateSection(editingSection.id, {
      name: values.name,
      code: emptyToNull(values.code),
      notes: emptyToNull(values.notes),
    })
    setEditingSection(null)
    toast.success(t('common.toast.updated'))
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
    await deleteSection(section.id)
    toast.success(t('common.toast.deleted'))
  }

  return (
    <div className="space-y-6 text-start">
      <section className="space-y-4 rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">{t('settings.camps.title')}</h2>
            <p className="text-sm text-muted-foreground">
              {t('settings.camps.hint')}
            </p>
          </div>
          {!showCampCreate && !editingCamp ? (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingCamp(null)
                setShowCampCreate(true)
              }}
            >
              <Plus data-icon="inline-start" />
              {t('settings.camps.new')}
            </Button>
          ) : null}
        </div>

        {campError ? (
          <p className="text-sm text-destructive">{campError}</p>
        ) : null}

        {showCampCreate ? (
          <div className="rounded-lg border border-border p-3">
            <h3 className="mb-3 text-sm font-medium">
              {t('settings.camps.new')}
            </h3>
            <CampForm
              submitLabel={t('settings.camps.create')}
              isSaving={isCampSaving}
              onSubmit={handleCreateCamp}
              onCancel={() => setShowCampCreate(false)}
            />
          </div>
        ) : null}

        {editingCamp ? (
          <div className="rounded-lg border border-border p-3">
            <h3 className="mb-3 text-sm font-medium">
              {t('settings.camps.editNamed', { name: editingCamp.name })}
            </h3>
            <CampForm
              key={editingCamp.id + editingCamp.updatedAt}
              initial={editingCamp}
              submitLabel={t('settings.camps.save')}
              isSaving={isCampSaving}
              onSubmit={handleUpdateCamp}
              onCancel={() => setEditingCamp(null)}
            />
          </div>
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
                    setShowSectionCreate(false)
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
                      setShowCampCreate(false)
                      setEditingCamp(camp)
                      setSelectedCampId(camp.id)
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

      <section className="space-y-4 rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">
              {t('settings.sections.title')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t('settings.sections.hint')}
            </p>
          </div>
          {!showSectionCreate && !editingSection ? (
            <Button
              type="button"
              size="sm"
              disabled={!activeCampId}
              onClick={() => {
                setEditingSection(null)
                setShowSectionCreate(true)
              }}
            >
              <Plus data-icon="inline-start" />
              {t('settings.sections.new')}
            </Button>
          ) : null}
        </div>

        <label className="block max-w-sm space-y-1.5 text-sm">
          <span className="font-medium">{t('common.camp')}</span>
          <select
            className={selectClassName}
            value={activeCampId}
            onChange={(event) => {
              setSelectedCampId(event.target.value)
              setShowSectionCreate(false)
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
          <p className="text-sm text-destructive">{sectionError}</p>
        ) : null}

        {showSectionCreate ? (
          <div className="rounded-lg border border-border p-3">
            <h3 className="mb-3 text-sm font-medium">
              {t('settings.sections.new')}
            </h3>
            <SectionForm
              submitLabel={t('settings.sections.create')}
              isSaving={isSectionSaving}
              onSubmit={handleCreateSection}
              onCancel={() => setShowSectionCreate(false)}
            />
          </div>
        ) : null}

        {editingSection ? (
          <div className="rounded-lg border border-border p-3">
            <h3 className="mb-3 text-sm font-medium">
              {t('settings.sections.editNamed', {
                name: editingSection.name,
              })}
            </h3>
            <SectionForm
              key={editingSection.id}
              initial={editingSection}
              submitLabel={t('settings.sections.save')}
              isSaving={isSectionSaving}
              onSubmit={handleUpdateSection}
              onCancel={() => setEditingSection(null)}
            />
          </div>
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
                  <p className="text-sm text-muted-foreground">
                    {section.code
                      ? t('settings.sections.code', { code: section.code })
                      : t('settings.sections.noCode')}
                    {section.notes?.trim()
                      ? ` · ${section.notes.trim()}`
                      : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowSectionCreate(false)
                      setEditingSection(section)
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
    </div>
  )
}
