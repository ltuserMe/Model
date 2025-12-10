import { useGLTF, OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import { normalizeModelToCenter } from '@/utils/normalizeModelToCenter'

export function SceneModel({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  const { camera, size } = useThree()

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
  }, [scene, camera, size])

  if (!scene) return null
  return (
    <>
      <primitive object={scene} />
      {/* 可选：如果你想单独控制场景视角，可以在这里放 OrbitControls；
          否则继续用你 Scene.tsx 里的 OrbitControls。 */}
    </>
  )
}