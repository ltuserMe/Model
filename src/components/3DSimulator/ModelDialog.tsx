import { Modal, Slider } from 'antd'
import React, { Suspense, useEffect, useLayoutEffect, useRef, useState, useMemo, useCallback } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF, OrbitControls } from '@react-three/drei'
import { Box3, EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, Object3D, OrthographicCamera, Raycaster, Vector2, Vector3 } from 'three'
import './ModelDialog.css'

function ModelPreview({
  modelPath,
  explodeValue,
}: {
  modelPath: string
  explodeValue: number
}) {
  const gltf = useGLTF(modelPath)
  const groupRef = useRef<Group>(null)
  const meshesRef = useRef<Mesh[]>([])
  const originalPositionsRef = useRef<Map<Mesh, Vector3>>(new Map())
  const meshCentersLocalRef = useRef<Map<Mesh, Vector3>>(new Map())
  const modelCenterRef = useRef<Vector3>(new Vector3(0, 0, 0))
  
  const originalMaterialsRef = useRef<Map<Mesh, any>>(new Map())
  const selectedPartRef = useRef<Mesh | null>(null)
  const edgesLineRef = useRef<LineSegments | null>(null)
  const controlsRef = useRef<any>(null)
  const [selectedPart, setSelectedPart] = useState<Mesh | null>(null)
  // ✅ 关键：聚焦目标改为 ref 存储，避免状态残留触发重渲染
  const focusTargetRef = useRef<{
    position: Vector3
    lookAt: Vector3
    frustumSize: number
  } | null>(null)
  const isFocusingRef = useRef(false) // 仅控制聚焦动画过程

  const clonedScene = useMemo(() => {
    if (!gltf.scene) return null
    const cloned = gltf.scene.clone()
    cloned.scale.set(0.007, 0.007, 0.007)

    const box = new Box3().setFromObject(cloned)
    const center = box.getCenter(new Vector3())
    modelCenterRef.current = center

    const meshes: Mesh[] = []
    const originalPositions = new Map<Mesh, Vector3>()
    const originalMaterials = new Map<Mesh, any>()
    cloned.traverse((child: Object3D) => {
      if (child instanceof Mesh && child.geometry) {
        meshes.push(child)
        originalPositions.set(child, child.position.clone())
        if (child.material) {
          originalMaterials.set(child, child.material)
          if (Array.isArray(child.material)) {
            child.material = child.material.map((mat: any) => mat.clone())
          } else {
            child.material = child.material.clone()
          }
        }
      }
    })
    meshesRef.current = meshes
    originalPositionsRef.current = originalPositions
    originalMaterialsRef.current = originalMaterials
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🚀 找到', meshes.length, '个 Mesh，模型中心:', center)
    }
    
    return cloned
  }, [gltf.scene])

  useLayoutEffect(() => {
    if (!clonedScene || !groupRef.current) return

    const box = new Box3().setFromObject(clonedScene)
    if (box.isEmpty()) return

    const center = box.getCenter(new Vector3())
    groupRef.current.position.x = -center.x
    groupRef.current.position.y = -center.y
    groupRef.current.position.z = -center.z
    groupRef.current.updateMatrixWorld(true)
  }, [clonedScene])

  useLayoutEffect(() => {
    if (!clonedScene || !groupRef.current) return

    groupRef.current.updateMatrixWorld(true)
    const meshCentersLocal = new Map<Mesh, Vector3>()
    
    meshesRef.current.forEach(mesh => {
      const originalLocalPos = originalPositionsRef.current.get(mesh)
      if (!originalLocalPos) return
      
      mesh.position.copy(originalLocalPos)
      mesh.updateMatrixWorld(true)
      
      const meshBox = new Box3().setFromObject(mesh)
      if (meshBox.isEmpty()) return
      
      const meshCenterWorld = meshBox.getCenter(new Vector3())
      const meshCenterLocal = new Vector3()
      meshCenterLocal.copy(meshCenterWorld)
      groupRef.current.worldToLocal(meshCenterLocal)
      
      meshCentersLocal.set(mesh, meshCenterLocal)
    })
    
    meshCentersLocalRef.current = meshCentersLocal
    
    if (process.env.NODE_ENV === 'development') {
      let upCount = 0
      let downCount = 0
      let centerCount = 0
      meshCentersLocal.forEach((center) => {
        if (center.y > 0.1) upCount++
        else if (center.y < -0.1) downCount++
        else centerCount++
      })
      console.log('🚀 Mesh 分布:', { 向上: upCount, 向下: downCount, 中心附近: centerCount })
      
      if (downCount === 0 && upCount > 0) {
        console.warn('⚠️ 警告：没有检测到向下方向的 Mesh，可能是坐标计算问题')
        let count = 0
        meshCentersLocal.forEach((center, mesh) => {
          if (count < 3) {
            console.log(`🚀 Mesh ${count} 坐标:`, {
              name: mesh.name || 'unnamed',
              center: { x: center.x.toFixed(3), y: center.y.toFixed(3), z: center.z.toFixed(3) }
            })
            count++
          }
        })
      }
    }
  }, [clonedScene])

  const explodeIntensityRef = useRef(0)
  explodeIntensityRef.current = (explodeValue / 100) * 30

  useFrame((state, delta) => {
    if (!clonedScene) return

    const explodeIntensity = explodeIntensityRef.current
    const { camera } = state
    
    // ✅ 核心修改1：仅依赖 ref 控制聚焦，与组件状态彻底解耦
    if (isFocusingRef.current && focusTargetRef.current) {
      const target = focusTargetRef.current
      const ease = 0.08
      
      // 计算当前与目标的误差
      const positionDistance = camera.position.distanceTo(target.position)
      const frustumDistance = Math.abs(frustumSizeRef.current - target.frustumSize)
      const isFinish = positionDistance < 0.05 && frustumDistance < 0.05
      
      if (!isFinish) {
        // 聚焦过程中：仅更新相机位置（不干预 Controls.target）
        camera.position.lerp(target.position, ease)
        
        // 正交相机视锥体更新
        if (camera instanceof OrthographicCamera) {
          const aspect = state.size.width / state.size.height
          frustumSizeRef.current += (target.frustumSize - frustumSizeRef.current) * ease
          camera.left = -frustumSizeRef.current * aspect / 2
          camera.right = frustumSizeRef.current * aspect / 2
          camera.top = frustumSizeRef.current / 2
          camera.bottom = -frustumSizeRef.current / 2
          camera.updateProjectionMatrix()
        }
      } else {
        // ✅ 聚焦完成：彻底终止聚焦逻辑
        isFocusingRef.current = false
        focusTargetRef.current = null // 清空目标，避免后续干扰
        // 最终校准相机位置（仅一次）
        camera.position.copy(target.position)
        // 让 Controls 接管 target，不再手动设置
        if (controlsRef.current) {
          controlsRef.current.update()
        }
      }
    }

    // 爆炸效果逻辑（保留不变）
    if (explodeIntensity === 0) {
      meshesRef.current.forEach(mesh => {
        const originalLocalPos = originalPositionsRef.current.get(mesh)
        if (originalLocalPos) {
          mesh.position.copy(originalLocalPos)
          mesh.updateMatrix()
        }
      })
      return
    }

    meshesRef.current.forEach(mesh => {
      // ✅ 优化：选中的零件爆炸时不位移，避免旋转时干扰视觉
      if (mesh === selectedPartRef.current) return

      const originalLocalPos = originalPositionsRef.current.get(mesh)
      const meshCenterLocal = meshCentersLocalRef.current.get(mesh)

      if (!originalLocalPos || !meshCenterLocal) return

      const direction = meshCenterLocal.clone()
      const distance = direction.length()

      if (distance > 0.001) {
        direction.normalize()
      } else {
        const seed = mesh.uuid ? parseInt(mesh.uuid.slice(0, 8), 16) : 0
        direction.set(
          (seed % 100 - 50) / 100,
          ((seed >> 8) % 100 - 50) / 100,
          ((seed >> 16) % 100 - 50) / 100
        ).normalize()
      }

      const distanceFactor = distance * 2.5 + 3
      const offset = direction.multiplyScalar(explodeIntensity * distanceFactor)
      const newLocalPos = originalLocalPos.clone().add(offset)
      mesh.position.copy(newLocalPos)
      mesh.updateMatrix()
    })
    
    // 结构线跟随选中零件（优化矩阵同步）
    if (edgesLineRef.current && selectedPartRef.current) {
      edgesLineRef.current.matrix.copy(selectedPartRef.current.matrix)
      edgesLineRef.current.matrixWorld.copy(selectedPartRef.current.matrixWorld)
      edgesLineRef.current.matrixAutoUpdate = false
    }
  })

  const { size, camera, gl } = useThree()
  const frustumSizeRef = useRef(10)
  const raycasterRef = useRef(new Raycaster())
  const mouseRef = useRef(new Vector2())
  
  // ✅ 核心修改2：选中零件时，使用 ref 存储聚焦目标，不触发组件重渲染
  const handleSelectPart = useCallback((part: Mesh) => {
    // 还原上一个选中零件
    if (selectedPartRef.current) {
      const originalMat = originalMaterialsRef.current.get(selectedPartRef.current)
      if (originalMat) {
        if (Array.isArray(selectedPartRef.current.material)) {
          selectedPartRef.current.material.forEach((mat: any) => mat.dispose())
        } else {
          (selectedPartRef.current.material as any).dispose()
        }
        selectedPartRef.current.material = originalMat
      }
    }
    
    selectedPartRef.current = part
    setSelectedPart(part)
    
    // 零件变色
    const originalMat = originalMaterialsRef.current.get(part)
    if (originalMat && part.material) {
      if (Array.isArray(part.material)) {
        part.material = part.material.map((mat: any) => {
          const newMat = mat.clone()
          if (newMat instanceof MeshStandardMaterial) {
            newMat.color.set(0xff4400)
            newMat.emissive.set(0x220000)
          }
          return newMat
        })
      } else {
        const newMat = (part.material as any).clone()
        if (newMat instanceof MeshStandardMaterial) {
          newMat.color.set(0xff4400)
          newMat.emissive.set(0x220000)
        }
        part.material = newMat
      }
    }
    
    // 清理旧结构线
    if (edgesLineRef.current) {
      edgesLineRef.current.geometry.dispose()
      ;(edgesLineRef.current.material as LineBasicMaterial).dispose()
      groupRef.current?.remove(edgesLineRef.current)
      edgesLineRef.current = null
    }
    
    // 创建新结构线
    if (part.geometry) {
      const edgesGeometry = new EdgesGeometry(part.geometry)
      const edgesMaterial = new LineBasicMaterial({ 
        color: 0x00ffff, 
        linewidth: 2,
        transparent: true,
        opacity: 0.9
      })
      const edgesLine = new LineSegments(edgesGeometry, edgesMaterial)
      edgesLine.matrix.copy(part.matrix)
      edgesLine.matrixWorld.copy(part.matrixWorld)
      edgesLine.matrixAutoUpdate = false
      edgesLineRef.current = edgesLine
      groupRef.current?.add(edgesLine)
    }
    
    // 计算聚焦目标
    const partBox = new Box3().setFromObject(part)
    if (partBox.isEmpty()) return
    
    const partCenterWorld = new Vector3()
    partBox.getCenter(partCenterWorld)
    
    const partSize = new Vector3()
    partBox.getSize(partSize)
    const maxDim = Math.max(partSize.x, partSize.y, partSize.z)
    const cameraDistance = maxDim * 2.5
    
    // ✅ 用 ref 存储目标，不触发状态更新
    focusTargetRef.current = {
      position: partCenterWorld.clone().add(new Vector3(0, 0, cameraDistance)),
      lookAt: partCenterWorld.clone(),
      frustumSize: maxDim * 1.5,
    }
    isFocusingRef.current = true // 启动聚焦动画
    
    // 同步 Controls.target 到零件中心（仅初始化一次）
    if (controlsRef.current) {
      controlsRef.current.target.copy(partCenterWorld)
      controlsRef.current.update()
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🎯 零件聚焦完成，Controls 接管旋转')
    }
  }, [])
  
  // ✅ 核心修改3：重置视角时，同样使用 ref 控制
  const resetView = useCallback(() => {
    // 还原零件状态
    if (selectedPartRef.current) {
      const originalMat = originalMaterialsRef.current.get(selectedPartRef.current)
      if (originalMat) {
        if (Array.isArray(selectedPartRef.current.material)) {
          selectedPartRef.current.material.forEach((mat: any) => mat.dispose())
        } else {
          (selectedPartRef.current.material as any).dispose()
        }
        selectedPartRef.current.material = originalMat
      }
      selectedPartRef.current = null
    }
    
    // 清理结构线
    if (edgesLineRef.current) {
      edgesLineRef.current.geometry.dispose()
      ;(edgesLineRef.current.material as LineBasicMaterial).dispose()
      groupRef.current?.remove(edgesLineRef.current)
      edgesLineRef.current = null
    }
    
    setSelectedPart(null)
    // 用 ref 存储全局聚焦目标
    focusTargetRef.current = {
      position: new Vector3(0, 0, 20),
      lookAt: new Vector3(0, 0, 0),
      frustumSize: 10,
    }
    isFocusingRef.current = true // 启动全局聚焦
    
    // 同步 Controls.target 到世界中心
    if (controlsRef.current) {
      controlsRef.current.target.copy(new Vector3(0, 0, 0))
      controlsRef.current.update()
    }
  }, [])
  
  const handleDoubleClick = useCallback((event: MouseEvent) => {
    if (!groupRef.current || !clonedScene) return
    
    const rect = gl.domElement.getBoundingClientRect()
    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    
    raycasterRef.current.setFromCamera(mouseRef.current, camera)
    const intersects = raycasterRef.current.intersectObjects(meshesRef.current, true)
    
    if (intersects.length > 0) {
      const part = intersects[0].object as Mesh
      handleSelectPart(part)
    } else {
      resetView()
    }
  }, [camera, gl, clonedScene, handleSelectPart, resetView])
  
  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('dblclick', handleDoubleClick)
    return () => {
      canvas.removeEventListener('dblclick', handleDoubleClick)
    }
  }, [gl, handleDoubleClick])
  
  // ✅ 移除依赖 cameraTarget 的 useEffect，避免状态残留干扰
  useEffect(() => {
    if (camera instanceof OrthographicCamera) {
      const updateCamera = () => {
        const aspect = size.width / size.height
        camera.left = -frustumSizeRef.current * aspect / 2
        camera.right = frustumSizeRef.current * aspect / 2
        camera.top = frustumSizeRef.current / 2
        camera.bottom = -frustumSizeRef.current / 2
        camera.updateProjectionMatrix()
      }
      
      updateCamera()
      // 仅窗口缩放时更新
      window.addEventListener('resize', updateCamera)
      return () => window.removeEventListener('resize', updateCamera)
    }
  }, [size, camera])

  if (!clonedScene) return null

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <group ref={groupRef}>
        <primitive object={clonedScene} />
      </group>
      <OrbitControls 
        ref={controlsRef}
        enablePan={true}
        enableRotate={true}
        enableZoom={true}
        enableDamping={true}
        dampingFactor={0.05}
        maxPolarAngle={Math.PI * 0.95}
        minPolarAngle={Math.PI * 0.05}
        // ✅ 关键：禁用 Controls 自动更新相机位置，完全手动控制聚焦动画
        autoRotate={false}
        autoRotateSpeed={0}
        // ✅ 聚焦过程中禁用旋转，避免冲突（可选，体验更流畅）
        // enableRotate={!isFocusingRef.current}
      />
    </>
  )
}

