import React, { useState } from 'react'
import { Layout } from 'antd'
import Header from './components/Header'
import Toolbar from './components/Toolbar'
import ControlPanel from './components/ControlPanel'
import './index.css'
import ThreeDSimulator from '@/components/3DSimulator'
import AnimatedBackground from '@/components/AnimatedBackground'

const { Content } = Layout

const ModelViewer = () => {
  const [showControlPanel, setShowControlPanel] = useState(false)

  return (
    <Layout
      style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      {/* 顶部栏 */}
      <Header />

      <Layout
        style={{ flex: 1, display: 'flex', flexDirection: 'row', minHeight: 0, overflow: 'hidden' }}
      >
        {/* 左侧工具栏 */}
        <Toolbar onSettingsClick={() => setShowControlPanel(!showControlPanel)} />

        {/* 控制面板 - 点击设置按钮后显示 */}
        {showControlPanel && (
          <ControlPanel onClose={() => setShowControlPanel(false)} />
        )}

        {/* 主视图区 */}
        <Content
          style={{
            flex: 1,
            position: 'relative',
            padding: 0,
            overflow: 'hidden',
            height: '100%',
            minHeight: 0,
          }}
        >
          <div className="viewer-area">
            {/* 动画背景（网格 + 光晕 + 粒子） */}
            <AnimatedBackground particleCount={80} speed={0.5} />
            <div className="canvas-container">
              <div className="canvas-placeholder">
                <ThreeDSimulator />
              </div>
            </div>
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}

export default ModelViewer
