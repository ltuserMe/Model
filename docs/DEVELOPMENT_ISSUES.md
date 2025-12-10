# 3D 模型爆炸与聚焦功能开发坑点总结

> 以中高级开发视角，总结 React Three Fiber + Three.js 项目中的核心问题与解决方案

## 一、架构设计层面

### 1. 状态管理：useState vs useRef 的选择

**问题场景**：聚焦功能中，使用 `useState` 存储 `cameraTarget` 导致聚焦卡顿，且聚焦完成后无法旋转。

**根本原因**：
- `useState` 触发组件重渲染，导致 `useFrame` 中的逻辑被频繁重置
- 聚焦动画过程中，状态更新与渲染循环产生冲突
- OrbitControls 的 `target` 被持续覆盖，无法正常控制

**解决方案**：
```typescript
// ❌ 错误：使用 useState
const [cameraTarget, setCameraTarget] = useState<{...} | null>(null)

// ✅ 正确：使用 useRef
const focusTargetRef = useRef<{...} | null>(null)
const isFocusingRef = useRef(false)
```

**核心要点**：
- **动画状态用 ref**：需要持续更新但不触发重渲染的状态
- **UI 状态用 state**：需要触发 UI 更新的状态（如选中零件用于显示结构线）
- **性能敏感场景**：避免在 `useFrame` 中依赖 `useState`，会导致每帧重渲染

**面试要点**：
- React 渲染机制：`useState` 触发重渲染，`useRef` 不触发
- 性能优化：动画循环中避免状态更新
- 架构设计：区分"数据状态"和"UI状态"

---

### 2. 坐标系统：世界坐标 vs 本地坐标的转换

**问题场景**：模型爆炸时，向下方向的零件不爆炸，所有 Mesh 的 Y 坐标都是正数。

**根本原因**：
- `Box3().setFromObject(mesh)` 计算的是世界坐标包围盒
- 但 mesh 的 `position` 是相对于父节点（group）的本地坐标
- 坐标转换时机错误：在 group 居中之前计算了 mesh 中心

**解决方案**：
```typescript
// ✅ 正确流程：先居中 group，再计算 mesh 中心
useLayoutEffect(() => {
  // 1. 居中 group
  groupRef.current.position.set(-center.x, -center.y, -center.z)
  groupRef.current.updateMatrixWorld(true)
  
  // 2. 计算 mesh 世界坐标中心
  const meshBox = new Box3().setFromObject(mesh)
  const meshCenterWorld = meshBox.getCenter(new Vector3())
  
  // 3. 转换为相对于 group 的本地坐标
  const meshCenterLocal = new Vector3()
  meshCenterLocal.copy(meshCenterWorld)
  groupRef.current.worldToLocal(meshCenterLocal)
}, [clonedScene])
```

**核心要点**：
- **Three.js 坐标系统**：Object3D 的 `position` 是本地坐标，`getWorldPosition()` 获取世界坐标
- **变换顺序**：先应用父节点变换，再计算子节点坐标
- **矩阵更新**：`updateMatrixWorld(true)` 强制更新所有变换矩阵

**面试要点**：
- 3D 图形学基础：本地坐标系、世界坐标系、变换矩阵
- 调试技巧：使用 `Box3` 可视化包围盒，验证坐标计算
- 时序问题：`useLayoutEffect` vs `useEffect` 的选择（同步 vs 异步）

---

## 二、性能优化层面

### 3. useFrame 中的性能陷阱

**问题场景**：聚焦动画卡顿，爆炸效果导致 Canvas 缩小。

**根本原因**：
1. **在 useFrame 中计算包围盒**：`Box3().setFromObject()` 在每帧执行，性能开销大
2. **频繁调用 `update()`**：OrbitControls 的 `update()` 触发重计算
3. **状态更新冲突**：`useState` 在动画循环中触发重渲染

