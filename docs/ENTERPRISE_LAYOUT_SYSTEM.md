# 企业级 3D 模型布局系统设计

## 一、架构设计

### 1.1 核心原则

企业级布局系统遵循以下原则：

1. **配置驱动**：布局策略由后端配置，前端动态执行
2. **策略模式**：支持多种布局算法（网格、线性、圆形、自定义）
3. **性能优先**：大规模模型（100+）的虚拟化渲染和按需加载
4. **可扩展性**：易于添加新的布局算法
5. **容错性**：后端配置缺失时，自动降级到默认布局

### 1.2 系统架构

```
┌─────────────────────────────────────────────────────────┐
│                   前端布局系统                            │
├─────────────────────────────────────────────────────────┤
│  LayoutManager (布局管理器)                               │
│    ├── LayoutStrategy (策略接口)                         │
│    │    ├── GridLayoutStrategy (网格布局)                │
│    │    ├── LinearLayoutStrategy (线性布局)               │
│    │    ├── CircularLayoutStrategy (圆形布局)            │
│    │    ├── CustomLayoutStrategy (自定义布局)            │
│    │    └── AutoLayoutStrategy (自动布局)                │
│    │                                                      │
│    ├── LayoutCalculator (位置计算器)                      │
│    │    ├── calculateModelBounds (计算模型边界)          │
│    │    ├── calculateSpacing (计算间距)                  │
│    │    └── optimizeLayout (优化布局)                    │
│    │                                                      │
│    └── LayoutRenderer (布局渲染器)                       │
│         ├── VirtualizedRenderer (虚拟化渲染)             │
│         ├── LODRenderer (LOD 渲染)                      │
│         └── BatchRenderer (批量渲染)                     │
└─────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────┐
│                   后端配置系统                            │
├─────────────────────────────────────────────────────────┤
│  LayoutConfig API                                         │
│    ├── GET /api/layouts (获取布局配置)                    │
│    ├── POST /api/layouts (创建布局配置)                    │
│    └── PUT /api/layouts/:id (更新布局配置)                │
│                                                           │
│  LayoutConfig Schema:                                     │
│    {                                                      │
│      type: 'grid' | 'linear' | 'circular' | 'custom',    │
│      params: {                                            │
│        columns?: number,                                  │
│        spacing?: number,                                  │
│        radius?: number,                                   │
│        ...                                                │
│      },                                                   │
│      bounds: { min: [x,y,z], max: [x,y,z] },             │
│      autoSpacing: boolean                                 │
│    }                                                      │
└─────────────────────────────────────────────────────────┘
```

---

## 二、布局策略实现

### 2.1 策略接口定义

```typescript
// src/utils/layout/LayoutStrategy.ts
export interface LayoutStrategy {
  /** 策略名称 */
  name: string
  
  /** 计算模型位置 */
  calculatePositions(
    models: ModelItem[],
    config: LayoutConfig,
    modelBounds: Map<string, Box3>
  ): Map<string, Vector3>
  
  /** 验证配置有效性 */
  validateConfig(config: LayoutConfig): boolean
  
  /** 获取布局边界 */
  getBounds(
    models: ModelItem[],
    positions: Map<string, Vector3>,
    modelBounds: Map<string, Box3>
  ): Box3
}

export interface LayoutConfig {
  type: 'grid' | 'linear' | 'circular' | 'custom' | 'auto'
  params?: {
    columns?: number
    rows?: number
    spacing?: number | { x: number; y: number; z: number }
    radius?: number
    direction?: 'x' | 'y' | 'z'
    alignment?: 'start' | 'center' | 'end'
    [key: string]: any
  }
  bounds?: {
    min: [number, number, number]
    max: [number, number, number]
  }
  autoSpacing?: boolean // 是否根据模型大小自动计算间距
  fallback?: LayoutConfig // 降级配置
}
```

### 2.2 网格布局策略

