# 项目架构与实现详解

## 📚 目录

1. [项目整体架构](#项目整体架构)
2. [Electron 架构](#electron-架构)
3. [React 状态管理](#react-状态管理)
4. [Three.js 3D 渲染](#threejs-3d-渲染)
5. [关键代码实现](#关键代码实现)
6. [为什么这样设计](#为什么这样设计)

---

## 项目整体架构

### 技术栈组合

```
Electron (桌面应用框架)
  ├── Main Process (Node.js) - 处理系统操作
  └── Renderer Process (Chromium) - 显示 UI
         │
         ▼
React (UI 框架) + Vite (构建工具)
  ├── React Components (JSX)
  ├── Zustand (状态管理)
  └── React Router (路由)
         │
         ▼
Three.js (3D 图形库)
  ├── @react-three/fiber (React 绑定)
  ├── @react-three/drei (工具库)
  └── GLTF Loader (模型加载)
```

### 核心概念

**Electron**: 将网页应用打包成桌面应用
- Main Process: 主进程，运行 Node.js，可以访问文件系统
- Renderer Process: 渲染进程，运行 Chromium，显示网页界面

**React**: 构建用户界面的 JavaScript 库
- 组件化开发
- 声明式编程
- 虚拟 DOM

**Three.js**: 3D 图形库
- WebGL 的封装
- 场景、相机、渲染器
- 几何体、材质、光照

---

## Electron 架构

### 进程间通信 (IPC)

#### 1. Main Process (`electron/main/index.ts`)

```typescript
// Main Process 职责：
// 1. 创建应用窗口
// 2. 处理系统级操作（文件系统、菜单等）
// 3. 接收 Renderer 的 IPC 消息并响应

// 创建窗口
async function createWindow() {
  win = new BrowserWindow({
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.mjs'),
    },
  })
}

// 监听 IPC 消息
ipcMain.on('theme-changed', (_, theme) => {
  currentTheme = theme
  updateMenuTheme(theme)
})

// 发送消息到 Renderer
win?.webContents.send('model-file-selected', fileData)
```

**为什么需要 Main Process？**
- 安全：Renderer Process 运行在沙箱环境，无法直接访问文件系统
- 权限：只有 Main Process 可以访问系统 API
- 隔离：即使网页被攻击，也无法直接操作系统

#### 2. Preload Script (`electron/preload/index.ts`)

```typescript
// Preload 的作用：
// 1. 在 Renderer 和 Main 之间架起桥梁
// 2. 安全地暴露 API 给 Renderer

contextBridge.exposeInMainWorld('ipcRenderer', {
  on: (...args) => ipcRenderer.on(...args),
  off: (...args) => ipcRenderer.off(...args),
  send: (...args) => ipcRenderer.send(...args),
  invoke: (...args) => ipcRenderer.invoke(...args),
})
```

**为什么需要 Preload？**
- 安全隔离：`contextIsolation: true` 时，Renderer 和 Main 完全隔离
- 控制暴露：只暴露必要的 API
- 类型安全：可以在 Preload 中定义 TypeScript 类型

#### 3. IPC 通信流程

```
Renderer (React) 
  ↓ window.ipcRenderer.invoke('open-file')
Preload (Bridge)
  ↓ ipcRenderer.invoke()
Main Process
  ↓ dialog.showOpenDialog()
Main Process
  ↓ return fileData
Preload
  ↓ resolve promise
Renderer
  ↓ 处理文件，加载模型
```

---

## React 状态管理

### 为什么使用 Zustand？

1. **简单**: 比 Redux 简单，比 Context API 高效
2. **性能**: 只订阅需要的状态，避免不必要的重渲染
3. **TypeScript**: 完美的类型支持

### Zustand Store 设计

#### 1. Theme Store

```typescript
export const useThemeStore = create<ThemeStore>((set) => ({
  theme: getInitialTheme(),
  
  setTheme: (newTheme, skipIpc = false) => {
    set({ theme: newTheme })
    localStorage.setItem('theme-mode', newTheme)
    // 只在非 IPC 触发时发送 IPC，避免循环
    if (!skipIpc && window.ipcRenderer) {
      window.ipcRenderer.send('theme-changed', newTheme)
    }
  },
}))
```

#### 2. 在组件中使用

```typescript
// ✅ 正确：使用选择器，只订阅 theme
const theme = useThemeStore((state) => state.theme)

// ❌ 错误：订阅整个 store
const store = useThemeStore()

// ✅ 正确：获取 action
const setTheme = useThemeStore((state) => state.setTheme)
```

#### 3. 避免无限循环

**问题：**
```typescript
// ❌ 错误：会导致循环
useEffect(() => {
  setTheme('dark')
}, [setTheme])  // setTheme 变化 → effect 执行 → setTheme 调用 → store 更新 → 组件重渲染 → ...
```

**解决：**
```typescript
// ✅ 正确：使用 getState()
useEffect(() => {
  const handleThemeChange = (newTheme) => {
    useThemeStore.getState().setTheme(newTheme, true)
  }
}, [])  // 空依赖数组
```

---

## Three.js 3D 渲染

### React Three Fiber (R3F)

**R3F 是什么？**
- Three.js 的 React 绑定
- 让 Three.js 代码看起来像 React 组件
- 自动管理场景、相机、渲染器

#### 1. Canvas 组件

```typescript
<Canvas camera={{ position: [0, 0, 5] }}>
  <ambientLight intensity={0.5} />
  <directionalLight position={[10, 10, 5]} />
  <OrbitControls />
  {models.map((model) => (
    <Model key={model.id} modelPath={model.modelPath} />
  ))}
</Canvas>
```

#### 2. 模型加载与渲染

```typescript
export function Model({ modelPath }) {
  // 1. 加载 GLTF 模型
  const gltf = useGLTF(modelPath)
  
  // 2. 克隆场景（重要！避免共享状态）
  const clonedScene = useMemo(() => {
    return gltf.scene.clone()
  }, [gltf.scene])
  
  // 3. 渲染
  return (
    <mesh>
      <primitive object={clonedScene} />
    </mesh>
  )
}
```

**为什么需要克隆？**
- `useGLTF` 会缓存模型
- 多个组件使用同一个 `modelPath` 时，会得到同一个对象
- 不克隆的话，修改一个模型的 position 会影响所有模型

#### 3. 模型拖拽原理

```
1. 创建垂直于相机视线的平面
2. 鼠标移动时，从相机发出射线
3. 射线与平面相交，得到 3D 空间中的点
4. 根据鼠标移动距离，更新模型位置
```

---

## 关键代码实现

### 1. 文件加载流程

```
用户点击菜单
  ↓
Main Process: dialog.showOpenDialog()
  ↓
用户选择文件
  ↓
Main Process: fs.readFile() 读取 Buffer
  ↓
Main Process: send('model-file-selected', { path, buffer })
  ↓
Renderer: on('model-file-selected')
  ↓
convertBufferToBlobUrl(buffer)  // Buffer → Blob URL
  ↓
useModelStore.getState().addModel(blobUrl, originalPath)
  ↓
React 组件重渲染，显示新模型
```

**为什么使用 Blob URL？**
- `useGLTF` 需要一个 URL 来加载模型
- 本地文件路径 (`file://`) 有安全限制
- Blob URL 可以绕过限制，直接在浏览器中加载

### 2. 状态管理流程

```typescript
// 1. 定义 Store
export const useModelStore = create((set) => ({
  models: [],
  addModel: (path, originalPath) => {
    set((state) => ({
      models: [...state.models, newModel],
    }))
  },
}))

// 2. 订阅状态
const models = useModelStore((state) => state.models)

// 3. 修改状态
useModelStore.getState().addModel(path, originalPath)

// 4. React 自动重渲染
```

---

## 为什么这样设计

### 1. 安全隔离

```
Renderer (沙箱) → IPC → Main Process (有权限)
```

**好处：**
- 即使网页被 XSS 攻击，也无法直接操作系统
- 只有 Main Process 可以访问敏感资源

### 2. 性能优化

**状态管理：**
- 使用 selector 只订阅需要的状态
- 避免返回新对象（如 `{ a, b }`）

**3D 渲染：**
- 使用 `useMemo` 缓存克隆的场景
- 组件卸载时清理 Three.js 资源

### 3. 代码组织

```
stores/     - Zustand 状态管理
hooks/      - 自定义 Hooks
components/ - React 组件
contexts/   - React Context（仅用于 IPC）
pages/      - 页面组件
```

**设计原则：**
- 单一职责
- 关注点分离
- 可复用

---

## 总结

### 关键技术点

1. **Electron IPC**: 主进程和渲染进程安全通信
2. **Zustand**: 简单高效的状态管理
3. **React Three Fiber**: Three.js 的 React 绑定
4. **Blob URL**: 在浏览器中加载本地文件

### 最佳实践

1. ✅ 总是使用 selector 订阅 Zustand store
2. ✅ 在 useEffect 中使用 `getState()` 而不是 selector
3. ✅ 克隆 Three.js 对象，避免共享状态
4. ✅ 清理 Three.js 资源，防止内存泄漏
