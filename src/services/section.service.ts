import { familyRepository } from '@/repositories/family.repository'
import {
  sectionRepository,
  type SectionInput,
} from '@/repositories/section.repository'

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

function namesEqual(a: string, b: string): boolean {
  return normalizeText(a) === normalizeText(b)
}

function codesEqual(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = (a ?? '').trim()
  const right = (b ?? '').trim()
  if (!left || !right) return false
  return left.toLowerCase() === right.toLowerCase()
}

export const sectionService = {
  list: () => sectionRepository.listActive(),
  listByCamp: (campId: string) => sectionRepository.listByCamp(campId),
  getById: (id: string) => sectionRepository.getById(id),

  async create(input: SectionInput) {
    const name = normalizeText(input.name)
    if (!name) {
      throw new Error('settings.sections.nameRequired')
    }
    const code = input.code?.trim() ? input.code.trim() : null

    const siblings = await sectionRepository.listByCamp(input.campId)
    if (siblings.some((row) => namesEqual(row.name, name))) {
      throw new Error('settings.sections.duplicateName')
    }
    if (code && siblings.some((row) => codesEqual(row.code, code))) {
      throw new Error('settings.sections.duplicateCode')
    }

    return sectionRepository.create({
      ...input,
      name,
      code,
      notes: input.notes?.trim() ? input.notes.trim() : null,
    })
  },

  async update(id: string, patch: Partial<SectionInput>) {
    const existing = await sectionRepository.getById(id)
    if (!existing || existing.deletedAt) {
      throw new Error('Section not found')
    }

    const campId = patch.campId ?? existing.campId
    const name =
      patch.name !== undefined ? normalizeText(patch.name) : existing.name
    if (!name) {
      throw new Error('settings.sections.nameRequired')
    }

    const code =
      patch.code !== undefined
        ? patch.code?.trim()
          ? patch.code.trim()
          : null
        : existing.code

    const siblings = await sectionRepository.listByCamp(campId)
    if (siblings.some((row) => row.id !== id && namesEqual(row.name, name))) {
      throw new Error('settings.sections.duplicateName')
    }
    if (
      code &&
      siblings.some((row) => row.id !== id && codesEqual(row.code, code))
    ) {
      throw new Error('settings.sections.duplicateCode')
    }

    return sectionRepository.update(id, {
      ...patch,
      name,
      code,
      notes:
        patch.notes !== undefined
          ? patch.notes?.trim()
            ? patch.notes.trim()
            : null
          : undefined,
    })
  },

  /** Hard delete. Blocked while the section still has families. */
  async softDelete(id: string): Promise<void> {
    const families = await familyRepository.listBySection(id)
    if (families.length > 0) {
      throw new Error('settings.sections.deleteHasFamilies')
    }
    await sectionRepository.softDelete(id)
  },
}
