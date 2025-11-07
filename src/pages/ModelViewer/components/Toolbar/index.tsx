import React from 'react'
import {
  FolderOpenOutlined,
  SaveOutlined,
  UploadOutlined,
  ReloadOutlined,
  DragOutlined,
  ZoomInOutlined,
  AppstoreOutlined,
  BorderOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import { useModelStore, useViewModeStore, useToolStore, type ToolType } from '@/stores'
import { openFile, saveFile } from '@/utils/fileUtils'
import './index.css'

interface ToolbarProps {
  onSettingsClick?: () => void
}

export default function Toolbar({ onSettingsClick }: ToolbarProps) {
  const activeTool = useToolStore((state) => state.activeTool)
  const setActiveTool = useToolStore((state) => state.setActiveTool)
  const models = useModelStore((state) => state.models)
  const viewMode = useViewModeStore((state) => state.viewMode)
  const setViewMode = useViewModeStore((state) => state.setViewMode)

  // 打开文件处理函数
  const handleOpenFile = async () => {
    await openFile()
  }

  // 保存文件处理函数
  const handleSave = async () => {
    if (models.length === 0) {
      useModelStore.getState().setError('没有可保存的模型')
      return
    }

    const currentModel = models[0]
    await saveFile(currentModel.modelPath, currentModel.name)
  }

  // 文件操作组
  const fileTools: Array<{ type: ToolType; icon: React.ReactNode; title: string; onClick?: () => void }> = [
    { type: 'folder', icon: <FolderOpenOutlined />, title: '打开文件', onClick: handleOpenFile },
    { type: 'save', icon: <SaveOutlined />, title: '保存', onClick: handleSave },
    { type: 'upload', icon: <UploadOutlined />, title: '导入' },
  ]

  // 视图操作组
  const viewTools: Array<{ type: ToolType; icon: React.ReactNode; title: string }> = [
    { type: 'rotate', icon: <ReloadOutlined />, title: '旋转' },
    { type: 'pan', icon: <DragOutlined />, title: '平移' },
    { type: 'zoom', icon: <ZoomInOutlined />, title: '缩放' },
  ]

  // 视图模式组
  const handleViewModeChange = (mode: 'wireframe' | 'shaded') => {
    setViewMode(mode)
    setActiveTool(mode === 'wireframe' ? 'grid' : 'view')
  }

  const modeTools: Array<{ type: ToolType; icon: React.ReactNode; title: string; onClick?: () => void }> = [
    { 
      type: 'grid', 
      icon: <AppstoreOutlined />, 
      title: '线框模式',
      onClick: () => handleViewModeChange('wireframe'),
    },
    { 
      type: 'view', 
      icon: <BorderOutlined />, 
      title: '着色视图',
      onClick: () => handleViewModeChange('shaded'),
    },
  ]

  return (
    <div className="model-viewer-toolbar">
      <div className="toolbar-section">
        {/* 文件操作组 */}
        <div className="toolbar-group">
          {fileTools.map((tool) => (
            <button
              key={tool.type}
              className="toolbar-btn"
              onClick={() => {
                setActiveTool(tool.type)
                tool.onClick?.()
              }}
              title={tool.title}
            >
              {tool.icon}
            </button>
          ))}
        </div>

        {/* 分隔线 */}
        <div className="toolbar-divider"></div>

        {/* 视图操作组 */}
        <div className="toolbar-group">
          {viewTools.map((tool) => (
            <button
              key={tool.type}
              className={`toolbar-btn ${activeTool === tool.type ? 'active' : ''}`}
              onClick={() => setActiveTool(tool.type)}
              title={tool.title}
            >
              {tool.icon}
            </button>
          ))}
        </div>

        {/* 分隔线 */}
        <div className="toolbar-divider"></div>

        {/* 视图模式组 */}
        <div className="toolbar-group">
          {modeTools.map((tool) => {
            const isActive = 
              (tool.type === 'grid' && viewMode === 'wireframe') ||
              (tool.type === 'view' && viewMode === 'shaded')
            
            return (
              <button
                key={tool.type}
                className={`toolbar-btn ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setActiveTool(tool.type)
                  tool.onClick?.()
                }}
                title={tool.title}
              >
                {tool.icon}
              </button>
            )
          })}
        </div>
      </div>

      {/* 底部设置按钮 */}
      <div className="toolbar-footer">
        <button
          className={`toolbar-btn ${activeTool === 'settings' ? 'active' : ''}`}
          onClick={() => {
            setActiveTool('settings')
            onSettingsClick?.()
          }}
          title="设置"
        >
          <SettingOutlined />
        </button>
      </div>
    </div>
  )
}