**解决方案**：
```typescript
// ❌ 错误：每帧计算包围盒
useFrame(() => {
  const meshBox = new Box3().setFromObject(mesh) // 性能杀手
  const center = meshBox.getCenter(new Vector3())
})

// ✅ 正确：预先计算，useFrame 中只读取
useLayoutEffect(() => {
  // 预先计算所有 mesh 中心
  meshCentersLocalRef.current.set(mesh, meshCenterLocal)
}, [clonedScene])

useFrame(() => {
  // 只读取预计算的值
  const meshCenterLocal = meshCentersLocalRef.current.get(mesh)
})
```

**核心要点**：
- **预计算原则**：静态数据在 `useLayoutEffect` 中计算，`useFrame` 中只读取
- **避免重复计算**：包围盒、距离、方向向量等，计算一次后缓存
- **减少矩阵更新**：只在必要时调用 `updateMatrix()` 或 `update()`

**面试要点**：
- 性能分析：识别性能瓶颈（包围盒计算、矩阵运算）
- 优化策略：空间换时间、预计算、缓存
- React Three Fiber 最佳实践：`useFrame` 只做轻量级操作

---

### 4. 内存管理：几何体和材质的释放

**问题场景**：切换选中零件时，结构线条没有正确清理，导致内存泄漏。

**根本原因**：
- Three.js 的几何体和材质需要手动 `dispose()`
- React 组件卸载时，Three.js 对象不会自动清理
- 结构线条对象没有被正确移除

**解决方案**：
```typescript
// ✅ 正确的清理流程
if (edgesLineRef.current) {
  // 1. 释放几何体
  edgesLineRef.current.geometry.dispose()
  
  // 2. 释放材质
  const material = edgesLineRef.current.material
  if (material instanceof LineBasicMaterial) {
    material.dispose()
  }
  
  // 3. 从场景中移除
  groupRef.current?.remove(edgesLineRef.current)
  
  // 4. 清空引用
  edgesLineRef.current = null
}
```

**核心要点**：
- **Three.js 资源管理**：几何体、材质、纹理都需要手动释放
- **React 生命周期**：在 `useEffect` 的清理函数中释放资源
- **引用清理**：清空 ref 引用，避免内存泄漏

**面试要点**：
- 内存管理：WebGL 资源生命周期
- React 最佳实践：useEffect 清理函数的使用
- 调试技巧：使用 Chrome DevTools Memory 面板检测内存泄漏

---

## 三、交互逻辑层面

### 5. OrbitControls 与手动相机控制的冲突

**问题场景**：聚焦完成后无法旋转，一旋转就强制还原镜头。

**根本原因**：
- `useFrame` 中持续调用 `camera.lookAt()`，覆盖了 OrbitControls 的控制
- `controlsRef.current.target` 被持续更新，导致旋转被重置
- 聚焦完成后，`cameraTarget` 状态仍然存在，触发持续检查

**解决方案**：
```typescript
// ✅ 正确的聚焦控制逻辑
useFrame(() => {
  if (isFocusingRef.current && focusTargetRef.current) {
    const target = focusTargetRef.current
    const isFinish = positionDistance < 0.05 && frustumDistance < 0.05
    
    if (!isFinish) {
      // 聚焦过程中：更新相机位置
      camera.position.lerp(target.position, ease)
      // 不更新 controls.target，避免冲突
    } else {
      // 聚焦完成：设置一次 target，之后不再更新
      if (controlsRef.current) {
        controlsRef.current.target.copy(target.lookAt)
        controlsRef.current.update() // 仅更新一次
      }
      isFocusingRef.current = false // 停止聚焦逻辑
      focusTargetRef.current = null // 清空目标
    }
  }
  // 聚焦完成后，不再执行任何相机更新，让 OrbitControls 完全接管
})
```

**核心要点**：
- **控制权分离**：聚焦过程中手动控制，聚焦完成后交给 OrbitControls
- **状态标记**：使用 `isFocusingRef` 明确控制权切换时机
- **避免冲突**：聚焦过程中不更新 `controls.target`，聚焦完成后只设置一次

