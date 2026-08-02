import { campService } from '@/services/camp.service'
import { familyService } from '@/services/family.service'
import { sectionService } from '@/services/section.service'
import type { HouseholdSaveInput } from '@/features/families/lib/household-mappers'
import type {
  FamilyRole,
  Gender,
  MaritalStatus,
} from '@/types/entities'

const FIRST_NAMES_MALE = [
  'أحمد',
  'محمد',
  'محمود',
  'خالد',
  'يوسف',
  'إبراهيم',
  'عمر',
  'سليم',
  'طارق',
  'رامي',
  'باسم',
  'نادر',
  'فادي',
  'حسن',
  'علي',
]

const FIRST_NAMES_FEMALE = [
  'فاطمة',
  'مريم',
  'سارة',
  'نور',
  'هدى',
  'ريم',
  'لينا',
  'دانا',
  'آية',
  'سمية',
  'نادية',
  'هبة',
  'جنى',
  'رغد',
  'إسراء',
]

const FATHER_NAMES = [
  'عبدالله',
  'سعيد',
  'كريم',
  'جمال',
  'عادل',
  'منير',
  'رياض',
  'أنور',
  'فتحي',
  'زياد',
]

const LAST_NAMES = [
  'الغزاوي',
  'الشوا',
  'الصوري',
  'النجار',
  'الحلو',
  'أبو جزر',
  'الرفاتي',
  'المصري',
  'دغمش',
  'الهلس',
  'العيسى',
  'أبو عودة',
]

function pick<T>(items: T[], index: number): T {
  return items[index % items.length]!
}

function nationalIdFor(index: number): string {
  return String(402000000 + index).padStart(9, '0')
}

function phoneFor(index: number, alternate = false): string {
  const prefix = alternate ? '056' : index % 2 === 0 ? '059' : '056'
  const body = String(1000000 + ((index * 37 + (alternate ? 91 : 0)) % 9000000)).padStart(
    7,
    '0',
  )
  return `${prefix}${body}`
}