```typescript
// src/utils/layout/strategies/GridLayoutStrategy.ts
import { Box3, Vector3 } from 'three'
import type { LayoutStrategy, LayoutConfig } from '../LayoutStrategy'
import type { ModelItem } from '@/stores/useModelStore'

export class GridLayoutStrategy implements LayoutStrategy {
  name = 'grid'

  calculatePositions(
    models: ModelItem[],
    config: LayoutConfig,
    modelBounds: Map<string, Box3>
  ): Map<string, Vector3> {
    const positions = new Map<string, Vector3>()
    const params = config.params || {}
    const columns = params.columns || 3
    const spacing = this.calculateSpacing(models, config, modelBounds)
    
    models.forEach((model, index) => {
      const row = Math.floor(index / columns)
      const col = index % columns
      
      // 居中排列
      const totalWidth = (columns - 1) * spacing.x
      const x = (col - (columns - 1) / 2) * spacing.x
      const z = row * spacing.z
      
      positions.set(model.id, new Vector3(x, 0, z))
    })
    
    return positions
  }

  validateConfig(config: LayoutConfig): boolean {
    return config.type === 'grid' && 
           (config.params?.columns === undefined || config.params.columns > 0)
  }

  getBounds(
    models: ModelItem[],
    positions: Map<string, Vector3>,
    modelBounds: Map<string, Box3>
  ): Box3 {
    const box = new Box3()
    models.forEach(model => {
      const pos = positions.get(model.id)
      const bounds = modelBounds.get(model.id)
      if (pos && bounds) {
        const modelBox = bounds.clone()
        modelBox.translate(pos)
        box.expandByBox(modelBox)
      }
    })
    return box
  }

  private calculateSpacing(
    models: ModelItem[],
    config: LayoutConfig,
    modelBounds: Map<string, Box3>
  ): Vector3 {
    if (config.autoSpacing) {
      // 自动计算：找到最大模型尺寸，间距 = 最大尺寸 * 1.5
      let maxSize = 0
      modelBounds.forEach(bounds => {
        const size = bounds.getSize(new Vector3())
        maxSize = Math.max(maxSize, size.x, size.y, size.z)
      })
      const spacing = maxSize * 1.5
      return new Vector3(spacing, 0, spacing)
    }
    
    const spacing = config.params?.spacing
    if (typeof spacing === 'number') {
      return new Vector3(spacing, 0, spacing)
    }
    if (spacing && typeof spacing === 'object') {
      return new Vector3(spacing.x || 5, spacing.y || 0, spacing.z || 5)
    }
    
    return new Vector3(5, 0, 5) // 默认间距
  }
}
```

### 2.3 线性布局策略

```typescript
// src/utils/layout/strategies/LinearLayoutStrategy.ts
export class LinearLayoutStrategy implements LayoutStrategy {
  name = 'linear'

  calculatePositions(
    models: ModelItem[],
    config: LayoutConfig,
    modelBounds: Map<string, Box3>
  ): Map<string, Vector3> {
    const positions = new Map<string, Vector3>()
    const params = config.params || {}
    const direction = params.direction || 'x'
    const spacing = this.calculateSpacing(models, config, modelBounds)
    
    let offset = 0
    models.forEach((model, index) => {
      const bounds = modelBounds.get(model.id)
      const modelSize = bounds ? bounds.getSize(new Vector3()) : new Vector3(1, 1, 1)
      
      const pos = new Vector3()
      if (direction === 'x') {
        pos.x = offset + (index > 0 ? spacing.x : 0)
        offset += modelSize.x + spacing.x
      } else if (direction === 'z') {
        pos.z = offset + (index > 0 ? spacing.z : 0)
        offset += modelSize.z + spacing.z
      }
      
      // 对齐方式
      const alignment = params.alignment || 'center'
      if (alignment === 'center') {
        // 计算总宽度，然后居中
        const totalWidth = models.reduce((sum, m, i) => {
          const b = modelBounds.get(m.id)
          return sum + (b ? b.getSize(new Vector3())[direction === 'x' ? 'x' : 'z'] : 0) + 
                 (i < models.length - 1 ? spacing[direction === 'x' ? 'x' : 'z'] : 0)
        }, 0)
        if (direction === 'x') pos.x -= totalWidth / 2
        else pos.z -= totalWidth / 2
      }
      
      positions.set(model.id, pos)
    })
    
    return positions
  }

  validateConfig(config: LayoutConfig): boolean {
    return config.type === 'linear'
  }

  getBounds(...): Box3 {
    // 实现同 GridLayoutStrategy
  }
}
```

### 2.4 圆形布局策略

