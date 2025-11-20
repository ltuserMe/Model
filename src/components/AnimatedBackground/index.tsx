import { useCallback } from 'react'
import Particles from 'react-particles'
import { loadSlim } from 'tsparticles-slim'
import type { Engine } from 'tsparticles-engine'
import type { Container } from 'tsparticles-engine'
import './index.css'

import { AnimationConfig } from '@/stores/useBackgroundStore'

interface AnimatedBackgroundProps {
  particleCount?: number
  speed?: number
  color?: string
  animationConfig?: AnimationConfig | null
}

// 默认动画配置
const defaultAnimationConfig: AnimationConfig = {
  lineLinkedDistance: 200,
  lineLinkedOpacity: { min: 0.15, max: 0.4 },
  trianglesEnabled: true,
  trianglesOpacity: 0.05,
  particleSize: { min: 1, max: 4 },
  gridSize: 40,
  gridOpacity: 0.15,
  orbCount: 3,
  direction: 'none',
  attractEnabled: true,
  attractStrength: { rotateX: 600, rotateY: 1200 },
  opacityAnimSpeed: 1.5,
  sizeAnimSpeed: 3,
}

export default function AnimatedBackground({
  particleCount = 80,
  speed = 0.5,
  color = '#00d9ff',
  animationConfig = null,
}: AnimatedBackgroundProps) {
  const config = animationConfig || defaultAnimationConfig
  // 将十六进制颜色转换为 rgba
  const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  // 生成相近的颜色数组
  const getColorVariations = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return [
      hex,
      `#${Math.max(0, Math.min(255, r - 20)).toString(16).padStart(2, '0')}${Math.max(0, Math.min(255, g - 20)).toString(16).padStart(2, '0')}${Math.max(0, Math.min(255, b - 20)).toString(16).padStart(2, '0')}`,
      `#${Math.max(0, Math.min(255, r - 40)).toString(16).padStart(2, '0')}${Math.max(0, Math.min(255, g - 40)).toString(16).padStart(2, '0')}${Math.max(0, Math.min(255, b - 40)).toString(16).padStart(2, '0')}`,
      `#${Math.max(0, Math.min(255, r + 20)).toString(16).padStart(2, '0')}${Math.max(0, Math.min(255, g + 20)).toString(16).padStart(2, '0')}${Math.max(0, Math.min(255, b + 20)).toString(16).padStart(2, '0')}`,
      `#${Math.max(0, Math.min(255, r + 40)).toString(16).padStart(2, '0')}${Math.max(0, Math.min(255, g + 40)).toString(16).padStart(2, '0')}${Math.max(0, Math.min(255, b + 40)).toString(16).padStart(2, '0')}`,
    ]
  }
  const particlesInit = useCallback(async (engine: Engine) => {
    await loadSlim(engine)
  }, [])

  const particlesLoaded = useCallback(async (_container: Container | undefined) => {
    // 粒子加载完成后的回调
  }, [])

  const colorVariations = getColorVariations(color)

  return (
    <div className="animated-background">
      {/* 科技网格背景 */}
      <div 
        className="grid-background"
        style={{
          backgroundImage: `
            linear-gradient(${hexToRgba(color, config.gridOpacity)} 1px, transparent 1px),
            linear-gradient(90deg, ${hexToRgba(color, config.gridOpacity)} 1px, transparent 1px)
          `,
          backgroundSize: `${config.gridSize}px ${config.gridSize}px`,
        }}
      />
      
      {/* 动态渐变光晕 */}
      {config.orbCount >= 1 && (
        <div 
          className="gradient-orb orb-1"
          style={{
            background: `radial-gradient(circle, ${hexToRgba(color, 0.3)} 0%, ${hexToRgba(color, 0.2)} 30%, transparent 70%)`,
          }}
        />
      )}
      {config.orbCount >= 2 && (
        <div 
          className="gradient-orb orb-2"
          style={{
            background: `radial-gradient(circle, ${hexToRgba(colorVariations[1], 0.3)} 0%, ${hexToRgba(colorVariations[2], 0.2)} 30%, transparent 70%)`,
          }}
        />
      )}
      {config.orbCount >= 3 && (
        <div 
          className="gradient-orb orb-3"
          style={{
            background: `radial-gradient(circle, ${hexToRgba(colorVariations[3], 0.25)} 0%, ${hexToRgba(color, 0.15)} 30%, transparent 70%)`,
          }}
        />
      )}

      {/* 粒子系统 */}
      <Particles
        id="tsparticles"
        init={particlesInit}
        loaded={particlesLoaded}
        className="particle-background"
        style={{ pointerEvents: 'none' }}
        options={{
          background: {
            color: {
              value: 'transparent',
            },
          },
          fpsLimit: 120,
          particles: {
            number: {
              value: particleCount,
              density: {
                enable: true,
                value_area: 800,
              },
            },
            color: {
              value: colorVariations,
            },
            shape: {
              type: 'circle',
            },
            opacity: {
              value: { min: 0.3, max: 0.8 },
              random: true,
              anim: {
                enable: true,
                speed: config.opacityAnimSpeed,
                opacity_min: 0.2,
                sync: false,
              },
            },
            size: {
              value: { min: config.particleSize.min, max: config.particleSize.max },
              random: true,
              anim: {
                enable: true,
                speed: config.sizeAnimSpeed,
                size_min: config.particleSize.min * 0.5,
                sync: false,
              },
            },
            line_linked: {
              enable: true,
              distance: config.lineLinkedDistance,
              color: {
                value: color,
              },
              opacity: { min: config.lineLinkedOpacity.min, max: config.lineLinkedOpacity.max },
              width: 1,
              triangles: {
                enable: config.trianglesEnabled,
                opacity: config.trianglesOpacity,
              },
            },
            move: {
              enable: true,
              speed: speed,
              direction: config.direction,
              random: config.direction === 'none',
              straight: config.direction !== 'none',
              out_mode: 'out',
              bounce: false,
              attract: {
                enable: config.attractEnabled,
                rotateX: config.attractStrength.rotateX,
                rotateY: config.attractStrength.rotateY,
              },
            },
          },
          interactivity: {
            detect_on: 'canvas',
            events: {
              onhover: {
                enable: false,
              },
              onclick: {
                enable: false,
              },
              resize: {
                enable: true,
                delay: 400, // 延迟 400ms 响应 resize，避免在 CSS 过渡期间频繁更新
              },
            },
          },
          retina_detect: true,
        }}
      />
    </div>
  )
}

