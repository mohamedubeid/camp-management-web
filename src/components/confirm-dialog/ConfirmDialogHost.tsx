import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Archive,
  ArchiveRestore,
  TriangleAlert,
  Trash2,
  type LucideIcon,
} from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { cn } from '@/lib/utils'

export type ConfirmVariant = 'default' | 'destructive' | 'warning'

export type ConfirmOptions = {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: ConfirmVariant
  /** Visual cue; defaults from variant when omitted. */
  icon?: 'trash' | 'archive' | 'restore' | 'warning' | 'none'
}

type ConfirmRequest = ConfirmOptions & {
  resolve: (value: boolean) => void
}

type ConfirmHostSetter = (request: ConfirmRequest | null) => void

let hostSetter: ConfirmHostSetter | null = null

function registerConfirmHost(setter: ConfirmHostSetter) {
  hostSetter = setter
  return () => {
    if (hostSetter === setter) hostSetter = null
  }
}

/**
 * Opens an in-app confirmation dialog. Resolves `true` on confirm, `false` on cancel.
 */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (!hostSetter) {
      const message = [options.title, options.description]
        .filter(Boolean)
        .join('\n\n')
      resolve(window.confirm(message))
      return
    }
    hostSetter({ ...options, resolve })
  })
}

const VARIANT_STYLES: Record<
  ConfirmVariant,
  {
    icon: LucideIcon
    iconWrap: string
    actionVariant: 'default' | 'destructive'
  }
> = {
  default: {
    icon: TriangleAlert,
    iconWrap: 'bg-primary/10 text-primary',
    actionVariant: 'default',
  },
  warning: {
    icon: Archive,
    iconWrap: 'bg-amber-500/15 text-amber-800 dark:text-amber-200',
    actionVariant: 'default',
  },
  destructive: {
    icon: Trash2,
    iconWrap: 'bg-destructive/10 text-destructive',
    actionVariant: 'destructive',
  },
}

const ICON_MAP: Record<
  Exclude<NonNullable<ConfirmOptions['icon']>, 'none'>,
  LucideIcon
> = {
  trash: Trash2,
  archive: Archive,
  restore: ArchiveRestore,
  warning: TriangleAlert,
}

export function ConfirmDialogHost() {
  const { t } = useTranslation()
  const [request, setRequest] = useState<ConfirmRequest | null>(null)
  const requestRef = useRef<ConfirmRequest | null>(null)
  const confirmedRef = useRef(false)

  useEffect(() => registerConfirmHost(setRequest), [])

  useEffect(() => {
    requestRef.current = request
  }, [request])

  function settle(value: boolean) {
    const current = requestRef.current
    if (!current) return
    requestRef.current = null
    confirmedRef.current = false
    setRequest(null)
    current.resolve(value)
  }

  const variant = request?.variant ?? 'destructive'
  const styles = VARIANT_STYLES[variant]
  const iconKey = request?.icon
  let Icon: LucideIcon | null = styles.icon
  if (iconKey === 'none') Icon = null
  else if (iconKey) Icon = ICON_MAP[iconKey]

  return (
    <AlertDialog
      open={request != null}
      onOpenChange={(open) => {
        if (!open) settle(confirmedRef.current)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-start gap-3">
            {Icon ? (
              <span
                className={cn(
                  'mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl',
                  styles.iconWrap,
                )}
              >
                <Icon className="size-5" aria-hidden />
              </span>
            ) : null}
            <div className="min-w-0 space-y-1.5">
              <AlertDialogTitle>{request?.title}</AlertDialogTitle>
              {request?.description ? (
                <AlertDialogDescription>
                  {request.description}
                </AlertDialogDescription>
              ) : (
                <AlertDialogDescription className="sr-only">
                  {request?.title}
                </AlertDialogDescription>
              )}
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{request?.cancelLabel ?? t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant={styles.actionVariant}
            className={
              variant === 'warning'
                ? 'bg-amber-600 text-white hover:bg-amber-700 focus-visible:border-amber-600/40 focus-visible:ring-amber-600/20'
                : undefined
            }
            onClick={() => {
              confirmedRef.current = true
            }}
          >
            {request?.confirmLabel ?? t('common.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