export function ModelDialog({
  open,
  onClose,
  modelPath,
}: {
  open: boolean
  onClose: () => void
  modelPath?: string
  modelInfo?: unknown
}) {
  const [mounted, setMounted] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const [explodeValue, setExplodeValue] = useState(0)

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        setMounted(true)
      }, 100)
      return () => clearTimeout(timer)
    } else {
      const frameId = requestAnimationFrame(() => {
        setMounted(false)
      })
      return () => cancelAnimationFrame(frameId)
    }
  }, [open])

  return (
    <Modal
      className="customModal"
      open={open}
      onCancel={onClose}
      title="模型详情"
      width={800}
      footer={null}
      mask={true}
      maskClosable={false}
    >
      {modelPath && (
        <>
          <div
            ref={containerRef}
            style={{
              width: '750px',
              height: '500px',
              // border: '1px solid #ddd',
              position: 'relative',
              overflow: 'hidden',
              // marginBottom: '20px',
            }}
          >
            {mounted && (
              <Suspense fallback={<div>加载中...</div>}>
                <Canvas
                  gl={{ 
                    antialias: true,
                    preserveDrawingBuffer: false,
                  }}
                  resize={{ 
                    debounce: 200,
                    scroll: false,
                    offsetSize: false,
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'block',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                  }}
                  onCreated={({ size, set }) => {
                    const aspect = size.width / size.height
                    const frustumSize = 10
                    
                    const orthoCamera = new OrthographicCamera(
                      -frustumSize * aspect / 2,
                      frustumSize * aspect / 2,
                      frustumSize / 2,
                      -frustumSize / 2,
                      0.1,
                      1000
                    )
                    orthoCamera.position.z = 20
                    orthoCamera.updateProjectionMatrix()
                    
                    set({ camera: orthoCamera })
                  }}
                >
                  <ModelPreview
                    modelPath={modelPath}
                    explodeValue={explodeValue}
                  />
                </Canvas>
              </Suspense>
            )}
          </div>

          <div style={{ padding: '0 10px' }}>
            <div style={{ marginBottom: '8px', fontSize: '14px', color: '#666' }}>
              爆炸效果：{explodeValue}%
            </div>
            <Slider
              min={0}
              max={100}
              value={explodeValue}
              onChange={setExplodeValue}
              tooltip={{ formatter: value => `${value}%` }}
            />
          </div>
        </>
      )}
    </Modal>
  )
}