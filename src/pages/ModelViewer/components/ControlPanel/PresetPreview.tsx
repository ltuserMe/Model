import React, { useMemo } from 'react'
import { BackgroundPreset } from '@/stores/useBackgroundStore'
import './PresetPreview.css'

interface PresetPreviewProps {
  preset: BackgroundPreset
  isActive?: boolean
}

export default function PresetPreview({ preset, isActive }: PresetPreviewProps) {
  const { color, animation } = preset

  // 将十六进制颜色转换为 rgba
  const hexToRgba = useMemo(() => {
    return (hex: string, alpha: number) => {
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      return `rgba(${r}, ${g}, ${b}, ${alpha})`
    }
  }, [])

  // 生成网格背景
  const gridStyle = useMemo(() => ({
    backgroundImage: `
      linear-gradient(${hexToRgba(color, animation.gridOpacity)} 1px, transparent 1px),
      linear-gradient(90deg, ${hexToRgba(color, animation.gridOpacity)} 1px, transparent 1px)
    `,
    backgroundSize: `${Math.min(animation.gridSize, 20)}px ${Math.min(animation.gridSize, 20)}px`,
  }), [color, animation.gridOpacity, animation.gridSize, hexToRgba])

  // 生成光晕
  const orbs = useMemo(() => {
    const result = []
    if (animation.orbCount >= 1) {
      result.push({ color, position: 'top-left', size: 'large', delay: 0 })
    }
    if (animation.orbCount >= 2) {
      result.push({ color, position: 'bottom-right', size: 'medium', delay: 2 })
    }
    if (animation.orbCount >= 3) {
      result.push({ color, position: 'center', size: 'small', delay: 4 })
    }
    return result
  }, [animation.orbCount, color])

  // 生成粒子连接线（固定角度，避免随机导致重新渲染）
  const lines = useMemo(() => {
    const lineCount = animation.trianglesEnabled ? 6 : 4
    const result = []
    for (let i = 0; i < lineCount; i++) {
      const angle = (i * 360) / lineCount
      const distance = Math.min(animation.lineLinkedDistance * 0.25, 20) // 缩放以适应预览
      result.push({
        angle,
        distance,
        opacity: animation.lineLinkedOpacity.min + 
          (animation.lineLinkedOpacity.max - animation.lineLinkedOpacity.min) * (0.3 + i * 0.1),
        index: i,
      })
    }
    return result
  }, [animation.trianglesEnabled, animation.lineLinkedDistance, animation.lineLinkedOpacity])

  const centerSize = useMemo(() => 
    (animation.particleSize.min + animation.particleSize.max) / 2 * 0.7, 
    [animation.particleSize]
  )

  const particleSize = useMemo(() => 
    (animation.particleSize.min + animation.particleSize.max) / 2 * 0.5, 
    [animation.particleSize]
  )

  return (
    <div className="preset-preview-container">
      {/* 网格背景 */}
      <div className="preset-grid-bg" style={gridStyle} />
      
      {/* 光晕 */}
      {orbs.map((orb, index) => (
        <div
          key={index}
          className={`preset-orb preset-orb-${orb.position} preset-orb-${orb.size}`}
          style={{
            background: `radial-gradient(circle, ${hexToRgba(orb.color, 0.5)} 0%, ${hexToRgba(orb.color, 0.3)} 40%, transparent 70%)`,
            animationDelay: `${orb.delay}s`,
          }}
        />
      ))}

      {/* 粒子连接线和粒子 */}
      <svg className="preset-lines" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        {/* 连接线 */}
        {lines.map((line) => {
          const centerX = 50
          const centerY = 50
          const radian = (line.angle * Math.PI) / 180
          const endX = centerX + Math.cos(radian) * line.distance
          const endY = centerY + Math.sin(radian) * line.distance
          
          return (
            <line
              key={`line-${line.index}`}
              x1={centerX}
              y1={centerY}
              x2={endX}
              y2={endY}
              stroke={color}
              strokeWidth="1"
              opacity={line.opacity}
              className="preset-line"
              style={{
                animationDelay: `${line.index * 0.2}s`,
              }}
            />
          )
        })}
        
        {/* 三角形连接（如果启用） */}
        {animation.trianglesEnabled && lines.length >= 3 && (
          <polygon
            points={`${50 + Math.cos(0) * lines[0].distance},${50 + Math.sin(0) * lines[0].distance} ${50 + Math.cos((120 * Math.PI) / 180) * lines[1].distance},${50 + Math.sin((120 * Math.PI) / 180) * lines[1].distance} ${50 + Math.cos((240 * Math.PI) / 180) * lines[2].distance},${50 + Math.sin((240 * Math.PI) / 180) * lines[2].distance}`}
            fill={color}
            opacity={animation.trianglesOpacity * 3}
            className="preset-triangle"
          />
        )}
        
        {/* 中心粒子 */}
        <circle
          cx="50"
          cy="50"
          r={centerSize}
          fill={color}
          opacity="0.8"
          className="preset-center-dot"
        />
        
        {/* 周围粒子 */}
        {lines.map((line) => {
          const centerX = 50
          const centerY = 50
          const radian = (line.angle * Math.PI) / 180
          const x = centerX + Math.cos(radian) * line.distance
          const y = centerY + Math.sin(radian) * line.distance
          
          return (
            <circle
              key={`particle-${line.index}`}
              cx={x}
              cy={y}
              r={particleSize}
              fill={color}
              opacity="0.7"
              className="preset-particle"
              style={{
                animationDelay: `${line.index * 0.3}s`,
              }}
            />
          )
        })}
      </svg>
    </div>
  )
}

