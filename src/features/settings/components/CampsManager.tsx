import { useState } from 'react'
import { Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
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
  }

  async function handleUpdateCamp(values: CampFormValues) {
    if (!editingCamp) return
    await updateCamp(editingCamp.id, toCampInput(values))
    setEditingCamp(null)
  }

  async function handleDeleteCamp(camp: Camp) {
    const confirmed = window.confirm(
      `Soft-delete camp “${camp.name}”? Sections stay in the database but the camp will be hidden.`,
    )
    if (!confirmed) return
    await deleteCamp(camp.id)
    if (selectedCampId === camp.id) setSelectedCampId('')
    if (editingCamp?.id === camp.id) setEditingCamp(null)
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
  }

  async function handleUpdateSection(values: SectionFormValues) {
    if (!editingSection) return
    await updateSection(editingSection.id, {
      name: values.name,
      code: emptyToNull(values.code),
      notes: emptyToNull(values.notes),
    })
    setEditingSection(null)
  }

  async function handleDeleteSection(section: Section) {
    const confirmed = window.confirm(`Soft-delete section “${section.name}”?`)
    if (!confirmed) return
    await deleteSection(section.id)
  }

  return (
    <div className="space-y-6 text-left">
      <section className="space-y-4 rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">Camps</h2>
            <p className="text-sm text-muted-foreground">
              Select a camp to manage its sections below.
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
              New camp
            </Button>
          ) : null}
        </div>

        {campError ? (
          <p className="text-sm text-destructive">{campError}</p>
        ) : null}

        {showCampCreate ? (
          <div className="rounded-lg border border-border p-3">
            <h3 className="mb-3 text-sm font-medium">New camp</h3>
            <CampForm
              submitLabel="Create camp"
              isSaving={isCampSaving}
              onSubmit={handleCreateCamp}
              onCancel={() => setShowCampCreate(false)}
            />
          </div>
        ) : null}

        {editingCamp ? (
          <div className="rounded-lg border border-border p-3">
            <h3 className="mb-3 text-sm font-medium">
              Edit camp — {editingCamp.name}
            </h3>
            <CampForm
              key={editingCamp.id + editingCamp.updatedAt}
              initial={editingCamp}
              isSaving={isCampSaving}
              onSubmit={handleUpdateCamp}
              onCancel={() => setEditingCamp(null)}
            />
          </div>
        ) : null}

        {campsLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : camps.length === 0 ? (
          <p className="text-sm text-muted-foreground">No camps yet.</p>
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
                    'min-w-0 text-left text-sm font-medium hover:underline',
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
                      'ml-2 inline-flex rounded-md px-1.5 py-0.5 text-xs font-medium',
                      camp.isActive
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {camp.isActive ? 'Active' : 'Inactive'}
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
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={isCampSaving}
                    onClick={() => void handleDeleteCamp(camp)}
                  >
                    Delete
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
            <h2 className="text-sm font-medium">Sections</h2>
            <p className="text-sm text-muted-foreground">
              Sections belong to a camp.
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
              New section
            </Button>
          ) : null}
        </div>

        <label className="block max-w-sm space-y-1.5 text-sm">
          <span className="font-medium">Camp</span>
          <select
            className={selectClassName}
            value={activeCampId}
            onChange={(event) => {
              setSelectedCampId(event.target.value)
              setShowSectionCreate(false)
              setEditingSection(null)
            }}
          >
            <option value="">Select camp</option>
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
            <h3 className="mb-3 text-sm font-medium">New section</h3>
            <SectionForm
              submitLabel="Create section"
              isSaving={isSectionSaving}
              onSubmit={handleCreateSection}
              onCancel={() => setShowSectionCreate(false)}
            />
          </div>
        ) : null}

        {editingSection ? (
          <div className="rounded-lg border border-border p-3">
            <h3 className="mb-3 text-sm font-medium">
              Edit section — {editingSection.name}
            </h3>
            <SectionForm
              key={editingSection.id}
              initial={editingSection}
              isSaving={isSectionSaving}
              onSubmit={handleUpdateSection}
              onCancel={() => setEditingSection(null)}
            />
          </div>
        ) : null}

        {sectionsLoading ? (
          <p className="text-sm text-muted-foreground">Loading sections…</p>
        ) : !activeCampId ? (
          <p className="text-sm text-muted-foreground">
            Select a camp to manage sections.
          </p>
        ) : sections.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sections yet.</p>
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
                    {section.code ? `Code: ${section.code}` : 'No code'}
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
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={isSectionSaving}
                    onClick={() => void handleDeleteSection(section)}
                  >
                    Delete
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
