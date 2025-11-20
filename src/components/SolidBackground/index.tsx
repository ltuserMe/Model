import './index.css'

interface SolidBackgroundProps {
  color?: string
}

export default function SolidBackground({ color = '#000000' }: SolidBackgroundProps) {
  return (
    <div 
      className="solid-background"
      style={{ backgroundColor: color }}
    />
  )
}


