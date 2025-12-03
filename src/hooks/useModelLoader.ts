import { useEffect } from 'react'
import { useModelStore } from '@/stores/useModelStore'

/**
 * Hook 用于在组件挂载时自动加载模型列表
 * @param autoLoad 是否自动加载，默认为 true
 * @param params 加载参数（分页、搜索等）
 */
export function useModelLoader(autoLoad = true, params?: { page?: number; pageSize?: number; search?: string }) {
  const loadModels = useModelStore((state) => state.loadModels)

  useEffect(() => {
    if (autoLoad) {
      loadModels(params)
    }
  }, [autoLoad, loadModels]) // params 变化时重新加载

  return { loadModels }
}

