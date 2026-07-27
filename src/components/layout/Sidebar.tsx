import { NavLink } from 'react-router-dom'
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
  { to: ROUTES.dashboard, label: 'Dashboard', icon: LayoutDashboard },
  { to: ROUTES.families, label: 'Families', icon: Users },
  { to: ROUTES.people, label: 'People', icon: UserRound },
  { to: ROUTES.reports, label: 'Reports', icon: ClipboardList },
  { to: ROUTES.settings, label: 'Settings', icon: Settings },
] as const

export function Sidebar() {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen)
  const openCreateFamily = useUiStore((state) => state.openCreateFamily)
  const { sections } = useSections()

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-[width] duration-200',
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
          Camp Management
        </span>
        {!sidebarOpen && (
          <span className="mx-auto text-xs font-semibold">CM</span>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-2">
        {navItems.map(({ to, label, icon: Icon }) => (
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
            <span className={cn(!sidebarOpen && 'sr-only')}>{label}</span>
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
              ? 'Create a camp and section in Settings first'
              : 'New family'
          }
          onClick={openCreateFamily}
        >
          <Plus className="size-4 shrink-0" />
          <span className={cn(!sidebarOpen && 'sr-only')}>New family</span>
        </Button>
      </div>
    </aside>
  )
}
