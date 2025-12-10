import { useGLTF } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useLayoutEffect, ReactNode } from 'react'
import { normalizeModelToCenter } from '@/utils/normalizeModelToCenter'
import { Box3, Vector3, PerspectiveCamera } from 'three'
import { useSceneGround } from '@/contexts/SceneGroundContext'

export function SceneModel({ url, children }: { url: string; children?: ReactNode }) {
  const { scene } = useGLTF(url)
  const { camera, size } = useThree()
  const { setGroundLevel } = useSceneGround()

  useLayoutEffect(() => {
    if (!scene) return
    normalizeModelToCenter({
      scene,
      camera,
      canvasWidth: size.width,
      canvasHeight: size.height,
      fitRatio: 0.95,
      distanceFactor: 1.5,
    })

    // 将相机位置设置在场景内部，视角向下
    if (camera instanceof PerspectiveCamera) {
      // 注意：此时 normalizeModelToCenter 已经将模型居中到原点
      const box = new Box3().setFromObject(scene)
      if (!box.isEmpty()) {
        const center = box.getCenter(new Vector3())
        const size = box.getSize(new Vector3())
      
        const min = box.min
        const max = box.max
        
        // 设置场景模型的地面高度（边界框的最低点），供子组件使用
        setGroundLevel(min.y)

        // 计算相机位置，确保在场景边界内部
        // 使用场景边界框的 min/max 来确保相机不会超出边界
        // 相机高度：在场景上部的 70% 位置（确保在内部）
        const cameraY = min.y + size.y * 0.7

        // 相机X位置：向右偏移，但不超过场景右边界
        // 使用场景宽度的 30% 作为偏移，但确保不超过 max.x
        const xOffset = Math.min(size.x * 0.3, (max.x - center.x) * 0.8)
        const cameraX = center.x + xOffset

        // 相机Z位置：保持在中心
        const cameraZ = center.z

        // 设置相机位置，确保在场景内部
        camera.position.set(cameraX, cameraY, cameraZ)

        // 计算向右旋转后的目标点
        // 当前是90度，再向右旋转30度，总共120度
        const rotationAngle = Math.PI / 2 + Math.PI / 6 // 90度 + 30度 = 120度
        // 目标点距离：使用较小的值，确保在场景内部
        const lookDistance = Math.min(size.x * 0.3, size.z * 0.3)
        const targetX = center.x + Math.cos(rotationAngle) * lookDistance
        const targetZ = center.z + Math.sin(rotationAngle) * lookDistance
        const targetY = center.y - size.y * 0.2 // 稍微向下看

        // 让相机向下看向旋转后的目标点
        camera.lookAt(targetX, targetY, targetZ)

        // 恢复默认的 up 向量（Y 轴正方向）
        camera.up.set(0, 1, 0)

        camera.updateProjectionMatrix()
      }
    }
  }, [scene, camera, size, setGroundLevel])

  if (!scene) return null
  return (
    <group>
      <primitive object={scene as any} />
      {/* 机器人模型作为车间场景的子节点，继承车间的坐标系统 */}
      {children}
    </group>
  )
}
