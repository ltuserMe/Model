import { createContext, useContext, useState, useRef } from 'react'
import { Environment, OrbitControls } from '@react-three/drei'
import { useLightStore } from '@/stores'
import { useCanvasResize } from '@/hooks/useCanvasResize'

interface InteractionContextType {
  isDragging: boolean
  setIsDragging: (v: boolean) => void
  controlsRef: React.RefObject<any>
}

const InteractionContext = createContext<InteractionContextType>({
  isDragging: false,
  setIsDragging: () => {},
  controlsRef: { current: null },
})

export function useInteraction() {
  return useContext(InteractionContext)
}

export function Scene() {
  const [isDragging, setIsDragging] = useState(false)
  const controlsRef = useRef<any>(null)
  const isUpdatingRef = useRef(false) // 防止 onChange 递归的标志位
  const lightConfig = useLightStore(state => state.lightConfig)
  console.log('🚀 ~ lightConfig:', lightConfig)

  // 监听 Canvas 尺寸变化，在 CSS 过渡期间平滑处理
  useCanvasResize(controlsRef)

  return (
    <InteractionContext.Provider value={{ isDragging, setIsDragging, controlsRef }}>
      {/* 地面：长50、宽30的长方形 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[80, 40]} />
        <meshStandardMaterial color="#808080" />
      </mesh>
      <color attach="background" args={['#1a1a1a']} />

      <ambientLight intensity={lightConfig.ambientIntensity} />
      <directionalLight
        position={lightConfig.directionalPosition}
        intensity={lightConfig.directionalIntensity}
      />
      {/* <Environment preset="warehouse" /> */}
      <OrbitControls
        ref={controlsRef}
        enabled={!isDragging}
        enableDamping
        dampingFactor={0.05}
        // 1. 俯仰角限制：-10°（微俯视）到 60°（俯视+微仰视），避免钻地/翻背
        minPolarAngle={Math.PI * 0.1} // 约-10°（弧度制）
        maxPolarAngle={Math.PI * 0.4} // 约60°（弧度制）
        // 2. 方位角限制：默认360°旋转（允许看车间四周），如需限制±180°可打开下面两行
        minAzimuthAngle={-Math.PI} // 左限-180°
        maxAzimuthAngle={Math.PI} // 右限180°
        // 3. 相机距离限制（相对于车间中心）：最近5米，最远30米（适配50×30车间）
        minDistance={5}
        maxDistance={60}
        // 禁用旋转
        // enableRotate={false}
        // 4. 禁止相机平移（可选：工业监控更适合“围绕车间旋转查看”，平移容易跑偏）

        enablePan={true}
        // 平移在相机视角平面内（前后左右），而不是屏幕空间
        screenSpacePanning={false}
        // 5. 旋转速度（优化操作体验，避免太快）
        rotateSpeed={0.8}
        // 6. 缩放速度
        zoomSpeed={1.2}
        // 7. 限制相机平移范围（地面是 80x40，中心在 [0,0,0]）
        onChange={() => {
          if (!controlsRef.current || isUpdatingRef.current) return
          const target = controlsRef.current.target
          const panLimitX = 5 // 地面宽度的一半
          const panLimitZ = 0 // 地面长度的一半
          target.x = Math.max(-panLimitX, Math.min(panLimitX, target.x))
          target.z = Math.max(-panLimitZ, Math.min(panLimitZ, target.z))
        }}
      />
      {/* <Environment preset="city" /> */}
    </InteractionContext.Provider>
  )
}
