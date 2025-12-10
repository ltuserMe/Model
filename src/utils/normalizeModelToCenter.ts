import { Box3, Vector3, PerspectiveCamera, Object3D } from 'three'

export function normalizeModelToCenter({
  scene,
  camera,
  canvasWidth,
  canvasHeight,
  fitRatio = 0.95,
  distanceFactor = 1.5,
}: {
  scene: Object3D
  camera: THREE.Camera
  canvasWidth: number
  canvasHeight: number
  fitRatio?: number
  distanceFactor?: number
}) {
  if (!scene) return null
  const box = new Box3().setFromObject(scene)
  if (box.isEmpty()) return null

  const center = box.getCenter(new Vector3())
  const size = box.getSize(new Vector3())
  const maxDim = Math.max(size.x, size.y, size.z)

  // 重心对齐世界原点
  scene.position.sub(center)

  // 缩放并调整相机
  if (camera instanceof PerspectiveCamera && canvasWidth && canvasHeight) {
    const fovRad = (camera.fov * Math.PI) / 180
    const aspect = canvasWidth / canvasHeight
    const camDist = maxDim * distanceFactor
    const visibleH = 2 * Math.tan(fovRad / 2) * camDist
    const visibleW = visibleH * aspect
    const scale = Math.min(visibleW, visibleH) * fitRatio / maxDim
    scene.scale.set(scale, scale, scale)

    const scaled = maxDim * scale
    camera.position.set(scaled * 0.8, scaled * 0.6, scaled * 0.8)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()

  }
  return { center, size, maxDim }
}