```typescript
// src/utils/layout/strategies/CircularLayoutStrategy.ts
export class CircularLayoutStrategy implements LayoutStrategy {
  name = 'circular'

  calculatePositions(
    models: ModelItem[],
    config: LayoutConfig,
    modelBounds: Map<string, Box3>
  ): Map<string, Vector3> {
    const positions = new Map<string, Vector3>()
    const params = config.params || {}
    const radius = params.radius || 10
    const total = models.length
    
    models.forEach((model, index) => {
      const angle = (index / total) * Math.PI * 2
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      positions.set(model.id, new Vector3(x, 0, z))
    })
    
    return positions
  }

  validateConfig(config: LayoutConfig): boolean {
    return config.type === 'circular' && 
           (config.params?.radius === undefined || config.params.radius > 0)
  }

  getBounds(...): Box3 {
    // 实现
  }
}
```

### 2.5 自动布局策略（智能选择）

```typescript
// src/utils/layout/strategies/AutoLayoutStrategy.ts
export class AutoLayoutStrategy implements LayoutStrategy {
  name = 'auto'

  calculatePositions(
    models: ModelItem[],
    config: LayoutConfig,
    modelBounds: Map<string, Box3>
  ): Map<string, Vector3> {
    // 根据模型数量自动选择最佳布局
    const count = models.length
    
    if (count <= 3) {
      // 少量模型：线性布局
      return new LinearLayoutStrategy().calculatePositions(
        models,
        { type: 'linear', params: { direction: 'x', alignment: 'center' } },
        modelBounds
      )
    } else if (count <= 12) {
      // 中等数量：网格布局
      const columns = Math.ceil(Math.sqrt(count))
      return new GridLayoutStrategy().calculatePositions(
        models,
        { type: 'grid', params: { columns } },
        modelBounds
      )
    } else {
      // 大量模型：圆形布局
      const radius = Math.max(10, count * 0.5)
      return new CircularLayoutStrategy().calculatePositions(
        models,
        { type: 'circular', params: { radius } },
        modelBounds
      )
    }
  }

  validateConfig(config: LayoutConfig): boolean {
    return config.type === 'auto'
  }

  getBounds(...): Box3 {
    // 实现
  }
}
```

---

## 三、布局管理器

### 3.1 LayoutManager 实现

```typescript
// src/utils/layout/LayoutManager.ts
import { Box3, Vector3 } from 'three'
import type { ModelItem } from '@/stores/useModelStore'
import type { LayoutStrategy, LayoutConfig } from './LayoutStrategy'
import { GridLayoutStrategy } from './strategies/GridLayoutStrategy'
import { LinearLayoutStrategy } from './strategies/LinearLayoutStrategy'
import { CircularLayoutStrategy } from './strategies/CircularLayoutStrategy'
import { AutoLayoutStrategy } from './strategies/AutoLayoutStrategy'

export class LayoutManager {
  private strategies: Map<string, LayoutStrategy> = new Map()
  private modelBoundsCache: Map<string, Box3> = new Map()

  constructor() {
    // 注册默认策略
    this.registerStrategy(new GridLayoutStrategy())
    this.registerStrategy(new LinearLayoutStrategy())
    this.registerStrategy(new CircularLayoutStrategy())
    this.registerStrategy(new AutoLayoutStrategy())
  }

  /** 注册布局策略 */
  registerStrategy(strategy: LayoutStrategy): void {
    this.strategies.set(strategy.name, strategy)
  }

  /** 计算布局 */
  async calculateLayout(
    models: ModelItem[],
    config: LayoutConfig
  ): Promise<Map<string, Vector3>> {
    // 1. 验证配置
    if (!this.validateConfig(config)) {
      console.warn('布局配置无效，使用默认配置')
      config = this.getDefaultConfig()
    }

    // 2. 获取策略
    const strategy = this.strategies.get(config.type)
    if (!strategy) {
      console.warn(`布局策略 ${config.type} 不存在，使用自动布局`)
      return this.calculateLayout(models, { type: 'auto' })
    }

    // 3. 计算模型边界（如果未缓存）
    const modelBounds = await this.calculateModelBounds(models)

    // 4. 计算位置
    try {
      return strategy.calculatePositions(models, config, modelBounds)
    } catch (error) {
      console.error('布局计算失败:', error)
      // 降级到 fallback 配置
      if (config.fallback) {
        return this.calculateLayout(models, config.fallback)
      }
      // 最终降级到自动布局
      return this.calculateLayout(models, { type: 'auto' })
    }
  }

  /** 计算模型边界 */
  private async calculateModelBounds(
    models: ModelItem[]
  ): Promise<Map<string, Box3>> {
    const bounds = new Map<string, Box3>()
    
    // 并行加载模型边界（使用 Promise.all）
    const promises = models.map(async model => {
      if (this.modelBoundsCache.has(model.id)) {
        return { id: model.id, bounds: this.modelBoundsCache.get(model.id)! }
      }
      
      // 这里需要异步加载模型并计算边界
      // 实际实现中，可以通过 useGLTF 预加载或 Web Worker 计算
      const box = await this.loadModelBounds(model)
      this.modelBoundsCache.set(model.id, box)
      return { id: model.id, bounds: box }
    })
    
    const results = await Promise.all(promises)
    results.forEach(({ id, bounds: box }) => {
      bounds.set(id, box)
    })
    
    return bounds
  }

  /** 加载模型边界（需要实际实现） */
  private async loadModelBounds(model: ModelItem): Promise<Box3> {
    // 这里需要实际加载模型并计算边界
    // 可以使用 GLTFLoader 或通过 API 获取预计算的边界
    // 临时返回默认值
    return new Box3(
      new Vector3(-1, -1, -1),
      new Vector3(1, 1, 1)
    )
  }

  /** 验证配置 */
  private validateConfig(config: LayoutConfig): boolean {
    const strategy = this.strategies.get(config.type)
    return strategy ? strategy.validateConfig(config) : false
  }

  /** 获取默认配置 */
  private getDefaultConfig(): LayoutConfig {
    return {
      type: 'auto',
      autoSpacing: true
    }
  }

  /** 清除缓存 */
  clearCache(): void {
    this.modelBoundsCache.clear()
  }
}

// 单例模式
export const layoutManager = new LayoutManager()
```

