import { create } from 'zustand'

export type ToolType = 
  | 'folder'
  | 'save'
  | 'upload'
  | 'rotate'
  | 'pan'
  | 'zoom'  
  | 'grid'
  | 'view'
  | 'settings'

interface ToolStore {
  activeTool: ToolType
  setActiveTool: (tool: ToolType) => void
  isPanMode: () => boolean
}

export const useToolStore = create<ToolStore>((set, get) => ({
  activeTool: 'rotate',
  
  setActiveTool: (tool) => {
    set({ activeTool: tool })
  },
  
  isPanMode: () => {
    return get().activeTool === 'pan'
  },
}))