**面试要点**：
- 状态机设计：明确的状态转换（聚焦中 → 聚焦完成）
- 控制权管理：手动控制 vs 自动控制的切换
- 交互设计：用户体验与代码实现的平衡

---

### 6. 双击拾取：Raycaster 的使用

**问题场景**：双击零件无法正确拾取，或者拾取到错误的零件。

**根本原因**：
- 鼠标坐标转换错误：屏幕坐标 → 标准化坐标（NDC）
- Raycaster 的 `intersectObjects` 参数使用错误
- 事件冒泡导致双击事件被拦截

**解决方案**：
```typescript
// ✅ 正确的坐标转换
const handleDoubleClick = (event: MouseEvent) => {
  const rect = gl.domElement.getBoundingClientRect()
  // 屏幕坐标 → 标准化坐标（-1 到 1）
  mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  
  // 设置射线
  raycasterRef.current.setFromCamera(mouseRef.current, camera)
  
  // 递归检测所有子对象
  const intersects = raycasterRef.current.intersectObjects(meshesRef.current, true)
  
  if (intersects.length > 0) {
    const part = intersects[0].object as Mesh
    handleSelectPart(part)
  }
}
```

**核心要点**：
- **坐标转换**：屏幕坐标（像素）→ 标准化坐标（-1 到 1）
- **Y 轴翻转**：WebGL 坐标系 Y 轴向上，屏幕坐标系 Y 轴向下
- **递归检测**：`intersectObjects(objects, true)` 的第二个参数启用递归

**面试要点**：
- 3D 拾取算法：Raycasting 原理
- 坐标系统转换：屏幕坐标、NDC、世界坐标
- 事件处理：React 事件与原生事件的结合

---

## 四、Three.js 特性层面

### 7. 正交相机 vs 透视相机：消除透视畸变

**问题场景**：模型爆炸旋转时，因为透视相机的"近大远小"特性，导致模型看起来大小不均匀。

**根本原因**：
- 透视相机（PerspectiveCamera）模拟人眼，有透视畸变
- 爆炸后，零件距离相机远近不同，视觉大小不一致
- 旋转时，透视效果导致模型看起来在"远离"

**解决方案**：
```typescript
// ✅ 使用正交相机消除透视畸变
const orthoCamera = new OrthographicCamera(
  -frustumSize * aspect / 2, // left
  frustumSize * aspect / 2,  // right
  frustumSize / 2,            // top
  -frustumSize / 2,           // bottom
  0.1,                        // near
  1000                        // far
)

// ✅ 窗口缩放时更新视锥体
useEffect(() => {
  if (camera instanceof OrthographicCamera) {
    const aspect = size.width / size.height
    camera.left = -frustumSize * aspect / 2
    camera.right = frustumSize * aspect / 2
    camera.top = frustumSize / 2
    camera.bottom = -frustumSize / 2
    camera.updateProjectionMatrix() // 必须调用
  }
}, [size, camera])
```

**核心要点**：
- **正交相机特性**：物体大小与距离无关，无透视畸变
- **视锥体更新**：窗口缩放时必须更新 `left/right/top/bottom` 并调用 `updateProjectionMatrix()`
- **适用场景**：工业可视化、技术图纸、等距视图

**面试要点**：
- 3D 图形学：透视投影 vs 正交投影
- 相机选择：根据应用场景选择合适的相机类型
- 性能考虑：正交相机计算更简单，性能更好

---

### 8. 结构线条：EdgesGeometry 的使用

**问题场景**：结构线条不贴合零件，或者爆炸时结构线不跟随零件移动。

**根本原因**：
- 直接使用 `position/rotation/scale` 同步，没有考虑父节点变换
- 结构线条的矩阵没有与零件同步
- 爆炸时，零件的变换矩阵更新，但结构线没有同步

**解决方案**：
```typescript
// ✅ 使用矩阵同步，确保完全一致
if (edgesLineRef.current && selectedPartRef.current) {
  // 直接复制变换矩阵，包括所有父节点变换
  edgesLineRef.current.matrix.copy(selectedPartRef.current.matrix)
  edgesLineRef.current.matrixWorld.copy(selectedPartRef.current.matrixWorld)
  edgesLineRef.current.matrixAutoUpdate = false // 禁用自动更新，手动控制
}
```

