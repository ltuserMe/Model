import './index.css'

interface GridBackgroundProps {
  color?: string
}

export default function GridBackground({ color = '#00d9ff' }: GridBackgroundProps) {
  // 将十六进制颜色转换为 rgba
  const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  return (
    <div 
      className="grid-background"
      style={{
        backgroundImage: `
          linear-gradient(${hexToRgba(color, 0.15)} 1px, transparent 1px),
          linear-gradient(90deg, ${hexToRgba(color, 0.15)} 1px, transparent 1px)
        `,
      }}
    />
  )
}


