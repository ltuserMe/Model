import React from 'react'
import { 
  UndoOutlined, 
  RedoOutlined, 
  FullscreenOutlined
} from '@ant-design/icons'
import { useModelStore } from '@/stores'
import logoImg from '@/assets/logo.png'
import './index.css'

export default function Header() {
  const models = useModelStore((state) => state.models)
  const currentModel = models.length > 0 ? models[0] : null

  return (
    <div className="model-viewer-header">
      {/* 左侧：Logo 和面包屑导航 */}
      <div className="header-left">
        <div className="header-logo">
          <img src={logoImg} alt="Logo" className="logo-img" />
        </div>
        <a href="#" className="breadcrumb-link">项目</a>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">
          {currentModel ? currentModel.name : '未加载模型'}
        </span>
      </div>
      
      {/* 工具栏 */}
      <div className="header-right">
        <button className="header-btn" title="撤销">
          <UndoOutlined />
        </button>
        <button className="header-btn" title="重做">
          <RedoOutlined />
        </button>
        <button className="header-btn" title="适应视图">
          <FullscreenOutlined />
        </button>
      </div>
    </div>
  )
}

