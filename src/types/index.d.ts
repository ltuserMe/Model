// 模型相关 API
export interface ModelInfo {
    id: string
    name: string
    url?: string // 模型文件的 URL（可以是完整 URL 或相对路径）
    thumbnail?: string // 缩略图 URL
    description?: string
    createdAt?: string
    updatedAt?: string
    position?: [number, number, number] //机台模型的位置
    rotation?: [number, number, number] //机台模型的旋转
    status?: string //机台模型的状态
    //机台模型的故障信息
    faultInfo?: {
      faultTime?: string //机台模型的故障时间
      faultType?: string //机台模型的故障类型
      faultDescription?: string //机台模型的故障描述
      faultSolution?: string //机台模型的故障解决方案
      faultStatus?: string //机台模型的故障状态
      faultSeverity?: string //机台模型的故障严重程度
      faultPriority?: string //机台模型的故障优先级
      faultCategory?: string //机台模型的故障分类
      faultSource?: string //机台模型的故障来源
      faultTarget?: string //机台模型的故障目标
    }
  }
  
  export interface ModelListResponse {
    models: ModelInfo[]
    total: number
    page: number
    pageSize: number
  }