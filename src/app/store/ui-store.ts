import { create } from 'zustand'

interface UiState {
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  createFamilyOpen: boolean
  openCreateFamily: () => void
  closeCreateFamily: () => void
  setCreateFamilyOpen: (open: boolean) => void
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  createFamilyOpen: false,
  openCreateFamily: () => set({ createFamilyOpen: true }),
  closeCreateFamily: () => set({ createFamilyOpen: false }),
  setCreateFamilyOpen: (open) => set({ createFamilyOpen: open }),
}))
