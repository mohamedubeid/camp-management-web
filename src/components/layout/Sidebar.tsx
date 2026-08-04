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
import { BrandLogo } from '@/components/common/BrandLogo'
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

function navItemClassName(isActive: boolean, collapsed: boolean) {
  return cn(
    'group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
    collapsed && 'justify-center px-0',
    isActive
      ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
      : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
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
        'flex h-full shrink-0 flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out',
        sidebarOpen ? 'w-60' : 'w-[4.25rem]',
      )}
    >
      <div
        className={cn(
          'flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3',
          !sidebarOpen && 'justify-center px-2',
        )}
      >
        <BrandLogo size="sm" className={cn(!sidebarOpen && 'size-9')} />
        <div className={cn('min-w-0', !sidebarOpen && 'sr-only')}>
          <p className="truncate text-sm font-semibold tracking-tight">
            {t('common.appName')}
          </p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
        {navItems.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            title={!sidebarOpen ? t(labelKey) : undefined}
            className={({ isActive }) =>
              navItemClassName(isActive, !sidebarOpen)
            }
          >
            {({ isActive }) => (
              <>
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-y-1.5 start-0 w-[3px] rounded-full bg-primary transition-opacity',
                    isActive ? 'opacity-100' : 'opacity-0',
                  )}
                />
                <Icon
                  className={cn(
                    'size-4 shrink-0',
                    isActive ? 'text-primary' : 'text-current',
                  )}
                  strokeWidth={1.75}
                />
                <span className={cn('truncate', !sidebarOpen && 'sr-only')}>
                  {t(labelKey)}
                </span>
              </>
            )}
          </NavLink>
        ))}

        <div className="mt-1 space-y-0.5 border-t border-sidebar-border pt-2">
          <NavLink
            to={ROUTES.settingsTab(DEFAULT_SETTINGS_TAB)}
            title={!sidebarOpen ? t('nav.settings') : undefined}
            className={({ isActive }) =>
              sidebarOpen
                ? cn(
                    'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
                    settingsActive
                      ? 'font-medium text-sidebar-foreground'
                      : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                  )
                : navItemClassName(isActive || settingsActive, true)
            }
          >
            <Settings
              className={cn(
                'size-4 shrink-0',
                settingsActive ? 'text-primary' : 'text-current',
              )}
              strokeWidth={1.75}
            />
            <span className={cn('truncate', !sidebarOpen && 'sr-only')}>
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
                      'relative flex items-center rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                      isActive
                        ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                        : 'text-sidebar-foreground/65 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        aria-hidden
                        className={cn(
                          'absolute inset-y-1 start-0 w-[3px] rounded-full bg-primary transition-opacity',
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
          variant="ghost"
          size={sidebarOpen ? 'default' : 'icon'}
          className={cn(
            'w-full text-muted-foreground hover:text-foreground',
            sidebarOpen ? 'justify-start gap-3 px-2.5' : 'mx-auto',
          )}
          title={t('header.logOut')}
          onClick={() => void logout()}
        >
          <LogOut className="size-4 shrink-0" strokeWidth={1.75} />
          <span className={cn(!sidebarOpen && 'sr-only')}>
            {t('header.logOut')}
          </span>
        </Button>
      </div>
    </aside>
  )
}
