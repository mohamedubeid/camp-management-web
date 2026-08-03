import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Archive,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  PackageOpen,
  Settings,
  Users,
  UserRound,
} from 'lucide-react'

import { useAuthStore } from '@/app/store/auth-store'
import { useUiStore } from '@/app/store/ui-store'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'
import {
  DEFAULT_SETTINGS_TAB,
  SETTINGS_TABS,
  SETTINGS_TAB_LABEL_KEYS,
} from '@/features/settings/constants'
import { cn } from '@/lib/utils'

const navItems = [
  { to: ROUTES.dashboard, labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: ROUTES.families, labelKey: 'nav.families', icon: Users },
  { to: ROUTES.people, labelKey: 'nav.people', icon: UserRound },
  { to: ROUTES.reports, labelKey: 'nav.reports', icon: ClipboardList },
  {
    to: ROUTES.aid,
    labelKey: 'nav.aidDistributions',
    icon: PackageOpen,
  },
  { to: ROUTES.archive, labelKey: 'nav.archive', icon: Archive },
] as const

function navItemClassName(isActive: boolean) {
  return cn(
    'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
    isActive
      ? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground shadow-sm'
      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground',
  )
}

export function Sidebar() {
  const { t } = useTranslation()
  const location = useLocation()
  const sidebarOpen = useUiStore((state) => state.sidebarOpen)
  const logout = useAuthStore((state) => state.logout)
  const settingsActive = location.pathname.startsWith(ROUTES.settings)

  return (
    <aside
      className={cn(
        'flex h-full shrink-0 flex-col border-e border-border bg-sidebar text-sidebar-foreground transition-[width] duration-200',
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

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-2">
        {navItems.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => navItemClassName(isActive)}
          >
            {({ isActive }) => (
              <>
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-y-1 start-0 w-1 rounded-full bg-sidebar-primary-foreground/80 transition-opacity',
                    isActive ? 'opacity-100' : 'opacity-0',
                  )}
                />
                <Icon className="size-4 shrink-0" />
                <span className={cn(!sidebarOpen && 'sr-only')}>
                  {t(labelKey)}
                </span>
              </>
            )}
          </NavLink>
        ))}

        <div className="space-y-1">
          <NavLink
            to={ROUTES.settingsTab(DEFAULT_SETTINGS_TAB)}
            className={({ isActive }) =>
              sidebarOpen
                ? cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    settingsActive
                      ? 'text-sidebar-foreground'
                      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground',
                  )
                : navItemClassName(isActive || settingsActive)
            }
          >
            <Settings className="size-4 shrink-0" />
            <span className={cn(!sidebarOpen && 'sr-only')}>
              {t('nav.settings')}
            </span>
          </NavLink>

          {sidebarOpen ? (
            <div className="ms-3 space-y-0.5 border-s border-sidebar-border ps-2">
              {SETTINGS_TABS.map((tab) => (
                <NavLink
                  key={tab}
                  to={ROUTES.settingsTab(tab)}
                  className={({ isActive }) =>
                    cn(
                      'relative flex items-center rounded-lg px-2.5 py-1.5 text-sm transition-colors',
                      isActive
                        ? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground shadow-sm'
                        : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        aria-hidden
                        className={cn(
                          'absolute inset-y-1 start-0 w-1 rounded-full bg-sidebar-primary-foreground/80 transition-opacity',
                          isActive ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <span className="truncate">
                        {t(SETTINGS_TAB_LABEL_KEYS[tab])}
                      </span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ) : null}
        </div>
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
          title={t('header.logOut')}
          onClick={() => void logout()}
        >
          <LogOut className="size-4 shrink-0" />
          <span className={cn(!sidebarOpen && 'sr-only')}>
            {t('header.logOut')}
          </span>
        </Button>
      </div>
    </aside>
  )
}
