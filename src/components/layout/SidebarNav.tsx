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

type SidebarNavProps = {
  /** Icon-only mode (desktop collapsed). Mobile drawer always expanded. */
  collapsed?: boolean
  /** Called after a nav link is selected (close mobile drawer). */
  onNavigate?: () => void
  className?: string
}

/**
 * Shared navigation content for desktop sidebar and mobile drawer.
 */
export function SidebarNav({
  collapsed = false,
  onNavigate,
  className,
}: SidebarNavProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const logout = useAuthStore((state) => state.logout)
  const settingsActive = location.pathname.startsWith(ROUTES.settings)
  const showLabels = !collapsed

  return (
    <div
      className={cn(
        'flex h-full flex-col bg-sidebar text-sidebar-foreground',
        className,
      )}
    >
      <div
        className={cn(
          'flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3',
          collapsed && 'justify-center px-2',
        )}
      >
        <BrandLogo size="sm" className={cn(collapsed && 'size-9')} />
        <div className={cn('min-w-0', !showLabels && 'sr-only')}>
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
            title={!showLabels ? t(labelKey) : undefined}
            onClick={onNavigate}
            className={({ isActive }) => navItemClassName(isActive, collapsed)}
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
                <span className={cn('truncate', !showLabels && 'sr-only')}>
                  {t(labelKey)}
                </span>
              </>
            )}
          </NavLink>
        ))}

        <div className="mt-1 space-y-0.5 border-t border-sidebar-border pt-2">
          <NavLink
            to={ROUTES.settingsTab(DEFAULT_SETTINGS_TAB)}
            title={!showLabels ? t('nav.settings') : undefined}
            onClick={onNavigate}
            className={({ isActive }) =>
              showLabels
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
            <span className={cn('truncate', !showLabels && 'sr-only')}>
              {t('nav.settings')}
            </span>
          </NavLink>

          {showLabels ? (
            <div className="ms-3 space-y-0.5 border-s border-sidebar-border ps-2">
              {SETTINGS_TABS.map((tab) => (
                <NavLink
                  key={tab}
                  to={ROUTES.settingsTab(tab)}
                  onClick={onNavigate}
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
          size={showLabels ? 'default' : 'icon'}
          className={cn(
            'w-full text-muted-foreground hover:text-foreground',
            showLabels ? 'justify-start gap-3 px-2.5' : 'mx-auto',
          )}
          title={t('header.logOut')}
          onClick={() => {
            onNavigate?.()
            void logout()
          }}
        >
          <LogOut className="size-4 shrink-0" strokeWidth={1.75} />
          <span className={cn(!showLabels && 'sr-only')}>
            {t('header.logOut')}
          </span>
        </Button>
      </div>
    </div>
  )
}