**核心要点**：
- **矩阵同步**：`matrix` 是本地变换矩阵，`matrixWorld` 是世界变换矩阵
- **自动更新控制**：`matrixAutoUpdate = false` 禁用自动计算，手动控制
- **性能优化**：避免每帧重新计算矩阵

**面试要点**：
- 变换矩阵：本地矩阵 vs 世界矩阵
- 性能优化：减少矩阵计算次数
- 同步策略：直接复制矩阵 vs 分别同步 position/rotation/scale

---

## 五、React Three Fiber 最佳实践

### 9. useFrame 的正确使用

**问题场景**：`useFrame` 中调用 `setState` 导致无限循环或性能问题。

**核心原则**：
```typescript
// ✅ 正确：useFrame 中只做轻量级操作
useFrame(() => {
  // 1. 读取预计算的值
  const meshCenter = meshCentersLocalRef.current.get(mesh)
  
  // 2. 更新 Three.js 对象属性
  mesh.position.copy(newPosition)
  mesh.updateMatrix()
  
  // 3. 不调用 setState（除非必要）
  // ❌ setState(...) // 会导致重渲染
})

// ✅ 正确：需要状态更新时，使用 ref 标记
const needsUpdateRef = useRef(false)
useFrame(() => {
  if (someCondition) {
    needsUpdateRef.current = true
  }
})
useEffect(() => {
  if (needsUpdateRef.current) {
    setState(...) // 在 useEffect 中更新状态
    needsUpdateRef.current = false
  }
}, [])
```

**面试要点**：
- React 渲染机制：`useFrame` 在渲染循环中，避免触发重渲染
- 性能优化：动画循环中的最佳实践
- 架构设计：状态更新与渲染循环的分离

---

### 10. 组件生命周期与 Three.js 资源管理

**问题场景**：Canvas 卸载时，Three.js 对象没有正确清理，导致内存泄漏。

**解决方案**：
```typescript
useEffect(() => {
  // 初始化 Three.js 对象
  const geometry = new BoxGeometry()
  const material = new MeshStandardMaterial()
  const mesh = new Mesh(geometry, material)
  scene.add(mesh)
  
  return () => {
    // ✅ 清理函数：释放所有资源
    scene.remove(mesh)
    geometry.dispose()
    material.dispose()
    // 清空引用
    meshRef.current = null
  }
}, [])
```

**核心要点**：
- **资源生命周期**：Three.js 对象需要手动管理
- **清理顺序**：先移除场景，再释放资源，最后清空引用
- **React 生命周期**：`useEffect` 的清理函数确保资源释放

---

## 六、调试技巧

### 11. 坐标系统可视化调试

**调试方法**：
```typescript
// ✅ 使用 Box3 可视化包围盒
const box = new Box3().setFromObject(object)
console.log('包围盒:', {
  min: box.min,
  max: box.max,
  center: box.getCenter(new Vector3()),
  size: box.getSize(new Vector3())
})

// ✅ 使用 AxesHelper 可视化坐标轴
<axesHelper args={[5]} /> // 5 单位长度的坐标轴
```

### 12. 性能分析

**调试方法**：
```typescript
// ✅ 使用 stats.js 监控帧率
import Stats from 'stats.js'
const stats = new Stats()
document.body.appendChild(stats.dom)

useFrame(() => {
  stats.begin()
  // ... 渲染逻辑
  stats.end()
})
```

---

## 七、总结：中高级开发的核心能力

### 1. **问题定位能力**
- 能够快速定位性能瓶颈（包围盒计算、矩阵运算）
- 理解坐标系统，能够追踪坐标转换问题
- 使用调试工具（Chrome DevTools、Three.js Inspector）

