import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { confirm } from '@/components/confirm-dialog'
import {
  fieldClassName,
  selectClassName,
} from '@/components/forms/field-styles'
import { useDisabilityTypes, useNeeds } from '@/hooks/useLookups'
import type { useLookupMutations } from '@/hooks/useLookups'
import { translateMessage } from '@/lib/i18n'

type Mutations = ReturnType<typeof useLookupMutations>

interface DisabilityNeedsManagerProps {
  mutations: Mutations
}

export function DisabilityNeedsManager({
  mutations,
}: DisabilityNeedsManagerProps) {
  const { t } = useTranslation()
  const { disabilityTypes, isLoading: typesLoading } = useDisabilityTypes()
  const [selectedDisabilityTypeId, setSelectedDisabilityTypeId] = useState('')
  const activeDisabilityTypeId =
    selectedDisabilityTypeId || disabilityTypes[0]?.id || ''
  const { needs, isLoading: needsLoading } = useNeeds(
    activeDisabilityTypeId || undefined,
  )

  const [needName, setNeedName] = useState('')
  const [editingNeedId, setEditingNeedId] = useState<string | null>(null)
  const [editingNeedName, setEditingNeedName] = useState('')

  function toastLookupError(err: unknown) {
    const message =
      err instanceof Error ? err.message : 'common.errors.lookupOperation'
    toast.error(translateMessage(t, message))
  }

  async function handleDeleteNeed(id: string, name: string) {
    const ok = await confirm({
      title: t('common.confirmDeleteNamedTitle'),
      description: t('common.confirmDeleteNamedDescription', { name }),
      confirmLabel: t('common.delete'),
      variant: 'destructive',
      icon: 'trash',
    })
    if (!ok) return
    try {
      await mutations.deleteNeed(id)
      toast.success(t('common.toast.deleted'))
    } catch (err) {
      toastLookupError(err)
    }
  }

  return (
    <div className="space-y-6 text-start">
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div>
          <h2 className="text-sm font-medium">
            {t('settings.lookups.needsTitle')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t('settings.lookups.needsHint')}
          </p>
        </div>

        <label className="block max-w-sm space-y-1.5 text-sm">
          <span className="font-medium">
            {t('settings.lookups.disabilityType')}
          </span>
          <select
            className={selectClassName}
            value={activeDisabilityTypeId}
            onChange={(event) =>
              setSelectedDisabilityTypeId(event.target.value)
            }
            disabled={typesLoading}
          >
            <option value="">
              {t('settings.lookups.selectDisabilityType')}
            </option>
            {disabilityTypes.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap gap-2">
          <input
            className={`${fieldClassName} max-w-sm flex-1`}
            placeholder={t('settings.lookups.newNeed')}
            value={needName}
            disabled={!activeDisabilityTypeId}
            onChange={(event) => setNeedName(event.target.value)}
          />
          <Button
            type="button"
            disabled={
              mutations.isSaving || !needName.trim() || !activeDisabilityTypeId
            }
            onClick={() => {
              void mutations
                .createNeed(activeDisabilityTypeId, needName.trim())
                .then(() => {
                  setNeedName('')
                  toast.success(t('common.toast.created'))
                })
                .catch(toastLookupError)
            }}
          >
            {t('settings.lookups.addNeed')}
          </Button>
        </div>

        {needsLoading || typesLoading ? (
          <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : !activeDisabilityTypeId ? (
          <p className="text-sm text-muted-foreground">
            {t('settings.lookups.selectDisabilityTypeHint')}
          </p>
        ) : needs.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('settings.lookups.emptyNeeds')}
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {needs.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                {editingNeedId === row.id ? (
                  <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                    <input
                      className={`${fieldClassName} max-w-sm flex-1`}
                      value={editingNeedName}
                      onChange={(event) =>
                        setEditingNeedName(event.target.value)
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={mutations.isSaving || !editingNeedName.trim()}
                      onClick={() => {
                        void mutations
                          .updateNeed(row.id, editingNeedName.trim())
                          .then(() => {
                            setEditingNeedId(null)
                            setEditingNeedName('')
                            toast.success(t('common.toast.updated'))
                          })
                          .catch(toastLookupError)
                      }}
                    >
                      {t('common.save')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingNeedId(null)
                        setEditingNeedName('')
                      }}
                    >
                      {t('common.cancel')}
                    </Button>
                  </div>
                ) : (
                  <>
                    <span className="text-sm font-medium">{row.name}</span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingNeedId(row.id)
                          setEditingNeedName(row.name)
                        }}
                      >
                        {t('common.edit')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={mutations.isSaving}
                        onClick={() => void handleDeleteNeed(row.id, row.name)}
                      >
                        {t('common.delete')}
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
