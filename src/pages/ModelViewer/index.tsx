import React, { useState } from 'react'
import { Layout } from 'antd'
import Header from './components/Header'
import Toolbar from './components/Toolbar'
import ControlPanel from './components/ControlPanel'
import './index.css'
import ThreeDSimulator from '@/components/3DSimulator'
import AnimatedBackground from '@/components/AnimatedBackground'
import ParticleBackground from '@/components/ParticleBackground'
import GridBackground from '@/components/GridBackground'
import GradientBackground from '@/components/GradientBackground'
import SolidBackground from '@/components/SolidBackground'
import { useBackgroundStore } from '@/stores'

const { Content } = Layout

const ModelViewer = () => {
  const [showControlPanel, setShowControlPanel] = useState(false)
  const backgroundType = useBackgroundStore((state) => state.backgroundType)
  const customColor = useBackgroundStore((state) => state.customColor)
  const particleCount = useBackgroundStore((state) => state.particleCount)
  const speed = useBackgroundStore((state) => state.speed)
  const animationConfig = useBackgroundStore((state) => state.animationConfig)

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
            {/* 根据选择的背景类型显示不同的背景 */}
            {backgroundType === 'animated' && (
              <AnimatedBackground 
                particleCount={particleCount} 
                speed={speed} 
                color={customColor}
                animationConfig={animationConfig}
              />
            )}
            {backgroundType === 'particles' && (
              <ParticleBackground particleCount={particleCount} speed={speed} color={customColor} />
            )}
            {backgroundType === 'grid' && (
              <GridBackground color={customColor} />
            )}
            {backgroundType === 'gradient' && (
              <GradientBackground color={customColor} />
            )}
            {backgroundType === 'solid' && (
              <SolidBackground color={customColor} />
            )}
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