### 2. **架构设计能力**
- 合理选择状态管理方案（useState vs useRef）
- 设计清晰的控制权切换机制（手动控制 vs 自动控制）
- 考虑性能影响，避免不必要的重渲染

### 3. **性能优化能力**
- 预计算 vs 实时计算的选择
- 内存管理：资源释放、引用清理
- 减少不必要的计算和更新

### 4. **3D 图形学基础**
- 理解坐标系统（本地、世界、屏幕）
- 理解变换矩阵和投影矩阵
- 理解相机类型和适用场景

### 5. **React 最佳实践**
- 理解渲染机制和生命周期
- 合理使用 Hooks（useFrame、useLayoutEffect、useEffect）
- 状态管理与性能的平衡

---

## 面试常见问题

### Q1: 为什么在 useFrame 中不能使用 useState？

**答案**：
- `useFrame` 在每帧执行，`useState` 触发重渲染
- 会导致渲染循环与状态更新循环冲突
- 解决方案：使用 `useRef` 存储动画状态，`useState` 只用于 UI 状态

### Q2: 如何解决 Three.js 中的内存泄漏？

**答案**：
- 在 `useEffect` 清理函数中释放几何体、材质、纹理
- 从场景中移除对象
- 清空所有引用
- 使用 Chrome DevTools Memory 面板检测

### Q3: 正交相机和透视相机的区别？

**答案**：
- 透视相机：模拟人眼，有"近大远小"效果，适合真实场景
- 正交相机：无透视畸变，物体大小与距离无关，适合技术图纸、工业可视化
- 选择依据：应用场景和视觉需求

### Q4: 如何实现流畅的相机聚焦动画？

**答案**：
- 使用 `useRef` 存储聚焦目标，避免状态更新
- 在 `useFrame` 中使用 `lerp` 平滑插值
- 聚焦完成后，完全停止手动控制，交给 OrbitControls
- 避免在聚焦过程中更新 `controls.target`

---
复杂场景处理：比如大规模模型（1000+ 零件）的爆炸优化策略

## 代码质量指标

### 性能指标
- 帧率：保持 60fps
- 内存：无内存泄漏，内存使用稳定
- CPU：避免每帧重复计算

### 代码质量
- 可维护性：清晰的职责分离
- 可扩展性：易于添加新功能
- 可测试性：逻辑可独立测试

---

## 八、待办：复杂场景处理

### 13. 大规模模型（1000+ 零件）的爆炸优化策略

**问题场景**：当模型包含 1000+ 个零件时，爆炸效果会导致严重的性能问题：
- 每帧需要更新 1000+ 个 Mesh 的位置
- `useFrame` 中的循环计算成为性能瓶颈
- 帧率下降到 30fps 以下，甚至卡顿

**优化策略（待实现）**：

#### 策略 1：LOD（Level of Detail）优化
```typescript
// ✅ 根据爆炸强度动态调整更新频率
const updateInterval = explodeIntensity > 50 ? 1 : 2 // 低强度时每 2 帧更新一次
const frameCountRef = useRef(0)

useFrame(() => {
  frameCountRef.current++
  if (frameCountRef.current % updateInterval !== 0) return
  
  // 爆炸逻辑...
})
```

#### 策略 2：空间分区（Spatial Partitioning）
```typescript
// ✅ 只更新视锥体内的零件
const frustum = new Frustum()
frustum.setFromProjectionMatrix(camera.projectionMatrix)

meshesRef.current.forEach(mesh => {
  // 检查 Mesh 是否在视锥体内
  if (frustum.intersectsObject(mesh)) {
    // 只更新可见的 Mesh
    updateMeshPosition(mesh)
  }
})
```

#### 策略 3：批量更新（Batch Updates）
```typescript
// ✅ 使用 Object3D 的批量更新，减少矩阵计算
const updateBatch = (meshes: Mesh[]) => {
  meshes.forEach(mesh => {
    mesh.position.copy(newPosition)
  })
  // 批量更新矩阵
  groupRef.current?.updateMatrixWorld(true)
}
```

