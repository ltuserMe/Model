import React, { useMemo, useEffect, useRef, useState } from 'react'

import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import {
  type Object3D,
  Material,
  BufferGeometry,
  Box3,
  Vector3,
  Mesh,
  MeshStandardMaterial,
} from 'three'
import { useModelAutoCenter } from '@/hooks/useModelAutoCenter'
import { useDragModel } from '@/hooks/useDragModel'
import { useInteraction } from './Scene'
import { useViewModeStore, useToolStore } from '@/stores'
import { Html } from '@react-three/drei'
import { FaultMarker } from './FaultMarker'

interface ModelProps {
  /** 模型文件路径（Blob URL 或文件路径） */
  modelPath: string
  /** 模型在列表中的索引，用于计算初始位置偏移 */
  index: number
  /** 机台模型的位置 */
  position?: [number, number, number]
  /** 机台模型的旋转 */
  rotation?: [number, number, number]
  status?: string
  faultInfo?: {
    faultTime: string
    faultType: string
    faultDescription: string
    faultSolution: string
    faultStatus: string
    faultSeverity: string
    faultPriority: string
  }
}

/**
 * 3D 模型组件
 * 负责加载和渲染 GLTF 模型，自动居中，并确保操作隔离
 *
 * 特性：
 * - 每个模型独立的 useGLTF 实例
 * - 自动位置偏移避免重叠
 * - 组件卸载时自动清理资源
 */
export function Model({ modelPath, index, position, rotation, status, faultInfo }: ModelProps) {
  console.log('🚀 ~ Model 组件渲染，modelPath:', modelPath, 'index:', index)

  // 获取视图模式
  const viewMode = useViewModeStore(state => state.viewMode)

  // 每个模型都有自己的 useGLTF 实例
  // useGLTF 会根据 URL 缓存，每个不同的 modelPath（Blob URL）都是独立实例
  const gltf = useGLTF(modelPath)

  // 关键：克隆场景对象，确保每个组件有独立的场景实例
  // 这样可以避免多个 Model 组件共享同一个场景对象，实现操作隔离
  const clonedScene = useMemo(() => {
    if (!gltf.scene) return null
    // 克隆整个场景，包括所有子对象
    const cloned = gltf.scene.clone()
    //缩放模型
    cloned.scale.set(0.008, 0.006, 0.005) // 在这里缩放
    return cloned
  }, [gltf.scene])
  // 根据视图模式设置材质的 wireframe 属性
  useEffect(() => {
    if (!clonedScene) return

    const isWireframe = viewMode === 'wireframe'

    clonedScene.traverse((child: Object3D) => {
      if ('material' in child && child.material) {
        const materials = Array.isArray(child.material) ? child.material : [child.material]

        materials.forEach((mat: Material) => {
          if (mat && 'wireframe' in mat) {
            mat.wireframe = isWireframe
            mat.needsUpdate = true
          }
        })
      }
    })
  }, [clonedScene, viewMode])

  //  设定模型位置。如果没有初始位置，则计算初始位置偏移，避免模型重叠
  const positionOffset = useMemo<[number, number, number]>(() => {
    if (position) return position
    return [index * 3, 0, 0]
  }, [index, position])

  const meshRef = useModelAutoCenter({
    model: clonedScene,
    enabled: !!clonedScene,
    positionOffset,
    rotation: rotation,
  })
  // console.log("🚀 ~ Model ~ rotation:", rotation)

  // 交互状态管理
  const { setIsDragging, controlsRef } = useInteraction()

  // 获取当前工具状态，只有平移模式才允许拖拽
  const isPanMode = useToolStore(state => state.isPanMode())

  const { dragProps } = useDragModel({
    modelRef: meshRef,
    enabled: isPanMode,
    onDragStart: () => {
      // 立即禁用 OrbitControls（同步操作）
      if (controlsRef.current) {
        controlsRef.current.enabled = false
      }
      // 然后更新状态（异步操作，用于 UI 反馈）
      setIsDragging(true)
      document.body.style.cursor = 'grabbing'
    },
    onDragEnd: () => {
      // 恢复状态和 OrbitControls
      setIsDragging(false)
      if (controlsRef.current) {
        controlsRef.current.enabled = true
      }
      document.body.style.cursor = 'default'
    },
  })
  // 顶部偏移 & 标记半径，基于模型实际尺寸计算
  const { headOffset, markerRadius } = useMemo(() => {
    if (!clonedScene) {
      return {
        headOffset: [0, 1, 0] as [number, number, number],
        markerRadius: 0.1,
      }
    }

    const box = new Box3().setFromObject(clonedScene)
    const size = box.getSize(new Vector3()) // 模型整体尺寸
    const center = box.getCenter(new Vector3())

    // 模型顶部的 y
    const headY = box.max.y
    // 从模型中心到顶部的距离，再往上抬一点（比如 60% 高度）
    const offsetY = headY - center.y + size.y * 0.6

    // 标记半径：用模型高度的一小部分，比如 5%
    const radius = size.y * 0.05

    return {
      headOffset: [0, offsetY, 0] as [number, number, number],
      markerRadius: radius,
    }
  }, [clonedScene])
  //呼吸灯效果
  // const faultMarkerRef = useRef<Mesh>(null)

  // useFrame(state => {
  //   if (!faultMarkerRef.current) return

  //   const t = state.clock.getElapsedTime()
  //   const wave = (Math.sin(t * 3) + 1) / 2 // 0 ~ 1

  //   const mat = faultMarkerRef.current.material as MeshStandardMaterial
  //   if (mat) {
  //     mat.emissiveIntensity = 0.8 + wave * 1.2
  //   }

  //   const baseScale = 1
  //   const scaleAmp = 0.1 // 放大/缩小 30%
  //   const s = baseScale + scaleAmp * (wave - 0.5) * 2 // 在 0.7 ~ 1.3 之间
  //   faultMarkerRef.current.scale.set(s, s, s)
  // })

  // 组件卸载时清理资源
  useEffect(() => {
    return () => {
      // 清理 useGLTF 的资源（包括纹理、几何体等）
      if (gltf) {
        console.log('🚀 ~ Model 卸载，清理资源:', modelPath)
        // useGLTF 会自动管理缓存，手动清理克隆
        if (clonedScene) {
          clonedScene.traverse((child: Object3D) => {
            // 清理几何体
            if ('geometry' in child && child.geometry instanceof BufferGeometry) {
              child.geometry.dispose()
            }
            // 清理材质
            if ('material' in child && child.material) {
              if (Array.isArray(child.material)) {
                child.material.forEach((mat: Material) => {
                  if (mat) mat.dispose()
                })
              } else if (child.material instanceof Material) {
                child.material.dispose()
              }
            }
          })
        }
      }
    }
  }, [gltf, clonedScene, modelPath])

  if (!clonedScene) return null

  return (
    <group ref={meshRef} {...(dragProps as any)}>
      <primitive object={clonedScene} />
      <FaultMarker
        position={headOffset}
        radius={markerRadius}
        status={status}
        faultInfo={faultInfo}
      />
    </group>
  )
}
