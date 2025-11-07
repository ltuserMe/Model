import { create } from 'zustand'

export type ViewMode = 'shaded' | 'wireframe'

interface ViewModeStore {
  viewMode: ViewMode
  setViewMode: (mode: ViewMode) => void
  toggleViewMode: () => void
}

export const useViewModeStore = create<ViewModeStore>((set) => ({
  viewMode: 'shaded',
  
  setViewMode: (mode) => {
    set({ viewMode: mode })
  },
  
  toggleViewMode: () => {
    set((state) => ({
      viewMode: state.viewMode === 'shaded' ? 'wireframe' : 'shaded',
    }))
  },
}))

