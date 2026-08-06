import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useState } from 'react'

import type { SectionInput } from '@/repositories/section.repository'
import { sectionService } from '@/services/section.service'

export function useSections(campId?: string) {
  const sectionsQuery = useLiveQuery(
    () => (campId ? sectionService.listByCamp(campId) : sectionService.list()),
    [campId],
  )
  const sections = sectionsQuery ?? []

  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const createSection = useCallback(async (input: SectionInput) => {
    setIsSaving(true)
    setError(null)
    try {
      return await sectionService.create(input)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.createSection'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  const updateSection = useCallback(
    async (id: string, patch: Partial<SectionInput>) => {
      setIsSaving(true)
      setError(null)
      try {
        return await sectionService.update(id, patch)
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'common.errors.updateSection'
        setError(message)
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [],
  )

  const deleteSection = useCallback(async (id: string) => {
    setIsSaving(true)
    setError(null)
    try {
      await sectionService.softDelete(id)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.deleteSection'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    sections,
    isLoading: sectionsQuery === undefined,
    error,
    isSaving,
    createSection,
    updateSection,
    deleteSection,
  }
}
