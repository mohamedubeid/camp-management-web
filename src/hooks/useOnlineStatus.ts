import { useEffect } from 'react'

import { useAppStore } from '@/app/store/app-store'

export function useOnlineStatus(): boolean {
  const isOnline = useAppStore((state) => state.isOnline)
  const setOnline = useAppStore((state) => state.setOnline)

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    setOnline(navigator.onLine)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [setOnline])

  return isOnline
}
