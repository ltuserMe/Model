import { Modal } from 'antd'
import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { useGLTF, OrbitControls } from '@react-three/drei'
import { useMemo } from 'react'

// 弹窗里的模型预览组件（内部组件）
function ModelPreview({ modelPath }: { modelPath: string }) {
  const gltf = useGLTF(modelPath) // ✅ 会从缓存取，不会重新加载
  
  const clonedScene = useMemo(() => {
    if (!gltf.scene) return null
    const cloned = gltf.scene.clone()
    // 弹窗里可以稍微放大一点，方便查看
    cloned.scale.set(0.08, 0.08, 0.08)
    return cloned
  }, [gltf.scene])

  if (!clonedScene) return null

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <primitive object={clonedScene} />
      <OrbitControls enablePan={false} />
     
    </>
  )
}

// 主组件
export function ModelDialog({ 
  open, 
  onClose, 
  modelPath,
  modelInfo 
}: { 
  open: boolean
  onClose: () => void
  modelPath?: string
  modelInfo?: any
}) {
  return (
    <Modal 
      open={open} 
      onCancel={onClose} 
      title="模型详情"
      width={800}
      footer={null}
    >
      <div style={{ display: 'flex', gap: '20px' }}>
        {/* 左侧：3D 预览 */}
        {modelPath && (
          <div style={{ width: '400px', height: '300px', border: '1px solid #ddd' }}>
            <Suspense fallback={<div>加载中...</div>}>
              <Canvas camera={{ position: [0, 0, 10], fov: 75 }}>
                <ModelPreview modelPath={modelPath} />
              </Canvas>
            </Suspense>
          </div>
        )}
        
        {/* 右侧：信息 */}
        <div style={{ flex: 1 }}>
          <p>模型名称：{modelInfo?.name || '-'}</p>
          <p>模型描述：{modelInfo?.description || '-'}</p>
          <p>创建时间：{modelInfo?.createdAt || '-'}</p>
          <p>更新时间：{modelInfo?.updatedAt || '-'}</p>
        </div>
      </div>
    </Modal>
  )
}