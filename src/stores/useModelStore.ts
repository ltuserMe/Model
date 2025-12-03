import { create } from 'zustand'
import { modelApi, type ModelInfo } from '@/services/api'

// export interface ModelItem {
//   id: string
//   modelPath: string // 模型文件的完整 URL
//   name: string
//   thumbnail?: string
//   description?: string
//   position?: [number, number, number] //机台模型的位置
//   rotation?: [number, number, number] //机台模型的旋转
//   status?: string //机台模型的状态
//   faultInfo?: {
//     code: string
//     message: string
//   }
// }
export interface ModelItem extends ModelInfo {
  modelPath: string
}

interface ModelState {
  models: ModelItem[]
  isLoading: boolean
  error: string | null
  currentModelId: string | null // 当前查看的模型 ID
}

interface ModelStore extends ModelState {
  // 从后端加载模型列表
  loadModels: (params?: { page?: number; pageSize?: number; search?: string }) => Promise<void>
  // 加载单个模型
  loadModel: (id: string) => Promise<void>
  // 设置当前模型
  setCurrentModel: (id: string | null) => void
  // 清除错误
  clearError: () => void
  // 重置状态
  reset: () => void
}

export const useModelStore = create<ModelStore>((set, get) => ({
  models: [],
  isLoading: false,
  error: null,
  currentModelId: null,

  loadModels: async params => {
    set({ isLoading: true, error: null })
    try {
      const response = await modelApi.getModels(params)
      const modelItems: ModelItem[] = response.models.map((model: ModelInfo) => ({
        id: model.id,
        modelPath: modelApi.getModelUrl(model.url), // 转换为完整 URL
        name: model.name,
        thumbnail: model.thumbnail ? modelApi.getModelUrl(model.thumbnail) : undefined,
        description: model.description,
        position: model.position,
        rotation: model.rotation,
        status: model.status,
        faultInfo: model.faultInfo,
      }))
      set({ models: modelItems, isLoading: false })
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || '加载模型列表失败'
      set({ error: errorMessage, isLoading: false })
      console.error('加载模型列表失败:', error)
    }
  },

  loadModel: async id => {
    set({ isLoading: true, error: null })
    try {
      const model = await modelApi.getModel(id)
      const modelItem: ModelItem = {
        id: model.id,
        modelPath: modelApi.getModelUrl(model.url),
        name: model.name,
        thumbnail: model.thumbnail ? modelApi.getModelUrl(model.thumbnail) : undefined,
        description: model.description,
        position: model.position,
        rotation: model.rotation,
        status: model.status,
        faultInfo: model.faultInfo,
      }

      // 如果模型不在列表中，添加到列表
      const state = get()
      const exists = state.models.some(m => m.id === model.id)
      if (!exists) {
        set({ models: [...state.models, modelItem] })
      }

      set({ currentModelId: id, isLoading: false })
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || '加载模型失败'
      set({ error: errorMessage, isLoading: false })
      console.error('加载模型失败:', error)
    }
  },

  setCurrentModel: id => {
    set({ currentModelId: id })
  },

  clearError: () => {
    set({ error: null })
  },

  reset: () => {
    set({
      models: [],
      isLoading: false,
      error: null,
      currentModelId: null,
    })
  },
}))
