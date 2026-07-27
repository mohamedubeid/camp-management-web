import { Link, useNavigate } from 'react-router-dom'

import { useUiStore } from '@/app/store/ui-store'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { FamilyForm } from '@/features/families/components/FamilyForm'
import { toFamilyInput } from '@/features/families/lib/mappers'
import type { FamilyFormValues } from '@/features/families/schemas/family.schema'
import { ROUTES } from '@/constants/routes'
import { useFamilies } from '@/hooks/useFamilies'
import { useSections } from '@/hooks/useSections'

export function CreateFamilySheet() {
  const navigate = useNavigate()
  const open = useUiStore((state) => state.createFamilyOpen)
  const setCreateFamilyOpen = useUiStore((state) => state.setCreateFamilyOpen)
  const closeCreateFamily = useUiStore((state) => state.closeCreateFamily)
  const { sections } = useSections()
  const { createFamily, isSaving, error } = useFamilies()

  async function handleCreate(values: FamilyFormValues) {
    const family = await createFamily(toFamilyInput(values))
    closeCreateFamily()
    if (family) {
      navigate(ROUTES.familyDetail(family.id))
    }
  }

  return (
    <Sheet open={open} onOpenChange={setCreateFamilyOpen}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto sm:max-w-lg"
      >
        <SheetHeader className="border-b border-border">
          <SheetTitle>New family</SheetTitle>
          <SheetDescription>
            Register a family in a section, then add people from the family
            page.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 p-4">
          {sections.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Create a camp and section first, then add families.{' '}
              <Link
                to={ROUTES.settings}
                className="underline"
                onClick={closeCreateFamily}
              >
                Go to Settings
              </Link>
            </p>
          ) : (
            <>
              {error ? (
                <p className="text-sm text-destructive">{error}</p>
              ) : null}
              <FamilyForm
                key={open ? 'open' : 'closed'}
                submitLabel="Create family"
                showHeadSelect={false}
                isSaving={isSaving}
                onSubmit={handleCreate}
                onCancel={closeCreateFamily}
              />
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