#### 策略 4：Web Worker 计算
```typescript
// ✅ 将爆炸位置计算移到 Web Worker
const worker = new Worker(new URL('./explodeWorker.ts', import.meta.url))
worker.postMessage({ meshes, explodeIntensity })
worker.onmessage = (e) => {
  // 主线程只负责更新位置，不进行计算
  updateMeshPositions(e.data.positions)
}
```

#### 策略 5：InstancedMesh 优化
```typescript
// ✅ 对于相同几何体的零件，使用 InstancedMesh
const instancedMesh = new InstancedMesh(geometry, material, 1000)
instancedMesh.instanceMatrix.setUsage(StaticDrawUsage) // 优化 GPU 使用

// 爆炸时只更新 instanceMatrix，而不是每个 Mesh
useFrame(() => {
  const matrix = new Matrix4()
  meshes.forEach((mesh, i) => {
    matrix.setPosition(mesh.position)
    instancedMesh.setMatrixAt(i, matrix)
  })
  instancedMesh.instanceMatrix.needsUpdate = true
})
```

#### 策略 6：按需渲染（On-Demand Rendering）
```typescript
// ✅ 爆炸时降低渲染质量
const [renderQuality, setRenderQuality] = useState(1)

useEffect(() => {
  if (explodeValue > 0) {
    setRenderQuality(0.5) // 降低分辨率
  } else {
    setRenderQuality(1)
  }
}, [explodeValue])

// Canvas 中使用
<Canvas
  dpr={[renderQuality, renderQuality * window.devicePixelRatio]}
/>
```

#### 策略 7：分组更新（Grouped Updates）
```typescript
// ✅ 将零件分组，按组更新
const meshGroups = useMemo(() => {
  const groups: Mesh[][] = []
  const groupSize = 50 // 每组 50 个零件
  
  for (let i = 0; i < meshes.length; i += groupSize) {
    groups.push(meshes.slice(i, i + groupSize))
  }
  return groups
}, [meshes])

// 每帧只更新一组
const currentGroupRef = useRef(0)
useFrame(() => {
  const group = meshGroups[currentGroupRef.current]
  updateGroup(group)
  currentGroupRef.current = (currentGroupRef.current + 1) % meshGroups.length
})
```

**核心要点**：
- **性能瓶颈识别**：1000+ 零件时，每帧更新成为瓶颈
- **优化策略选择**：根据场景选择合适策略（LOD、空间分区、批量更新等）
- **渐进式优化**：先实现简单优化（LOD），再考虑复杂方案（Web Worker）

**面试要点**：
- 性能优化思路：识别瓶颈 → 选择策略 → 实现优化 → 验证效果
- 3D 渲染优化：LOD、视锥体剔除、实例化渲染
- 大规模数据处理：Web Worker、批量更新、按需渲染

**实现优先级**：
1. ✅ **LOD 优化**（最简单，效果明显）
2. ✅ **空间分区**（中等复杂度，效果显著）
3. ⚠️ **批量更新**（需要重构代码）
4. ⚠️ **Web Worker**（复杂度高，需要序列化）
5. ⚠️ **InstancedMesh**（需要模型结构支持）
6. ⚠️ **分组更新**（可能导致视觉不连续）

---

## 九、后续开发准备

### 功能需求 1：零件节点定位与高亮

**需求描述**：
- 通过后端返回的模型数据，点击详情时定位出问题的零件
- 对问题零件进行变色高亮显示

**待办事项**：
- [ ] 设计后端数据接口：零件节点信息结构（零件ID、名称、位置、问题状态等）
- [ ] 实现零件节点映射：将后端返回的零件ID与 Three.js 中的 Mesh 对象建立映射关系
- [ ] 实现零件定位功能：根据零件ID找到对应的 Mesh，执行相机聚焦
- [ ] 实现零件高亮：修改问题零件的材质颜色，添加高亮效果
- [ ] 处理多零件问题：支持同时高亮多个问题零件

**排期**：2-3 天

