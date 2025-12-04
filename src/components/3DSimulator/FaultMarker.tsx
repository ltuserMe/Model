import React, { useRef, useState } from 'react'
import { ThreeEvent, useFrame } from '@react-three/fiber'
import { Mesh, MeshStandardMaterial } from 'three'
import { Html } from '@react-three/drei'
import { ModelDialog } from './ModelDialog'

interface FaultInfo {
  faultTime: string
  faultType: string
  faultDescription: string
  faultSolution: string
  faultStatus: string
  faultSeverity: string
  faultPriority: string
}

interface FaultMarkerProps {
  /** 标记在模型局部坐标中的位置（通常是头顶） */
  position: [number, number, number]
  /** 小球基础半径（会在内部做一点缩放动画） */
  radius: number
  /** 状态：只有 error 时才显示，其他可以直接不渲染这个组件 */
  status?: string
  /** 故障信息（用于悬浮提示） */
  faultInfo?: FaultInfo
  /** 模型路径 */
  modelPath?: string
  /** 点击小球时的回调 */
  onMarkerClick?: (modelPath?: string) => void
}

export const FaultMarker: React.FC<FaultMarkerProps> = ({
  position,
  radius,
  status,
  faultInfo,
  modelPath,
  onMarkerClick,
}) => {
  // 不是故障就不渲染
  // if (status !== 'error') return null

  const markerRef = useRef<Mesh | null>(null)
  const [markerHovered, setMarkerHovered] = useState(false)
  const [cardHovered, setCardHovered] = useState(false)
  const hovered = markerHovered || cardHovered

  const timeRef = useRef(0)
  const statusColor = {
    error: '#ff4d4f',
    warning: '#faad14',
    success: '#52c41a',
  }
  const statusText = {
    error: '故障告警',
    warning: '故障警告',
    success: '正常',
  }

  // 呼吸动画：发光 + 轻微缩放
  useFrame((_, delta) => {
    if (!markerRef.current) return
    timeRef.current += delta * 1.2 // 这里的 1.2 控制整体速度

    const t = timeRef.current
    const wave = (Math.sin(t * 1) + 1) / 2 // 0~1，频率 4 可自行调整

    const mat = markerRef.current.material as MeshStandardMaterial
    if (mat) {
      // 亮度 0.8~2.0
      mat.emissiveIntensity = 0.8 + wave * 1.2
    }

    const baseScale = 1
    const scaleAmp = 0.2 // 缩放振幅
    const s = baseScale + scaleAmp * (wave - 0.5) * 2 // 0.7~1.3
    markerRef.current.scale.set(s, s, s)
  })

  return (
    <mesh
      ref={markerRef}
      position={position}
      onPointerOver={e => {
        e.stopPropagation()
        setMarkerHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={e => {
        e.stopPropagation()
        setMarkerHovered(false)
        document.body.style.cursor = 'default'
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        console.log('modelPath组件', modelPath)
        e.stopPropagation()
        onMarkerClick?.(modelPath)
      }}
    >
      {/* 球体 */}
      <sphereGeometry args={[radius, 16, 16]} />
      {/* 皮肤 */}
      <meshStandardMaterial
        color={statusColor[status as keyof typeof statusColor]}
        emissive={statusColor[status as keyof typeof statusColor]}
        emissiveIntensity={1.5}
      />

      {hovered && (
        <Html occlude={false}>
          <div
            style={{
              minWidth: 140,
              maxWidth: 220,
              padding: '6px 10px',
              borderRadius: 6,
              background: 'linear-gradient(135deg, #1f2933, #111827)', // 深色工业风背景
              border: '1px solid rgba(148, 163, 184, 0.6)', // 灰蓝边框
              boxShadow: '0 8px 18px rgba(0, 0, 0, 0.45)', // 下方阴影
              color: '#e5e7eb',
              fontSize: 12,
              //   lineHeight: 1.4,
              whiteSpace: 'normal',
            }}
            onMouseEnter={() => setCardHovered(true)}
            onMouseLeave={() => setCardHovered(false)}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                width: '100%',
                height: '100%',
                justifyContent: 'center',

                marginBottom: 4,
                color: '#f97316', // 橙色强调文字
                fontSize: 11,
                letterSpacing: '0.08em',
                wordWrap: 'normal',
              }}
            >
              ● {statusText[status as keyof typeof statusText]}
            </div>

            <div style={{ fontWeight: 500 }}>{faultInfo?.faultDescription ?? '设备故障'}</div>

            {faultInfo?.faultType && (
              <div style={{ marginTop: 2, fontSize: 11, color: '#9ca3af' }}>
                类型：{faultInfo.faultType}
              </div>
            )}

            {faultInfo?.faultTime && (
              <div style={{ marginTop: 2, fontSize: 10, color: '#6b7280' }}>
                时间：{faultInfo.faultTime}
              </div>
            )}
          </div>
        </Html>
      )}
    </mesh>
  )
}