---

## 四、React Hook 集成

### 4.1 useLayout Hook

```typescript
// src/hooks/useLayout.ts
import { useState, useEffect, useMemo } from 'react'
import { Vector3 } from 'three'
import { layoutManager } from '@/utils/layout/LayoutManager'
import type { ModelItem } from '@/stores/useModelStore'
import type { LayoutConfig } from '@/utils/layout/LayoutStrategy'

export function useLayout(
  models: ModelItem[],
  config?: LayoutConfig
) {
  const [positions, setPositions] = useState<Map<string, Vector3>>(new Map())
  const [isCalculating, setIsCalculating] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  // 默认配置
  const layoutConfig = useMemo(() => {
    return config || {
      type: 'auto' as const,
      autoSpacing: true
    }
  }, [config])

  useEffect(() => {
    if (models.length === 0) {
      setPositions(new Map())
      return
    }

    setIsCalculating(true)
    setError(null)

    layoutManager
      .calculateLayout(models, layoutConfig)
      .then(calculatedPositions => {
        setPositions(calculatedPositions)
        setIsCalculating(false)
      })
      .catch(err => {
        console.error('布局计算失败:', err)
        setError(err)
        setIsCalculating(false)
      })
  }, [models, layoutConfig])

  return {
    positions,
    isCalculating,
    error
  }
}
```

### 4.2 在组件中使用

```typescript
// src/components/3DSimulator/index.tsx
import { useLayout } from '@/hooks/useLayout'
import { useModelStore } from '@/stores'

export default function ThreeDSimulator() {
  const models = useModelStore(state => state.models)
  const layoutConfig = useModelStore(state => state.layoutConfig) // 从 store 获取配置
  
  const { positions, isCalculating } = useLayout(models, layoutConfig)

  return (
    <Canvas>
      <Scene />
      {models.map((model, index) => {
        const position = positions.get(model.id)
        return (
          <Model
            key={model.id}
            modelPath={model.modelPath}
            position={position ? [position.x, position.y, position.z] : undefined}
            // ...其他 props
          />
        )
      })}
    </Canvas>
  )
}
```

---

## 五、后端 API 设计

### 5.1 布局配置 API

```typescript
// 后端 API 接口设计

// GET /api/layouts/:workspaceId
// 获取工作空间的布局配置
interface LayoutConfigResponse {
  workspaceId: string
  layout: LayoutConfig
  updatedAt: string
}

// POST /api/layouts
// 创建/更新布局配置
interface CreateLayoutRequest {
  workspaceId: string
  layout: LayoutConfig
}

// GET /api/models/:modelId/bounds
// 获取模型预计算的边界（性能优化）
interface ModelBoundsResponse {
  modelId: string
  bounds: {
    min: [number, number, number]
    max: [number, number, number]
    center: [number, number, number]
    size: [number, number, number]
  }
}
```

