import { useGLTF } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useLayoutEffect, ReactNode, useRef } from 'react'
import { normalizeModelToCenter } from '@/utils/normalizeModelToCenter'
import { Box3, Vector3, PerspectiveCamera } from 'three'
import { useSceneGround } from '@/contexts/SceneGroundContext'

export function SceneModel({ url, children }: { url: string; children?: ReactNode }) {
  const { scene } = useGLTF(url)
  const { camera, size } = useThree()
  const { setGroundLevel } = useSceneGround()
  const isInitializedRef = useRef(false) // 跟踪是否已经初始化居中
  const originalMaxDimRef = useRef<number>(0) // 保存原始最大尺寸
  const initialScaleRef = useRef<number>(1) // 保存初始缩放比例
  const groundLevelSetRef = useRef(false) // 跟踪是否已经设置过 groundLevel
  const cameraPositionSetRef = useRef(false) // 跟踪是否已经设置过相机位置

  useLayoutEffect(() => {
    if (!scene) return
    
    const box = new Box3().setFromObject(scene)
    if (box.isEmpty()) return

    const isFirstTime = !isInitializedRef.current

    if (isFirstTime) {
      // 首次加载：执行完整的居中、缩放和相机调整
      // 在居中之前保存原始尺寸
      const originalSize = box.getSize(new Vector3())
      originalMaxDimRef.current = Math.max(originalSize.x, originalSize.y, originalSize.z)
      
      normalizeModelToCenter({
        scene,
        camera,
        canvasWidth: size.width,
        canvasHeight: size.height,
        fitRatio: 0.95,
        distanceFactor: 1.5,
      })
      
      // 保存初始缩放比例
      initialScaleRef.current = scene.scale.x
      isInitializedRef.current = true
    } else {
      // 窗口大小变化：只更新缩放和相机，不重新居中
      if (camera instanceof PerspectiveCamera && size.width && size.height) {
        // 使用保存的原始尺寸重新计算缩放比例
        const maxDim = originalMaxDimRef.current
        
        // 重新计算缩放比例（基于新的窗口尺寸和原始尺寸）
        const fovRad = (camera.fov * Math.PI) / 180
        const aspect = size.width / size.height
        const camDist = maxDim * 1.5
        const visibleH = 2 * Math.tan(fovRad / 2) * camDist
        const visibleW = visibleH * aspect
        const scale = Math.min(visibleW, visibleH) * 0.95 / maxDim
        
        // 只更新缩放，不改变位置（模型已经居中）
        scene.scale.set(scale, scale, scale)
        
        // 更新相机宽高比
        // eslint-disable-next-line react-hooks/exhaustive-deps
        ;(camera as PerspectiveCamera).aspect = aspect
        camera.updateProjectionMatrix()
      }
    }

    // 将相机位置设置在场景内部，视角向下
    // 只在首次加载时设置相机位置，避免窗口大小变化时覆盖 OrbitControls 的限制
    if (camera instanceof PerspectiveCamera && !cameraPositionSetRef.current) {
      // 注意：此时 normalizeModelToCenter 已经将模型居中到原点
      const updatedBox = new Box3().setFromObject(scene)
      if (!updatedBox.isEmpty()) {
        const center = updatedBox.getCenter(new Vector3())
        const modelSize = updatedBox.getSize(new Vector3())

        const min = updatedBox.min
        const max = updatedBox.max

        // 设置场景模型的地面高度（边界框的最低点），供子组件使用
        // 只在首次加载时设置，避免窗口大小变化时频繁更新导致机器人模型错位
        if (!groundLevelSetRef.current) {
          setGroundLevel(min.y)
          groundLevelSetRef.current = true
        }

        // 将相机放在模型最前面，朝向内部
        // 相机高度：在场景中部偏上（约 60% 高度），适合从前方看向内部
        const cameraY = min.y + modelSize.y * 0.6

        // 相机X位置：在场景中心（左右居中）
        const cameraX = center.x

        // 相机Z位置：放在模型最前面（Z 轴最大值的稍前方）
        // 使用场景深度的 1.2 倍作为距离，确保在模型前方
        const cameraZ = max.z + modelSize.z * 0.2

        // 设置相机位置：在模型前方
        camera.position.set(cameraX, cameraY, cameraZ)

        // 让相机朝向场景内部（看向场景中心）
        camera.lookAt(center.x, center.y, center.z)

        // 恢复默认的 up 向量（Y 轴正方向）
        camera.up.set(0, 1, 0)

        camera.updateProjectionMatrix()
        cameraPositionSetRef.current = true
      }
    }
  }, [scene, camera, size, setGroundLevel])

  if (!scene) return null
  return (
    <group>
      <primitive object={scene as any} />
      {/* 机器人模型 */}
      {children}
    </group>
  )
}
