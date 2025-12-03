import { ModelInfo, ModelListResponse } from './api'

// Mock 模型数据
// 使用本地 public 文件夹下的模型文件
// 在 Vite 中，public 文件夹下的文件可以通过根路径直接访问
const mockModels: ModelInfo[] = [
  {
    id: '1',
    name: '测试模型 1',
    url: '/test2.gltf',
    thumbnail: '/test2.gltf',
    description: '这是一个本地测试3D模型，用于演示模型加载功能',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    position:[-30, 0, -15],
    rotation: [0, Math.PI, 0],
    status: 'error',
    faultInfo: {
      faultTime: '2024-01-01T00:00:00Z',
      faultType: 'E101',
      faultDescription: '主轴过载',
      faultSolution: '重启主轴',
      faultStatus: '故障',
      faultSeverity: '严重',
      faultPriority: '高',
    },

  },
  {
    id: '2',
    name: 'Poimandres 模型',
    url: '/test2.gltf',
    thumbnail: '/test2.gltf',
    description: 'Poimandres 3D模型示例',
    createdAt: '2024-01-02T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
    position: [-24, 0, -15],
    rotation: [0, Math.PI, 0], 
    status: 'error',
    faultInfo: {
      faultTime: '2024-01-02T00:00:00Z',
      faultType: 'E102',
      faultDescription: '主轴过载',
      faultSolution: '重启主轴',
      faultStatus: '故障',
      faultSeverity: '严重',
      faultPriority: '高',
  },
},
  {
    id: '3',
    name: '测试模型 2',
    url: '/test2.gltf',
    thumbnail: '/test2.gltf',
    description: '另一个测试模型实例',
    createdAt: '2024-01-03T00:00:00Z',
    updatedAt: '2024-01-03T00:00:00Z',
    position: [-18, 0, -15],
    rotation: [0, Math.PI, 0], 
    status: 'success',
    faultInfo: {
      faultTime: '2024-01-03T00:00:00Z',
      faultType: 'E103',
      faultDescription: '正常',
      faultSolution: '正常',
      faultStatus: '正常',
      faultSeverity: '正常',
      faultPriority: '正常',
    },
  },
  // {
  //   id: '4',
  //   name: '测试模型 2',
  //   url: '/test2.gltf',
  //   thumbnail: '/test2.gltf',
  //   description: '另一个测试模型实例',
  //   createdAt: '2024-01-03T00:00:00Z',
  //   updatedAt: '2024-01-03T00:00:00Z',
  //   position: [5, 2, 0], // 右侧第三个机台
  // },
]

// 模拟网络延迟
// const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Mock API 实现
export const mockModelApi = {
  // 获取模型列表
  getModels: async (params?: {
    page?: number
    pageSize?: number
    search?: string
  }): Promise<ModelListResponse> => {
    // 模拟网络延迟
    // await delay(800)

    let filteredModels = [...mockModels]

    // 支持搜索
    if (params?.search) {
      const searchLower = params.search.toLowerCase()
      filteredModels = filteredModels.filter(
        model =>
          model.name.toLowerCase().includes(searchLower) ||
          model.description?.toLowerCase().includes(searchLower)
      )
    }

    // 支持分页
    const page = params?.page || 1
    const pageSize = params?.pageSize || 10
    const start = (page - 1) * pageSize
    const end = start + pageSize
    const paginatedModels = filteredModels.slice(start, end)

    return {
      models: paginatedModels,
      total: filteredModels.length,
      page,
      pageSize,
    }
  },

  // 获取单个模型信息
  getModel: async (id: string): Promise<ModelInfo> => {
    // 模拟网络延迟
    await delay(500)

    const model = mockModels.find(m => m.id === id)
    if (!model) {
      throw new Error(`模型 ${id} 不存在`)
    }
    return model
  },

  // 获取模型文件的完整 URL（mock模式下直接返回原URL）
  getModelUrl: (modelUrl: string): string => {
    return modelUrl
  },
}
