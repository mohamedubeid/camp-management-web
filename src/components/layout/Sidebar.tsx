import { useUiStore } from '@/app/store/ui-store'
import { SidebarNav } from '@/components/layout/SidebarNav'
import { cn } from '@/lib/utils'

/**
 * Desktop / tablet fixed sidebar. Hidden below `md`; mobile uses the drawer.
 */
export function Sidebar() {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen)

  return (
    <aside
      className={cn(
        'hidden h-full shrink-0 flex-col border-e border-sidebar-border transition-[width] duration-200 ease-out md:flex',
        sidebarOpen ? 'w-60' : 'w-[4.25rem]',
      )}
    >
      <SidebarNav collapsed={!sidebarOpen} />
    </aside>
  )
}
