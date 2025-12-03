import axios from 'axios'

// 配置 API 基础 URL（可以通过环境变量配置）
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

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

// 模型相关 API
export interface ModelInfo {
  id: string
  name: string
  url: string // 模型文件的 URL（可以是完整 URL 或相对路径）
  thumbnail?: string // 缩略图 URL
  description?: string
  createdAt?: string
  updatedAt?: string
}

export interface ModelListResponse {
  models: ModelInfo[]
  total: number
  page: number
  pageSize: number
}

export const modelApi = {
  // 获取模型列表
  getModels: async (params?: { page?: number; pageSize?: number; search?: string }): Promise<ModelListResponse> => {
    const response = await apiClient.get<ModelListResponse>('/models', { params })
    return response.data
  },

  // 获取单个模型信息
  getModel: async (id: string): Promise<ModelInfo> => {
    const response = await apiClient.get<ModelInfo>(`/models/${id}`)
    return response.data
  },

  // 获取模型文件的完整 URL
  // 如果后端返回的是相对路径，这里会拼接成完整 URL
  getModelUrl: (modelUrl: string): string => {
    // 如果已经是完整 URL，直接返回
    if (modelUrl.startsWith('http://') || modelUrl.startsWith('https://')) {
      return modelUrl
    }
    // 如果是相对路径，拼接基础 URL
    return `${API_BASE_URL}${modelUrl.startsWith('/') ? '' : '/'}${modelUrl}`
  },
}

export default apiClient

