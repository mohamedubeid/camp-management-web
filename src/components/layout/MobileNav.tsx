import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { useUiStore } from '@/app/store/ui-store'
import { isRtl } from '@/lib/i18n'
import { SidebarNav } from '@/components/layout/SidebarNav'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

/**
 * Mobile navigation drawer. Opens from the start edge (RTL-aware).
 */
export function MobileNav() {
  const { t } = useTranslation()
  const locale = useUiStore((state) => state.locale)
  const mobileNavOpen = useUiStore((state) => state.mobileNavOpen)
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen)
  const closeMobileNav = useUiStore((state) => state.closeMobileNav)

  const side = isRtl(locale) ? 'right' : 'left'

  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)')
    const onChange = () => {
      if (media.matches) closeMobileNav()
    }
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [closeMobileNav])

  return (
    <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
      <SheetContent
        side={side}
        showCloseButton
        className="w-[min(100%,18rem)] max-w-[85vw] gap-0 p-0 md:hidden"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>{t('header.toggleNav')}</SheetTitle>
          <SheetDescription>{t('common.appName')}</SheetDescription>
        </SheetHeader>
        <SidebarNav onNavigate={closeMobileNav} />
      </SheetContent>
    </Sheet>
  )
}