function birthDateFor(ageYears: number, index: number): string {
  const year = new Date().getFullYear() - ageYears
  const month = String((index % 12) + 1).padStart(2, '0')
  const day = String((index % 27) + 1).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function emptyHealth() {
  return {
    diseaseIds: [] as string[],
    disabilityIds: [] as string[],
    specialConditions: [] as {
      specialConditionId: string
      notes: string | null
    }[],
  }
}

function buildMember(input: {
  index: number
  role: FamilyRole
  gender: Gender
  maritalStatus: MaritalStatus
  ageYears: number
  withNationalId: boolean
  lastName: string
  fatherName: string
}) {
  const firstName =
    input.gender === 'MALE'
      ? pick(FIRST_NAMES_MALE, input.index)
      : pick(FIRST_NAMES_FEMALE, input.index)

  return {
    person: {
      familyRole: input.role,
      nationalId: input.withNationalId ? nationalIdFor(input.index) : null,
      firstName,
      fatherName: input.fatherName,
      grandfatherName: pick(FATHER_NAMES, input.index + 3),
      lastName: input.lastName,
      gender: input.gender,
      birthDate: birthDateFor(input.ageYears, input.index),
      maritalStatus: input.maritalStatus,
      occupation: input.role === 'CHILD' ? null : pick(['معلم', 'تاجر', 'سائق', 'ربة منزل', 'موظف'], input.index),
      student: input.role === 'CHILD' && input.ageYears < 18,
      isPregnant: false,
      pregnancyMonth: null,
      isBreastfeeding: false,
      isDeceased: false,
      dateOfDeath: null,
      healthNotes: null,
      notes: null,
    },
    health: emptyHealth(),
  }
}

export type SeedFamiliesResult = {
  campsAdded: number
  sectionsAdded: number
  familiesAdded: number
  peopleAdded: number
}

/**
 * Creates demo camps/sections if missing, then appends fake households.
 * Safe for local UX testing of filters, table, and pagination.
 */
export async function seedDemoFamilies(
  familyCount = 60,
): Promise<SeedFamiliesResult> {
  const result: SeedFamiliesResult = {
    campsAdded: 0,
    sectionsAdded: 0,
    familiesAdded: 0,
    peopleAdded: 0,
  }

  let camps = await campService.list()
  if (camps.length === 0) {
    const camp = await campService.create({
      name: 'مخيم تجريبي',
      description: 'بيانات وهمية للاختبار',
      isActive: true,
    })
    result.campsAdded = 1
    camps = [camp]
  }

  let sections = await sectionService.list()
  if (sections.length === 0) {
    const campId = camps[0]!.id
    const created = await Promise.all([
      sectionService.create({ campId, name: 'القاطع أ', code: 'A', notes: null }),
      sectionService.create({ campId, name: 'القاطع ب', code: 'B', notes: null }),
      sectionService.create({ campId, name: 'القاطع ج', code: 'C', notes: null }),
    ])
    result.sectionsAdded = created.length
    sections = created
  }

  const existingFamilies = await familyService.list()
  const idOffset = existingFamilies.length * 10 + 1

  for (let i = 0; i < familyCount; i += 1) {
    const familyIndex = idOffset + i
    const section = pick(sections, i)
    const lastName = pick(LAST_NAMES, i)
    const fatherName = pick(FATHER_NAMES, i)

    let headRole: FamilyRole
    let headGender: Gender
    if (i % 8 === 0) {
      headRole = 'SINGLE_WOMAN'
      headGender = 'FEMALE'
    } else if (i % 5 === 0) {
      headRole = 'WIFE'
      headGender = 'FEMALE'
    } else {
      headRole = 'HUSBAND'
      headGender = 'MALE'
    }

    const headMarital: MaritalStatus =
      headRole === 'SINGLE_WOMAN'
        ? pick(['SINGLE', 'WIDOWED', 'DIVORCED'] as MaritalStatus[], i)
        : pick(['MARRIED', 'MARRIED', 'WIDOWED', 'DIVORCED'] as MaritalStatus[], i)

    const members = [
      buildMember({
        index: familyIndex,
        role: headRole,
        gender: headGender,
        maritalStatus: headMarital,
        ageYears: 28 + (i % 35),
        withNationalId: true,
        lastName,
        fatherName,
      }),
    ]

    if (headRole === 'HUSBAND') {
      members.push(
        buildMember({
          index: familyIndex + 1000,
          role: 'WIFE',
          gender: 'FEMALE',
          maritalStatus: 'MARRIED',
          ageYears: 24 + (i % 30),
          withNationalId: i % 2 === 0,
          lastName,
          fatherName: pick(FATHER_NAMES, i + 1),
        }),
      )
    }

    const childCount = i % 5
    for (let c = 0; c < childCount; c += 1) {
      const childGender: Gender = (i + c) % 2 === 0 ? 'MALE' : 'FEMALE'
      members.push(
        buildMember({
          index: familyIndex + 2000 + c,
          role: 'CHILD',
          gender: childGender,
          maritalStatus: 'SINGLE',
          ageYears: 3 + ((i + c) % 16),
          withNationalId: c === 0 && i % 3 === 0,
          lastName,
          fatherName: members[0]!.person.firstName,
        }),
      )
    }

    const input: HouseholdSaveInput = {
      sectionId: section.id,
      phone: phoneFor(familyIndex),
      alternatePhone: i % 3 === 0 ? phoneFor(familyIndex, true) : null,
      originalGovernorateId: null,
      originalCityId: null,
      originalAddressDetails: null,
      notes: i % 4 === 0 ? 'عائلة تجريبية للاختبار' : null,
      members,
    }

    await familyService.saveHousehold(input)
    result.familiesAdded += 1
    result.peopleAdded += members.length
  }

  return result
}
