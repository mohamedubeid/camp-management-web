import { NavLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ClipboardList,
  LayoutDashboard,
  Plus,
  Settings,
  Users,
  UserRound,
} from 'lucide-react'

import { useUiStore } from '@/app/store/ui-store'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'
import { useSections } from '@/hooks/useSections'
import { cn } from '@/lib/utils'

const navItems = [
  { to: ROUTES.dashboard, labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: ROUTES.families, labelKey: 'nav.families', icon: Users },
  { to: ROUTES.people, labelKey: 'nav.people', icon: UserRound },
  { to: ROUTES.reports, labelKey: 'nav.reports', icon: ClipboardList },
  { to: ROUTES.settings, labelKey: 'nav.settings', icon: Settings },
] as const

export function Sidebar() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const sidebarOpen = useUiStore((state) => state.sidebarOpen)
  const { sections } = useSections()

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-e border-border bg-sidebar text-sidebar-foreground transition-[width] duration-200',
        sidebarOpen ? 'w-56' : 'w-16',
      )}
    >
      <div className="flex h-14 items-center border-b border-sidebar-border px-4">
        <span
          className={cn(
            'truncate text-sm font-semibold tracking-tight',
            !sidebarOpen && 'sr-only',
          )}
        >
          {t('common.appName')}
        </span>
        {!sidebarOpen && (
          <span className="mx-auto text-xs font-semibold">
            {t('common.appNameShort')}
          </span>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-2">
        {navItems.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground',
              )
            }
          >
            <Icon className="size-4 shrink-0" />
            <span className={cn(!sidebarOpen && 'sr-only')}>{t(labelKey)}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-2">
        <Button
          type="button"
          variant="outline"
          size={sidebarOpen ? 'default' : 'icon'}
          className={cn(
            'w-full',
            sidebarOpen ? 'justify-start gap-3 px-3' : 'mx-auto',
          )}
          disabled={sections.length === 0}
          title={
            sections.length === 0
              ? t('nav.newFamilyDisabled')
              : t('nav.newFamily')
          }
          onClick={() => navigate(ROUTES.familyNew)}
        >
          <Plus className="size-4 shrink-0" />
          <span className={cn(!sidebarOpen && 'sr-only')}>
            {t('nav.newFamily')}
          </span>
        </Button>
      </div>
    </aside>
  )
}
