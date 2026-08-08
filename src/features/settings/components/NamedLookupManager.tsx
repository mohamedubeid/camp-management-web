import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { confirm } from '@/components/confirm-dialog'
import { fieldClassName } from '@/components/forms/field-styles'
import { translateMessage } from '@/lib/i18n'

interface NamedItem {
  id: string
  name: string
}

interface NamedLookupManagerProps {
  title: string
  description?: string
  namePlaceholder?: string
  items: NamedItem[]
  isLoading?: boolean
  isSaving?: boolean
  onCreate: (name: string) => Promise<unknown>
  onUpdate: (id: string, name: string) => Promise<unknown>
  onDelete: (id: string) => Promise<unknown>
}

export function NamedLookupManager({
  title,
  description,
  namePlaceholder,
  items,
  isLoading = false,
  isSaving = false,
  onCreate,
  onUpdate,
  onDelete,
}: NamedLookupManagerProps) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')

  function toastLookupError(err: unknown) {
    const message =
      err instanceof Error ? err.message : 'common.errors.lookupOperation'
    toast.error(translateMessage(t, message))
  }

  async function handleCreate() {
    const trimmed = name.trim()
    if (!trimmed) return
    try {
      await onCreate(trimmed)
      setName('')
      toast.success(t('common.toast.created'))
    } catch (err) {
      toastLookupError(err)
    }
  }

  async function handleSaveEdit() {
    if (!editingId) return
    const trimmed = editingName.trim()
    if (!trimmed) return
    try {
      await onUpdate(editingId, trimmed)
      setEditingId(null)
      setEditingName('')
      toast.success(t('common.toast.updated'))
    } catch (err) {
      toastLookupError(err)
    }
  }

  async function handleDelete(item: NamedItem) {
    const ok = await confirm({
      title: t('common.confirmDeleteNamedTitle'),
      description: t('common.confirmDeleteNamedDescription', {
        name: item.name,
      }),
      confirmLabel: t('common.delete'),
      variant: 'destructive',
      icon: 'trash',
    })
    if (!ok) return
    try {
      await onDelete(item.id)
      toast.success(t('common.toast.deleted'))
    } catch (err) {
      toastLookupError(err)
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4 text-start shadow-xs">
      <div>
        <h2 className="text-sm font-medium">{title}</h2>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          className={`${fieldClassName} max-w-sm flex-1`}
          placeholder={namePlaceholder ?? t('settings.lookups.newNamePlaceholder')}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button
          type="button"
          disabled={isSaving || !name.trim()}
          onClick={() => void handleCreate()}
        >
          {t('common.add')}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('settings.lookups.empty')}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
            >
              {editingId === item.id ? (
                <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                  <input
                    className={`${fieldClassName} max-w-sm flex-1`}
                    value={editingName}
                    onChange={(event) => setEditingName(event.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={isSaving}
                    onClick={() => void handleSaveEdit()}
                  >
                    {t('common.save')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingId(null)}
                  >
                    {t('common.cancel')}
                  </Button>
                </div>
              ) : (
                <>
                  <span className="text-sm font-medium">{item.name}</span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingId(item.id)
                        setEditingName(item.name)
                      }}
                    >
                      {t('common.edit')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={isSaving}
                      onClick={() => void handleDelete(item)}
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
  )
}
