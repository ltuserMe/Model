# 项目重构说明

## 重构概述

项目已从 **Electron 桌面应用**重构为**纯 Web 应用**，主要变化：

1. ✅ 移除了 Electron 相关代码和配置
2. ✅ 移除了本地文件打开功能
3. ✅ 移除了控制面板和工具栏
4. ✅ 移除了动态背景组件
5. ✅ 改为从后端 API 加载模型
6. ✅ 简化了页面结构

## 已完成的重构内容

### 1. 配置文件更新

- **package.json**
  - 移除了 `electron`、`electron-builder`、`electron-updater` 等依赖
  - 移除了 `vite-plugin-electron` 相关插件
  - 添加了 `axios` 用于 API 请求
  - 更新了项目名称和描述
  - 简化了构建脚本（移除了 `electron-builder`）

- **vite.config.ts**
  - 移除了 `vite-plugin-electron` 插件
  - 移除了 Electron 相关的构建配置
  - 更新了 `base` 路径为 `/`（Web 应用）
  - 简化了服务器配置

- **src/router/index.tsx**
  - 从 `createHashRouter` 改为 `createBrowserRouter`（Web 应用使用标准路由）

### 2. 新增文件

- **src/services/api.ts**
  - API 服务层，封装了后端接口调用
  - 包含模型列表、单个模型获取等接口
  - 支持环境变量配置 API 基础 URL

- **src/hooks/useModelLoader.ts**
  - Hook 用于在组件挂载时自动加载模型列表

- **.env.example**
  - 环境变量配置示例文件

### 3. 修改的文件

- **src/stores/useModelStore.ts**
  - 完全重构，从本地文件管理改为 API 数据管理
  - 新增 `loadModels()` 和 `loadModel()` 方法
  - 移除了 `addModel()`、`useModelFile()` 等本地文件相关方法

- **src/components/3DSimulator/index.tsx**
  - 移除了 `useModelFile()` hook
  - 改用 `useModelLoader()` 自动加载模型列表

- **src/pages/ModelViewer/index.tsx**
  - 大幅简化，移除了所有控制面板、工具栏、背景组件
  - 现在只是一个简单的容器，直接渲染 3D 模拟器

- **src/pages/ModelViewer/index.css**
  - 简化了样式，移除了背景相关的样式

## 需要后端提供的 API 接口

### 1. 获取模型列表

```
GET /api/models?page=1&pageSize=10&search=关键词
```

**响应格式：**
```json
{
  "models": [
    {
      "id": "model-1",
      "name": "模型名称",
      "url": "/models/model-1.glb",
      "thumbnail": "/thumbnails/model-1.jpg",
      "description": "模型描述",
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 100,
  "page": 1,
  "pageSize": 10
}
```

### 2. 获取单个模型

```
GET /api/models/:id
```

**响应格式：**
```json
{
  "id": "model-1",
  "name": "模型名称",
  "url": "/models/model-1.glb",
  "thumbnail": "/thumbnails/model-1.jpg",
  "description": "模型描述",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**注意：**
- `url` 可以是相对路径（如 `/models/model-1.glb`）或完整 URL（如 `https://cdn.example.com/models/model-1.glb`）
- 如果是相对路径，前端会自动拼接 `VITE_API_BASE_URL`

## 环境变量配置

在项目根目录创建 `.env` 文件：

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

生产环境可以设置为：

```env
VITE_API_BASE_URL=https://api.yourdomain.com/api
```

## 下一步操作

1. **安装新依赖**
   ```bash
   pnpm install
   ```

2. **配置环境变量**
   - 复制 `.env.example` 为 `.env`
   - 根据实际后端地址修改 `VITE_API_BASE_URL`

3. **启动开发服务器**
   ```bash
   pnpm dev
   ```

4. **构建生产版本**
   ```bash
   pnpm build
   ```

## 已移除但可能需要的功能

如果后续需要以下功能，可以考虑重新添加：

- **模型列表页面**：显示所有可用模型，支持搜索、分页
- **模型详情页**：显示模型信息、缩略图等
- **用户认证**：如果需要登录才能查看模型
- **模型上传**：如果需要用户上传模型

## 注意事项

1. **CORS 配置**：确保后端 API 允许前端域名的跨域请求
2. **模型文件大小**：大模型文件可能需要优化加载策略（分块加载、CDN 等）
3. **错误处理**：当前已实现基本的错误处理，可根据需要扩展
4. **加载状态**：已实现加载动画，可根据需要调整

## 保留的核心功能

✅ 3D 模型渲染（React Three Fiber）  
✅ 模型自动居中  
✅ 模型拖拽  
✅ 相机控制（OrbitControls）  
✅ 光照配置  
✅ 视图模式切换（线框模式等）  

## 技术栈

- **前端框架**：React 18 + TypeScript
- **3D 渲染**：React Three Fiber + Three.js
- **状态管理**：Zustand
- **HTTP 客户端**：Axios
- **构建工具**：Vite
- **路由**：React Router DOM

