import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useState } from 'react'

import type { PersonInput } from '@/repositories/person.repository'
import { personService } from '@/services/person.service'
import type { Person } from '@/types/entities'

export function usePeople(familyId?: string) {
  const peopleQuery = useLiveQuery(
    () =>
      familyId ? personService.listByFamily(familyId) : personService.list(),
    [familyId],
  )
  const people = peopleQuery ?? []
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const createPerson = useCallback(
    async (input: PersonInput, setAsHead = false) => {
      setIsSaving(true)
      setError(null)
      try {
        if (setAsHead) {
          await personService.createAndMaybeSetHead(input, true)
          return
        }
        return await personService.create(input)
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'common.errors.createPerson'
        setError(message)
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [],
  )

  const updatePerson = useCallback(
    async (id: string, patch: Partial<PersonInput>) => {
      setIsSaving(true)
      setError(null)
      try {
        return await personService.update(id, patch)
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'common.errors.updatePerson'
        setError(message)
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [],
  )

  const deletePerson = useCallback(async (id: string) => {
    setIsSaving(true)
    setError(null)
    try {
      await personService.softDelete(id)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.deletePerson'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    people,
    isLoading: peopleQuery === undefined,
    error,
    isSaving,
    createPerson,
    updatePerson,
    deletePerson,
  }
}

/** Non-deleted people including members of archived families. */
export function useAllActivePeople() {
  const peopleQuery = useLiveQuery(() => personService.listAllActive(), [])
  return {
    people: peopleQuery ?? [],
    isLoading: peopleQuery === undefined,
  }
}

export function usePerson(personId: string | undefined) {
  const personQuery = useLiveQuery(async (): Promise<Person | null> => {
    if (!personId) return null
    const found = await personService.getById(personId)
    return found ?? null
  }, [personId])

  return {
    person: personQuery ?? undefined,
    isLoading: personId != null && personQuery === undefined,
    notFound: personId != null && personQuery === null,
  }
}