**实现思路**：
- 在模型加载时，建立 `Map<零件ID, Mesh>` 的映射关系
- 使用 `useGLTF` 的 `nodes` 属性或遍历 `scene` 获取所有 Mesh
- 根据后端返回的零件ID列表，找到对应的 Mesh 并执行聚焦和高亮
- 高亮使用材质克隆和颜色修改，参考现有的 `handleSelectPart` 逻辑

---

### 功能需求 2：爆炸滑块与结构树面板

**需求描述**：
- 下方增加两个按钮：爆炸按钮、结构树按钮
- 点击爆炸按钮：弹出爆炸滑块，弹出时禁用双击模型零件功能
- 点击结构树按钮：左上方出现结构树面板，显示模型层级结构（后端返回）

**待办事项**：
- [ ] UI 设计：底部按钮布局，爆炸滑块面板样式
- [ ] 实现爆炸按钮：控制爆炸滑块的显示/隐藏
- [ ] 实现双击禁用：爆炸滑块显示时，禁用 `handleDoubleClick` 事件
- [ ] 设计结构树组件：树形结构展示，支持展开/折叠、搜索
- [ ] 实现结构树数据解析：将后端返回的层级数据转换为树形结构
- [ ] 实现结构树交互：点击树节点定位到对应零件
- [ ] 实现结构树定位：左上方固定位置显示，支持拖拽调整位置

**排期**：3-4 天

**实现思路**：
- 使用 Ant Design 的 `Drawer` 或自定义 `Panel` 组件实现结构树面板
- 使用 `useState` 控制爆炸滑块的显示状态
- 在 `handleDoubleClick` 中添加条件判断：`if (explodeSliderVisible) return`
- 结构树使用递归组件渲染，支持无限层级
- 结构树定位功能复用功能需求 1 的零件定位逻辑

---

### 功能需求 3：3D 方向控制器

**需求描述**：
- 右上角绘制一个 3D 正方体（方向控制器）
- 每个面上写着：前、后、左、右、上、下
- 点击每个面：模型旋转到对应视角
- 点击两个面的相交线（边）：模型旋转到对应角度

**待办事项**：
- [ ] 设计 3D 方向控制器：使用 Three.js 创建正方体，每个面添加文字标签
- [ ] 实现面点击检测：使用 Raycaster 检测点击的面
- [ ] 实现模型旋转动画：点击面后，相机平滑旋转到对应视角
- [ ] 实现边点击检测：检测点击的是哪条边（两个面的相交线）
- [ ] 实现边旋转逻辑：点击边后，模型旋转到对应角度
- [ ] UI 优化：控制器样式、位置、大小调整

**排期**：4-5 天

**实现思路**：
- 在 Canvas 中创建一个独立的 `Group`，包含 6 个面（PlaneGeometry + Text）
- 使用 `Html` 组件或 `TextGeometry` 在面上显示文字
- 使用 Raycaster 检测点击，判断点击的是哪个面或哪条边
- 相机旋转使用 `OrbitControls` 的 `setAzimuthalAngle` 和 `setPolarAngle`，或手动计算目标位置
- 旋转动画使用 `lerp` 平滑过渡，参考现有的聚焦动画逻辑

---

### 总体排期

| 功能 | 预计工期 | 优先级 | 依赖关系 |
|------|---------|--------|---------|
| 功能需求 1：零件定位与高亮 | 2-3 天 | 高 | 无 |
| 功能需求 2：爆炸滑块与结构树 | 3-4 天 | 中 | 功能需求 1（结构树定位） |
| 功能需求 3：3D 方向控制器 | 4-5 天 | 低 | 无 |

**总预计工期**：9-12 天（按顺序开发）或 7-9 天（并行开发功能 1 和 3）

**技术难点**：
- 零件节点映射的准确性（需要与后端数据结构对齐）
- 结构树大数据量的性能优化（虚拟滚动）
- 3D 方向控制器的交互体验（点击检测精度、动画流畅度）

---

*本文档基于实际项目开发经验总结，持续更新中...*

