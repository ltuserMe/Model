import { useRef, useEffect, useState, useCallback, useLayoutEffect } from 'react'
import { Environment, OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { Box3, PerspectiveCamera } from 'three'

export function Scene() {
  const controlsRef = useRef<any>(null)
  const isUpdatingRef = useRef(false) // 防止 onChange 递归的标志位
  const { scene, size, camera, gl } = useThree()
  const lastSize = useRef(size) // 缓存上一次尺寸，避免重复计算
  const [panLimits, setPanLimits] = useState({ minX: 0, maxX: 5, minZ: 0, maxZ: 5 })
  // 仅当尺寸变化超过阈值时执行（替代防抖）
  const handleSizeChange = useCallback(() => {
    // 跳过微小尺寸变化（如滚动条显示/隐藏），但确保宽高比变化时更新
    const widthDiff = Math.abs(size.width - lastSize.current.width)
    const heightDiff = Math.abs(size.height - lastSize.current.height)
    const aspectChanged = 
      Math.abs((size.width / size.height) - (lastSize.current.width / lastSize.current.height)) > 0.001
    
    // 如果尺寸变化很小且宽高比没有明显变化，则跳过
    if (widthDiff < 10 && heightDiff < 10 && !aspectChanged) return

    // 1. 更新相机宽高比 + 投影矩阵（核心：解决错位）
    if (camera instanceof PerspectiveCamera) {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      ;(camera as PerspectiveCamera).aspect = size.width / size.height
      camera.updateProjectionMatrix()
    }

    // 2. 更新渲染器尺寸 + 像素比
    gl.setSize(size.width, size.height)
    gl.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    // 3. 重新适配模型（如车间模型居中）
    // updateModelFit()

    // 更新缓存
    lastSize.current = size
  }, [size, camera, gl])
  // 监听 Canvas 尺寸变化，在 CSS 过渡期间平滑处理
  // useCanvasResize(controlsRef)
  // 监听 size 变化（R3F 自动触发，无需手动绑定 resize）
  useLayoutEffect(() => {
    handleSizeChange()
  }, [handleSizeChange])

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
      <color attach="background" args={['#0F172A']} />
      {/* 环境光 */}
      <ambientLight intensity={0.5} color="#FFFFFF" />
      {/* 定向光 */}
      <directionalLight
        /* 定向光位置 */
        position={[10, 5, 15]}
        /* 定向光强度 */
        intensity={0.8}
        /* 定向光投射阴影 */
        castShadow
        /* 定向光阴影贴图大小 */
        shadow-mapSize={[2048, 2048]}
      />

      <Environment preset="warehouse" intensity={0.5} />
      <OrbitControls
        ref={controlsRef}
        target={[0, 0, 30]} // 关键：旋转中心指向模型重心（模型已居中到原点），相机从前方看向这里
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
        enablePan={true}
        // 平移在相机视角平面内（前后左右），而不是屏幕空间
        screenSpacePanning={false}
        // 5. 旋转速度（优化操作体验，避免太快）
        rotateSpeed={0.6}
        // 6. 缩放速度
        zoomSpeed={1.2}
        // 7. 限制相机平移范围，保持在场景内部
        onChange={() => {
          if (!controlsRef.current || isUpdatingRef.current) return
          const target = controlsRef.current.target
          // 使用动态计算的平移限制，基于场景实际边界框

          target.x = Math.max(panLimits.minX + 5, Math.min(panLimits.maxX - 7, target.x))
          target.z = Math.max(panLimits.minZ + 5, Math.min(panLimits.maxZ - 7, target.z))
        }}
      />
    </>
  )
}
