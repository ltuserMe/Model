import axios from 'axios'
import { mockModelApi } from './mockData'

// 配置 API 基础 URL（可以通过环境变量配置）
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

// 是否使用 Mock 数据（可以通过环境变量控制，默认使用 mock）
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30秒超时（模型文件可能较大）
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
apiClient.interceptors.request.use(
  (config: any) => {
    // 可以在这里添加 token 等认证信息
    // const token = localStorage.getItem('token')
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`
    // }
    return config
  },
  (error: any) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
apiClient.interceptors.response.use(
  (response: any) => {
    return response
  },
  (error: any) => {
    // 统一错误处理
    console.error('API Error:', error)
    return Promise.reject(error)
  }
)



export const modelApi = {
  // 获取模型列表
  getModels: async (params?: {
    page?: number
    pageSize?: number
    search?: string
  }): Promise<ModelListResponse> => {
    // 如果使用 Mock 模式，直接返回 mock 数据
    if (USE_MOCK) {
      console.log('📦 使用 Mock 数据获取模型列表', params)
      return mockModelApi.getModels(params)
    }

    // 否则调用真实 API
    const response = await apiClient.get<ModelListResponse>('/models', { params })
    return response.data
  },

  // 获取单个模型信息
  getModel: async (id: string): Promise<ModelInfo> => {
    // 如果使用 Mock 模式，直接返回 mock 数据
    if (USE_MOCK) {
      console.log('📦 使用 Mock 数据获取模型', id)
      return mockModelApi.getModel(id)
    }

    // 否则调用真实 API
    const response = await apiClient.get<ModelInfo>(`/models/${id}`)
    return response.data
  },

  // 获取模型文件的完整 URL
  // 如果后端返回的是相对路径，这里会拼接成完整 URL
  getModelUrl: (modelUrl: string): string => {
    // 如果使用 Mock 模式，直接返回原 URL
    if (USE_MOCK) {
      return mockModelApi.getModelUrl(modelUrl)
    }

    // 如果已经是完整 URL，直接返回
    if (modelUrl.startsWith('http://') || modelUrl.startsWith('https://')) {
      return modelUrl
    }
    // 如果是相对路径，拼接基础 URL
    return `${API_BASE_URL}${modelUrl.startsWith('/') ? '' : '/'}${modelUrl}`
  },
}

export default apiClient
