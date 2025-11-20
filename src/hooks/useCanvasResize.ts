import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

/**
 * 监听 Canvas 尺寸变化，强制更新相机投影矩阵和渲染器尺寸
 * 在 CSS 过渡期间使用 requestAnimationFrame 平滑处理，避免掉帧
 */
export function useCanvasResize(controlsRef: React.RefObject<OrbitControlsImpl>) {
  const { camera, size, gl } = useThree()
  const lastSizeRef = useRef({ width: size.width, height: size.height })
  const rafIdRef = useRef<number | null>(null)
  const updatePendingRef = useRef(false)

  useEffect(() => {
    // 检查尺寸是否变化
    if (lastSizeRef.current.width !== size.width || lastSizeRef.current.height !== size.height) {
      // 如果已经有待处理的更新，取消它
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
      }

      updatePendingRef.current = true

      // 使用 requestAnimationFrame 确保在下一帧更新，避免在 CSS 过渡中间帧更新
      rafIdRef.current = requestAnimationFrame(() => {
        if (!camera || !gl) {
          lastSizeRef.current = { width: size.width, height: size.height }
          updatePendingRef.current = false
          rafIdRef.current = null
          return
        }

        // 保存当前相机位置和 target（如果有 OrbitControls）
        const savedPosition = camera.position.clone()
        const savedTarget = controlsRef.current?.target ? controlsRef.current.target.clone() : null

        // 强制更新渲染器尺寸（不更新 CSS，因为 CSS 由容器控制）
        gl.setSize(size.width, size.height, false)

        // 更新相机投影矩阵的 aspect
        const aspect = size.width / size.height
        const cameraAny = camera as any
        if (cameraAny.aspect !== aspect) {
          cameraAny.aspect = aspect
          camera.updateProjectionMatrix()
        }

        // 恢复相机位置和 target，确保模型看起来不动
        camera.position.copy(savedPosition)
        if (savedTarget && controlsRef.current?.target) {
          controlsRef.current.target.copy(savedTarget)
          controlsRef.current.update()
        }

        // 更新记录的尺寸
        lastSizeRef.current = { width: size.width, height: size.height }
        updatePendingRef.current = false
        rafIdRef.current = null
      })
    }

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
        rafIdRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height]) // 只依赖尺寸变化

  return updatePendingRef
}

