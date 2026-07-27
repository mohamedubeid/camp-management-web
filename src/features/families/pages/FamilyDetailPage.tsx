import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { FamilyForm } from '@/features/families/components/FamilyForm'
import {
  toFamilyInput,
  toPersonInput,
} from '@/features/families/lib/mappers'
import type { FamilyFormValues } from '@/features/families/schemas/family.schema'
import { PersonForm } from '@/features/people/components/PersonForm'
import { PersonHealthPanel } from '@/features/people/components/PersonHealthPanel'
import type { PersonFormValues } from '@/features/people/schemas/person.schema'
import {
  FAMILY_ROLE_OPTIONS,
  personDisplayName,
} from '@/constants/demographics'
import { useFamily, useFamilies } from '@/hooks/useFamilies'
import { usePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
import { useCamps } from '@/hooks/useCamps'
import { ROUTES } from '@/constants/routes'
import type { Person } from '@/types/entities'
import { cn } from '@/lib/utils'

export function FamilyDetailPage() {
  const navigate = useNavigate()
  const { familyId } = useParams<{ familyId: string }>()
  const { family, isLoading, notFound } = useFamily(familyId)
  const {
    updateFamily,
    deleteFamily,
    setHeadPerson,
    isSaving: isFamilySaving,
    error: familyError,
  } = useFamilies()
  const {
    people,
    isLoading: peopleLoading,
    isSaving: isPersonSaving,
    error: peopleError,
    createPerson,
    updatePerson,
    deletePerson,
  } = usePeople(familyId)
  const { sections } = useSections()
  const { camps } = useCamps()

  const [showPersonCreate, setShowPersonCreate] = useState(false)
  const [editingPerson, setEditingPerson] = useState<Person | null>(null)
  const [healthPerson, setHealthPerson] = useState<Person | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  if (!familyId) {
    return <Navigate to={ROUTES.families} replace />
  }

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading family…</p>
  }

  if (notFound || !family) {
    return (
      <div className="space-y-3 text-left">
        <p className="text-sm text-muted-foreground">Family not found.</p>
        <Button asChild type="button" variant="outline" size="sm">
          <Link to={ROUTES.families}>Back to families</Link>
        </Button>
      </div>
    )
  }

  const currentFamily = family
  const section = sections.find((row) => row.id === currentFamily.sectionId)
  const camp = camps.find((row) => row.id === section?.campId)
  const head = people.find((person) => person.id === currentFamily.headPersonId)

  async function handleUpdateFamily(values: FamilyFormValues) {
    await updateFamily(currentFamily.id, toFamilyInput(values))
    setMessage('Family saved locally.')
  }

  async function handleDeleteFamily() {
    const confirmed = window.confirm('Soft-delete this family?')
    if (!confirmed) return
    await deleteFamily(currentFamily.id)
    navigate(ROUTES.families)
  }

  async function handleCreatePerson(values: PersonFormValues) {
    await createPerson(
      toPersonInput(currentFamily.id, values),
      Boolean(values.setAsHead),
    )
    setShowPersonCreate(false)
    setMessage('Person added locally.')
  }

  async function handleUpdatePerson(values: PersonFormValues) {
    if (!editingPerson) return
    await updatePerson(editingPerson.id, toPersonInput(currentFamily.id, values))
    setEditingPerson(null)
    setMessage('Person updated locally.')
  }

  async function handleDeletePerson(person: Person) {
    const confirmed = window.confirm(
      `Soft-delete ${personDisplayName(person)}?`,
    )
    if (!confirmed) return
    await deletePerson(person.id)
  }

  async function handleSetHead(personId: string) {
    await setHeadPerson(currentFamily.id, personId)
    setMessage('Head of household updated.')
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 text-left">
      <div className="space-y-3">
        <Button asChild type="button" variant="ghost" size="sm">
          <Link to={ROUTES.families}>
            <ArrowLeft data-icon="inline-start" />
            Families
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Family · {section?.name ?? 'Section'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {camp?.name ?? 'Camp'}
            {head ? ` · Head: ${personDisplayName(head)}` : ' · Head not set'}
          </p>
        </div>
      </div>

      {(familyError || peopleError) && (
        <p className="text-sm text-destructive">
          {familyError ?? peopleError}
        </p>
      )}
      {message ? (
        <p className="text-sm text-emerald-700 dark:text-emerald-400">{message}</p>
      ) : null}

      <section className="space-y-4 rounded-xl border border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium">Family details</h2>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isFamilySaving}
            onClick={() => void handleDeleteFamily()}
          >
            Delete family
          </Button>
        </div>
        <FamilyForm
          key={currentFamily.id + currentFamily.updatedAt}
          initial={currentFamily}
          members={people}
          isSaving={isFamilySaving}
          onSubmit={handleUpdateFamily}
        />
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">People</h2>
            <p className="text-sm text-muted-foreground">
              Register members and choose the head of household.
            </p>
          </div>
          {!showPersonCreate && !editingPerson ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setShowPersonCreate(true)}
            >
              <Plus data-icon="inline-start" />
              Add person
            </Button>
          ) : null}
        </div>

        {showPersonCreate ? (
          <div className="rounded-xl border border-border p-4">
            <h3 className="mb-4 text-sm font-medium">New person</h3>
            <PersonForm
              submitLabel="Create person"
              allowSetAsHead
              isSaving={isPersonSaving}
              onSubmit={handleCreatePerson}
              onCancel={() => setShowPersonCreate(false)}
            />
          </div>
        ) : null}

        {editingPerson ? (
          <div className="rounded-xl border border-border p-4">
            <h3 className="mb-4 text-sm font-medium">
              Edit — {personDisplayName(editingPerson)}
            </h3>
            <PersonForm
              key={editingPerson.id}
              initial={editingPerson}
              isSaving={isPersonSaving}
              onSubmit={handleUpdatePerson}
              onCancel={() => setEditingPerson(null)}
            />
          </div>
        ) : null}

        {healthPerson ? (
          <PersonHealthPanel
            key={healthPerson.id}
            person={healthPerson}
            onClose={() => setHealthPerson(null)}
          />
        ) : null}

        {peopleLoading ? (
          <p className="text-sm text-muted-foreground">Loading people…</p>
        ) : people.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-6 py-8 text-center text-sm text-muted-foreground">
            No people in this family yet.
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {people.map((person) => {
              const roleLabel =
                FAMILY_ROLE_OPTIONS.find(
                  (option) => option.value === person.familyRole,
                )?.label ?? person.familyRole
              const isHead = currentFamily.headPersonId === person.id

              return (
                <li
                  key={person.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-medium">
                      {personDisplayName(person)}
                      {isHead ? (
                        <span className="ml-2 inline-flex rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          Head
                        </span>
                      ) : null}
                      {person.isDeceased ? (
                        <span className="ml-2 inline-flex rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          Deceased
                        </span>
                      ) : null}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {roleLabel} · {person.gender}
                      {person.nationalId ? ` · ID ${person.nationalId}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!isHead ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isFamilySaving}
                        onClick={() => void handleSetHead(person.id)}
                      >
                        Set as head
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowPersonCreate(false)
                        setEditingPerson(null)
                        setHealthPerson(person)
                      }}
                    >
                      Health
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowPersonCreate(false)
                        setHealthPerson(null)
                        setEditingPerson(person)
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={isPersonSaving}
                      className={cn(person.isDeceased && 'opacity-80')}
                      onClick={() => void handleDeletePerson(person)}
                    >
                      Delete
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
