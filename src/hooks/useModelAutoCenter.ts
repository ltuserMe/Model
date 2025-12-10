import { useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { Box3, Vector3, type Object3D } from 'three'
import { useSceneGround } from '@/contexts/SceneGroundContext'

interface UseModelAutoCenterOptions {
  /** 模型对象 */
  model: Object3D | null
  /** 距离系数，默认 2.5 */
  distanceFactor?: number
  /** 是否启用自动居中 */
  enabled?: boolean
  /** 位置偏移量 避免重叠 */
  positionOffset?: [number, number, number]
  /** 模型旋转 */
  rotation?: [number, number, number]
}
export function useModelAutoCenter({
  model,
  distanceFactor = 2.5,
  enabled = true,
  positionOffset = [0, 0, 0],
  rotation = [0, 0, 0],
}: UseModelAutoCenterOptions) {
  const { camera } = useThree()
  const { groundLevel } = useSceneGround()
  const meshRef = useRef<Object3D>(null)

  useLayoutEffect(() => {
    if (!enabled || !model || !meshRef.current) return

    const box = new Box3()
    box.setFromObject(model)
    if (box.isEmpty()) return
    const min = box.min
    const modelSize = box.getSize(new Vector3())
    const maxDim = Math.max(modelSize.x, modelSize.y, modelSize.z)
    const distance = maxDim * distanceFactor

    // 将模型中心移动到原点，然后加上位置偏移，避免重叠
    if (meshRef.current) {
      meshRef.current.position.x = positionOffset[0]
      meshRef.current.position.z = positionOffset[2]
      // Y 用"底部贴地"：根据场景模型的地面高度定位
      // 如果场景模型的地面高度已设置，使用它；否则使用 0
      const groundY = groundLevel !== null ? groundLevel : 0
      meshRef.current.position.y = -min.y + groundY + positionOffset[1]
    }
    if (meshRef.current && rotation) {
      meshRef.current.rotation.set(rotation[0], rotation[1], rotation[2])
    }
    // 调整相机位置
    if (positionOffset[0] === 0 && positionOffset[1] === 0 && positionOffset[2] === 0) {
      camera.position.set(0, 0, distance)
      camera.lookAt(0, 0, 0)
      camera.updateProjectionMatrix()
    }
  }, [model, camera, distanceFactor, enabled, positionOffset, rotation, groundLevel])

  return meshRef
}
