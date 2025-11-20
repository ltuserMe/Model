import './index.css'

interface GradientBackgroundProps {
  color?: string
}

export default function GradientBackground({ color = '#00d9ff' }: GradientBackgroundProps) {
  // 将十六进制颜色转换为 rgba
  const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  // 生成相近的颜色（用于渐变）
  const getRelatedColor = (hex: string, offset: number) => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    const newR = Math.max(0, Math.min(255, r + offset))
    const newG = Math.max(0, Math.min(255, g + offset))
    const newB = Math.max(0, Math.min(255, b + offset))
    return `rgba(${newR}, ${newG}, ${newB}, 0.3)`
  }

  return (
    <div className="gradient-background">
      <div 
        className="gradient-orb orb-1"
        style={{
          background: `radial-gradient(circle, ${hexToRgba(color, 0.3)} 0%, ${hexToRgba(color, 0.2)} 30%, transparent 70%)`,
        }}
      />
      <div 
        className="gradient-orb orb-2"
        style={{
          background: `radial-gradient(circle, ${getRelatedColor(color, -20)} 0%, ${getRelatedColor(color, -40)} 30%, transparent 70%)`,
        }}
      />
      <div 
        className="gradient-orb orb-3"
        style={{
          background: `radial-gradient(circle, ${hexToRgba(color, 0.25)} 0%, ${hexToRgba(color, 0.15)} 30%, transparent 70%)`,
        }}
      />
    </div>
  )
}


