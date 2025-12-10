import { useRef, useEffect, useState } from 'react'
import { Environment, OrbitControls, useTexture } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useLightStore } from '@/stores'
import { useCanvasResize } from '@/hooks/useCanvasResize'
import { Box3, Vector3 } from 'three'

export function Scene() {
  const controlsRef = useRef<any>(null)
  const isUpdatingRef = useRef(false) // 防止 onChange 递归的标志位
  const lightConfig = useLightStore(state => state.lightConfig)
  const { scene } = useThree()
  const [panLimits, setPanLimits] = useState({ minX: 0, maxX: 5, minZ: 0, maxZ: 5 })

  // 监听 Canvas 尺寸变化，在 CSS 过渡期间平滑处理
  useCanvasResize(controlsRef)

  // 计算场景边界框并设置平移限制
  // 使用 useLayoutEffect 确保在渲染后、浏览器绘制前计算，此时模型已经居中
  useEffect(() => {
    if (!scene || scene.children.length === 0) return
    
    // 延迟一下，确保 SceneModel 的 normalizeModelToCenter 已经执行完成
    const timer = setTimeout(() => {
      // 查找场景中的模型对象
      let modelObject = null
      for (const child of scene.children) {
        // 查找有几何体的对象或者有子对象的组
        if (child.children.length > 0 || (child as any).geometry) {
          modelObject = child
          break
        }
      }
      
      // 如果没找到，尝试使用整个场景或者第一个子对象
      if (!modelObject && scene.children.length > 0) {
        modelObject = scene.children[0]
      }
      
      if (!modelObject) return

      // 计算边界框（此时模型应该已经通过 normalizeModelToCenter 居中到原点了）
      const box = new Box3().setFromObject(modelObject)
      if (box.isEmpty()) return

      const center = box.getCenter(new Vector3())
      const size = box.getSize(new Vector3())

      // 根据实际边界框计算平移限制（模型已经居中，不需要额外偏移）
      // 留一些边距确保在内部
      const margin = 0.1 // 10% 的边距
      const sizeX = box.max.x - box.min.x
      const sizeZ = box.max.z - box.min.z
      
      const limits = {
        minX: box.min.x + sizeX * margin,
        maxX: box.max.x - sizeX * margin,
        minZ: box.min.z + sizeZ * margin,
        maxZ: box.max.z - sizeZ * margin,
      }
      
      setPanLimits(limits)
    }, 100) // 延迟 100ms 确保模型已经加载并居中
    
    return () => clearTimeout(timer)
  }, [scene])

  return (
    <>
      {/* 地面：长50、宽30的长方形 */}
      {/* <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}> */}
        {/* <planeGeometry args={[80, 40]} />
        <meshStandardMaterial
          color="#27272A"
          roughness={0.8}
          metalness={0.2}
          // map={useTexture('/textures/floor.jpg').map}
        /> */}
      {/* </mesh> */}
      <color attach="background" args={['#0F172A']} />
      {/* 环境光 */}
      <ambientLight intensity={1} color="#FFFFFF" />
      {/* 定向光 */}
      <directionalLight
        /* 定向光位置 */
        position={[10, 5, 15]}
        /* 定向光强度 */
        intensity={3}
        /* 定向光投射阴影 */
        // castShadow
        /* 定向光阴影贴图大小 */
        // shadow-mapSize={[2048, 2048]}
      />
      {/* <Environment preset="warehouse" /> */}
      <Environment preset="warehouse" intensity={0.5} />
      <OrbitControls
        ref={controlsRef}
        target={[0, 0, -10]}   // 关键：旋转中心指向模型重心（模型已居中到原点）
        enableDamping
        dampingFactor={0.05}
        // 1. 俯仰角限制：由于相机向下看，调整角度范围以适应内部视角
        minPolarAngle={Math.PI * 0.05} // 约9°（弧度制），允许稍微向上看
        maxPolarAngle={Math.PI * 0.5} // 约90°（弧度制），完全向下看
        // 2. 方位角限制：默认360°旋转（允许看车间四周），如需限制±180°可打开下面两行
        minAzimuthAngle={-Math.PI} // 左限-180°
        maxAzimuthAngle={Math.PI} // 右限180°
        // 3. 相机距离限制：限制在场景内部，根据场景大小调整
        minDistance={0.1}
        maxDistance={10}
        // 禁用旋转
        // enableRotate={false}
        // 4. 允许相机平移，但限制在场景内部

        enablePan={true}
        // 平移在相机视角平面内（前后左右），而不是屏幕空间
        screenSpacePanning={false}
        // 5. 旋转速度（优化操作体验，避免太快）
        rotateSpeed={0.8}
        // 6. 缩放速度
        zoomSpeed={1.2}
        // 7. 限制相机平移范围，保持在场景内部
        onChange={() => {
          if (!controlsRef.current || isUpdatingRef.current) return
          const target = controlsRef.current.target
          // 使用动态计算的平移限制，基于场景实际边界框
          
          target.x = Math.max(panLimits.minX + 5, Math.min(panLimits.maxX - 7, target.x))
          target.z = Math.max(panLimits.minZ +5, Math.min(panLimits.maxZ - 7, target.z))
        }}
      />
      {/* <Environment preset="city" /> */}
    </>
  )
}
