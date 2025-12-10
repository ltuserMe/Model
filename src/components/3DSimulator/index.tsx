import React, { Suspense, useState, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { useModelStore } from '@/stores'
import { useModelLoader } from '@/hooks/useModelLoader'
import { Scene } from './Scene'
import { Model } from './Model'
import { EmptyState } from './EmptyState'
import LoadingAnimation from '@/components/LoadingAnimation'
import { ModelDialog } from './ModelDialog'
import { calculateGridPosition } from '@/utils/calculateGridPosition'
import { SceneModel } from './SceneModel'
import { SceneGroundProvider } from '@/contexts/SceneGroundContext'

export default function ThreeDSimulator() {
  // 分别订阅，避免返回新对象导致不必要的重渲染
  const models = useModelStore(state => state.models)
  const isLoading = useModelStore(state => state.isLoading)
  const error = useModelStore(state => state.error)

  // 自动加载模型列表
  useModelLoader(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [modelPath, setModelPath] = useState('')

  // 计算网格布局位置（3列，间距5米）
  const modelPositions = useMemo(() => {
    return models.map((model, index) => {
      // 如果后端返回了 position，优先使用
      if (model.position) {
        return model.position
      }
      // 否则使用网格布局
      return calculateGridPosition(index, 3, 5)
    })
  }, [models])

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {/* 当 isLoading 为 true 时显示加载动画 */}
      {isLoading && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 1000,
          }}
        >
          <LoadingAnimation text="加载模型中..." size="medium" variant="ring" />
        </div>
      )}

      {models.length === 0 && !isLoading && <EmptyState />}

      {error && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: '#ff4d4f',
            textAlign: 'center',
            zIndex: 10,
            padding: '20px',
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            borderRadius: '4px',
          }}
        >
          <p>加载错误: {error}</p>
        </div>
      )}

      <Suspense fallback={<LoadingAnimation text="加载模型中..." size="medium" variant="ring" />}>
        <SceneGroundProvider>
          <Canvas
          shadows
          // 初始化相机位置
          camera={{ fov: 75 }}
          // 初始化渲染器
          gl={{
            antialias: true,
            preserveDrawingBuffer: false,
            // clearColor: '#1a1a1a',
          }}
          dpr={[1, window.devicePixelRatio || 2]}
          style={{ width: '100%', height: '100%', display: 'block', background: '#0F172A' }}
          resize={{ debounce: 0, scroll: false }}
          
        >
          {/* 车间场景作为父容器，嵌套机器人模型 */}
          <SceneModel url="/sence2.glb">
            {/* 机器人模型渲染到车间内部，position 是相对于车间的坐标 */}
            {models.map((model, index) => {
              return (
                <Model
                  key={model.id}
                  modelPath={model.modelPath}
                  index={index}
                  position={modelPositions[index]}
                  rotation={model.rotation}
                  status={model.status}
                  faultInfo={model.faultInfo}
                  onMarkerClick={(open?: boolean) => setDialogOpen(open)}
                  setModelPath={(modelPath?: string) => setModelPath(modelPath)}
                />
              )
            })}
          </SceneModel>
          <Scene />
        </Canvas>
        </SceneGroundProvider>
      </Suspense>
      <ModelDialog open={dialogOpen} onClose={() => setDialogOpen(false)} modelPath={modelPath} />
    </div>
  )
}
