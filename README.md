# 3D 模型查看器

基于 Electron + React + Three.js 构建的桌面 3D 模型查看器应用，支持加载和查看 GLTF/GLB 格式的 3D 模型。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Electron](https://img.shields.io/badge/Electron-33.2.0-9FEAF9?logo=electron)
![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react)
![Three.js](https://img.shields.io/badge/Three.js-0.180-000000?logo=three.js)

## ✨ 特性

- 🎨 **现代化 UI**: 基于 React + Ant Design 构建的优雅界面
- 🌓 **主题切换**: 支持亮色/暗色主题，自动同步系统设置
- 📁 **文件加载**: 通过菜单或快捷键快速打开本地 GLTF/GLB 模型文件
- 🎮 **交互控制**: 
  - 鼠标拖拽旋转、缩放、平移相机
  - 支持拖拽单个模型进行位置调整
  - 流畅的相机阻尼效果
- 💡 **光照控制**: 实时调整环境光和平行光强度和位置
- 🔄 **多模型支持**: 同时加载和查看多个 3D 模型
- 🎯 **自动居中**: 模型加载后自动居中到场景中心
- 📦 **资源管理**: 自动清理 Three.js 资源，防止内存泄漏

## 🛠️ 技术栈

### 核心框架
- **[Electron](https://www.electronjs.org/)**: 跨平台桌面应用框架
- **[React](https://react.dev/)**: UI 框架
- **[TypeScript](https://www.typescriptlang.org/)**: 类型安全的 JavaScript

### 3D 渲染
- **[Three.js](https://threejs.org/)**: 3D 图形库
- **[React Three Fiber](https://docs.pmnd.rs/react-three-fiber)**: Three.js 的 React 绑定
- **[@react-three/drei](https://github.com/pmndrs/drei)**: React Three Fiber 实用工具库

### 状态管理
- **[Zustand](https://github.com/pmndrs/zustand)**: 轻量级状态管理库

### UI 组件
- **[Ant Design](https://ant.design/)**: 企业级 UI 设计语言和组件库

### 构建工具
- **[Vite](https://vitejs.dev/)**: 下一代前端构建工具
- **[electron-vite](https://github.com/alex8088/electron-vite)**: Electron + Vite 集成方案

## 📦 安装

### 前置要求

- Node.js >= 18.0.0
- pnpm >= 8.0.0 (推荐) 或 npm >= 9.0.0

### 安装依赖

```bash
# 使用 pnpm (推荐)
pnpm install

# 或使用 npm
npm install
```

## 🚀 开发

```bash
# 启动开发服务器
pnpm dev

# 或
npm run dev
```

开发模式下会自动打开应用窗口，并启用热重载。

## 🏗️ 构建

```bash
# 构建应用
pnpm build

# 或
npm run build
```

构建完成后，应用将打包在 `dist-electron` 目录中。

## 📖 使用指南

### 打开模型文件

1. **通过菜单**: 点击菜单栏 `文件` → `打开模型文件`
2. **通过快捷键**: `Ctrl+O` (Windows/Linux) 或 `Cmd+O` (macOS)
3. **通过 IPC 调用**: 在开发者工具中执行 `window.ipcRenderer.invoke('open-model-file')`

### 相机控制

- **旋转**: 按住鼠标左键拖拽
- **缩放**: 鼠标滚轮
- **平移**: 按住鼠标右键拖拽

### 拖拽模型

- 点击模型后按住鼠标左键拖拽，可以调整模型在场景中的位置
- 拖拽模型时会自动禁用相机旋转，释放后恢复

### 调整光照

在右侧控制面板中：
- **环境光强度**: 调整整体场景亮度
- **平行光强度**: 调整主光源强度
- **平行光位置**: 分别调整 X、Y、Z 轴位置

### 主题切换

- **通过菜单**: `查看` → `切换主题` 或 `Ctrl+T`
- **通过菜单项**: `查看` → `暗色主题` / `亮色主题`

## 📁 项目结构

```
electron-vite-react/
├── electron/                 # Electron 相关代码
│   ├── main/                # 主进程代码
│   │   └── index.ts        # 主进程入口
│   └── preload/            # 预加载脚本
│       └── index.ts        # IPC 桥梁
├── src/                     # 渲染进程代码
│   ├── components/         # React 组件
│   │   └── 3DSimulator/   # 3D 场景相关组件
│   │       ├── Scene.tsx  # 场景设置（光照、相机控制）
│   │       ├── Model.tsx  # 单个模型组件
│   │       └── index.tsx  # 3D 模拟器主组件
│   ├── hooks/              # 自定义 Hooks
│   │   ├── useModelFile.ts         # 文件加载 Hook
│   │   ├── useModelAutoCenter.ts   # 模型自动居中 Hook
│   │   └── useDragModel.ts         # 模型拖拽 Hook
│   ├── stores/             # Zustand 状态管理
│   │   ├── useThemeStore.ts   # 主题状态
│   │   ├── useModelStore.ts   # 模型状态
│   │   ├── useLightStore.ts   # 光照状态
│   │   └── index.ts           # 统一导出
│   ├── contexts/           # React Context
│   │   └── ThemeContext.tsx  # 主题上下文（IPC 处理）
│   ├── pages/              # 页面组件
│   │   └── ModelViewer/    # 模型查看器页面
│   ├── router/             # 路由配置
│   └── App.tsx             # 根组件
├── docs/                   # 文档
│   └── project-explanation.md  # 项目架构说明
├── package.json
├── vite.config.ts          # Vite 配置
└── README.md
```

## 🏗️ 架构说明

### Electron 进程通信

项目采用 Electron 的标准架构：
- **Main Process**: 处理系统级操作（文件对话框、菜单等）
- **Renderer Process**: 运行 React 应用，处理 UI 渲染
- **Preload Script**: 安全地暴露 IPC API 给渲染进程

### 状态管理

使用 Zustand 进行状态管理，分为三个 Store：
- `useThemeStore`: 管理主题状态
- `useModelStore`: 管理模型列表和加载状态
- `useLightStore`: 管理光照配置

### 3D 渲染流程

1. 用户通过菜单打开文件
2. Main Process 读取文件并转换为 Buffer
3. 通过 IPC 发送到 Renderer Process
4. Renderer Process 将 Buffer 转换为 Blob URL
5. 使用 `useGLTF` 加载模型
6. 克隆场景对象（避免多个实例共享状态）
7. 自动居中并渲染到 Canvas

详细架构说明请参阅 [docs/project-explanation.md](./docs/project-explanation.md)

## 🔧 开发说明

### 代码规范

- 使用 TypeScript 进行类型检查
- 遵循 React Hooks 最佳实践
- 使用 ESLint 和 Prettier 保持代码风格一致

```bash
# 代码检查
pnpm lint

# 代码格式化
pnpm format
```

### 状态管理最佳实践

1. **总是使用选择器**: `useStore((state) => state.field)` 而不是 `useStore()`
2. **避免返回新对象**: 不要在 selector 中返回新对象
3. **在 useEffect 中使用 getState()**: 避免订阅导致的无限循环

### Three.js 资源管理

- 克隆场景对象，避免多个组件共享状态
- 组件卸载时清理几何体和材质，防止内存泄漏

## 🐛 常见问题

### Q: 为什么打开文件后没有显示模型？

A: 请检查：
1. 文件格式是否为 GLTF 或 GLB
2. 浏览器控制台是否有错误信息
3. 模型文件是否损坏

### Q: 拖拽模型时相机也在旋转？

A: 这可能是事件冒泡问题。确保在 `handlePointerDown` 中调用了 `event.stopPropagation()`。

### Q: 出现 "Maximum update depth exceeded" 错误？

A: 这通常是 Zustand store 使用不当导致的。确保：
1. 使用选择器订阅状态
2. 在 `useEffect` 中使用 `getState()` 而不是 selector
3. 避免在依赖数组中包含会变化的 store 方法

## 📝 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📚 相关资源

- [Electron 文档](https://www.electronjs.org/docs)
- [React 文档](https://react.dev)
- [Three.js 文档](https://threejs.org/docs)
- [React Three Fiber 文档](https://docs.pmnd.rs/react-three-fiber)
- [Zustand 文档](https://github.com/pmndrs/zustand)

---

Made with ❤️ using Electron, React, and Three.js
