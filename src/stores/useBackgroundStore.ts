import { create } from 'zustand'

export type BackgroundType = 'none' | 'particles' | 'animated' | 'grid' | 'gradient' | 'solid'

export interface AnimationConfig {
  // 粒子连接
  lineLinkedDistance: number // 粒子连接距离
  lineLinkedOpacity: { min: number; max: number } // 连接线透明度范围
  trianglesEnabled: boolean // 是否启用三角形连接
  trianglesOpacity: number // 三角形透明度
  
  // 粒子大小
  particleSize: { min: number; max: number } // 粒子大小范围
  
  // 网格
  gridSize: number // 网格大小（px）
  gridOpacity: number // 网格透明度
  
  // 光晕
  orbCount: number // 光晕数量（1-3）
  
  // 运动
  direction: 'none' | 'top' | 'top-right' | 'right' | 'bottom-right' | 'bottom' | 'bottom-left' | 'left' | 'top-left' // 运动方向
  attractEnabled: boolean // 是否启用吸引效果
  attractStrength: { rotateX: number; rotateY: number } // 吸引强度
  
  // 动画速度
  opacityAnimSpeed: number // 透明度动画速度
  sizeAnimSpeed: number // 大小动画速度
}

export interface BackgroundPreset {
  id: string
  name: string
  color: string
  particleCount: number
  speed: number
  previewColor: string // 用于预览卡片的颜色
  animation: AnimationConfig // 动画效果配置
}

export interface BackgroundStore {
  backgroundType: BackgroundType
  customColor: string // 十六进制颜色，如 '#00d9ff'
  particleCount: number
  speed: number
  animationConfig: AnimationConfig | null // 当前动画配置，null 表示使用默认
  selectedPreset: string | null // 当前选中的预设 ID，null 表示自定义
  setBackgroundType: (type: BackgroundType) => void
  setCustomColor: (color: string) => void
  setParticleCount: (count: number) => void
  setSpeed: (speed: number) => void
  applyPreset: (preset: BackgroundPreset) => void
  clearPreset: () => void
}

export const useBackgroundStore = create<BackgroundStore>((set) => ({
  backgroundType: 'animated', // 默认使用动画背景
  customColor: '#00d9ff', // 默认青色
  particleCount: 80,
  speed: 0.5,
  animationConfig: null, // 默认使用预设的动画配置
  selectedPreset: 'cyber-blue', // 默认预设

  setBackgroundType: (type) => {
    set({ backgroundType: type })
  },

  setCustomColor: (color) => {
    set({ customColor: color, selectedPreset: null, animationConfig: null })
  },

  setParticleCount: (count) => {
    set({ particleCount: count, selectedPreset: null, animationConfig: null })
  },

  setSpeed: (speed) => {
    set({ speed: speed, selectedPreset: null, animationConfig: null })
  },

  applyPreset: (preset) => {
    set({
      customColor: preset.color,
      particleCount: preset.particleCount,
      speed: preset.speed,
      animationConfig: preset.animation,
      selectedPreset: preset.id,
    })
  },

  clearPreset: () => {
    set({ selectedPreset: null, animationConfig: null })
  },
}))