### 5.2 模型数据增强

```typescript
// 后端返回的模型数据应包含布局相关信息
interface ModelInfo {
  id: string
  name: string
  url: string
  // ...其他字段
  
  // 布局相关
  layout?: {
    position?: [number, number, number] // 固定位置（优先级最高）
    preferredLayout?: 'grid' | 'linear' | 'circular' // 偏好布局
    spacing?: number // 偏好间距
  }
  
  // 性能优化
  bounds?: {
    min: [number, number, number]
    max: [number, number, number]
  }
}
```

---

## 六、性能优化策略

### 6.1 模型边界预计算

```typescript
// 后端预计算模型边界，避免前端重复计算
// GET /api/models/:id/bounds
// 返回：{ min: [x,y,z], max: [x,y,z] }
```

### 6.2 虚拟化渲染

```typescript
// 只渲染视口内的模型
import { useFrame } from '@react-three/fiber'
import { Frustum, Matrix4 } from 'three'

function VirtualizedModelList({ models, positions }: Props) {
  const camera = useThree(state => state.camera)
  const [visibleModels, setVisibleModels] = useState<Set<string>>(new Set())

  useFrame(() => {
    const frustum = new Frustum()
    frustum.setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse
      )
    )

    const visible = new Set<string>()
    models.forEach(model => {
      const pos = positions.get(model.id)
      if (pos && frustum.containsPoint(pos)) {
        visible.add(model.id)
      }
    })
    setVisibleModels(visible)
  })

  return (
    <>
      {models
        .filter(model => visibleModels.has(model.id))
        .map(model => (
          <Model key={model.id} {...model} />
        ))}
    </>
  )
}
```

### 6.3 LOD（细节层次）优化

```typescript
// 根据距离相机的远近，使用不同精度的模型
function LODModel({ model, position }: Props) {
  const { camera } = useThree()
  const [lodLevel, setLodLevel] = useState(0)

  useFrame(() => {
    if (!position) return
    const distance = camera.position.distanceTo(position)
    
    if (distance > 50) setLodLevel(2) // 低精度
    else if (distance > 20) setLodLevel(1) // 中精度
    else setLodLevel(0) // 高精度
  })

  return <Model model={model} lodLevel={lodLevel} />
}
```

---

## 七、配置管理

### 7.1 布局配置 Store

```typescript
// src/stores/useLayoutStore.ts
import { create } from 'zustand'
import type { LayoutConfig } from '@/utils/layout/LayoutStrategy'
import { layoutApi } from '@/services/api'

interface LayoutStore {
  config: LayoutConfig | null
  isLoading: boolean
  error: string | null
  
  loadConfig: (workspaceId: string) => Promise<void>
  updateConfig: (config: LayoutConfig) => Promise<void>
  resetConfig: () => void
}

export const useLayoutStore = create<LayoutStore>((set, get) => ({
  config: null,
  isLoading: false,
  error: null,

  loadConfig: async (workspaceId: string) => {
    set({ isLoading: true, error: null })
    try {
      const config = await layoutApi.getLayoutConfig(workspaceId)
      set({ config, isLoading: false })
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
    }
  },

  updateConfig: async (config: LayoutConfig) => {
    set({ isLoading: true })
    try {
      await layoutApi.updateLayoutConfig(config)
      set({ config, isLoading: false })
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
    }
  },

  resetConfig: () => {
    set({ config: null })
  }
}))
```

---

## 八、最佳实践总结

### 8.1 企业级布局系统的关键点

1. **配置驱动**：布局策略由后端配置，支持动态切换
2. **策略模式**：易于扩展新的布局算法
3. **性能优化**：预计算边界、虚拟化渲染、LOD
4. **容错性**：配置缺失时自动降级
5. **可测试性**：每个策略独立测试
6. **可维护性**：清晰的代码结构和文档

### 8.2 实施步骤

1. **Phase 1**：实现基础布局策略（网格、线性）
2. **Phase 2**：集成后端配置 API
3. **Phase 3**：性能优化（边界预计算、虚拟化）
4. **Phase 4**：高级功能（自定义布局、动画过渡）

---

*本文档提供了企业级 3D 模型布局系统的完整设计方案，可根据实际需求进行调整和优化。*

