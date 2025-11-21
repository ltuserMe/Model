import React, { useState, useEffect } from 'react'
import { SettingOutlined, SunOutlined, DownOutlined } from '@ant-design/icons'
import { useLightStore, useThemeStore, useBackgroundStore, BackgroundType } from '@/stores'
import { backgroundPresets } from '@/config/backgroundPresets'
import ThemeSwitch from '@/components/ThemeSwitch'
import PresetPreview from './PresetPreview'
import './index.css'

interface ControlPanelProps {
  onClose?: () => void
}

export default function ControlPanel({ onClose }: ControlPanelProps) {
  const lightConfig = useLightStore((state) => state.lightConfig)
  const setAmbientIntensity = useLightStore((state) => state.setAmbientIntensity)
  const setDirectionalIntensity = useLightStore((state) => state.setDirectionalIntensity)
  const setDirectionalPositionX = useLightStore((state) => state.setDirectionalPositionX)
  const setDirectionalPositionY = useLightStore((state) => state.setDirectionalPositionY)
  const setDirectionalPositionZ = useLightStore((state) => state.setDirectionalPositionZ)
  
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const isLightMode = theme === 'light'

  // 环境光强度转换为百分比 (0-1 -> 0-100)
  const ambientIntensityPercent = Math.round(lightConfig.ambientIntensity * 100)
  const handleAmbientIntensityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10)
    setAmbientIntensity(value / 100)
  }

  // 平行光强度转换为百分比 (0-2 -> 0-200)
  const directionalIntensityPercent = Math.round(lightConfig.directionalIntensity * 100)
  const handleDirectionalIntensityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10)
    setDirectionalIntensity(value / 100)
  }

  // 平行光位置
  const [dirPosX, dirPosY, dirPosZ] = lightConfig.directionalPosition
  const handleDirectionalPositionXChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value)
    setDirectionalPositionX(value)
  }
  const handleDirectionalPositionYChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value)
    setDirectionalPositionY(value)
  }
  const handleDirectionalPositionZChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value)
    setDirectionalPositionZ(value)
  }

  // 背景设置
  const backgroundType = useBackgroundStore((state) => state.backgroundType)
  const customColor = useBackgroundStore((state) => state.customColor)
  const selectedPreset = useBackgroundStore((state) => state.selectedPreset)
  const setBackgroundType = useBackgroundStore((state) => state.setBackgroundType)
  const setCustomColor = useBackgroundStore((state) => state.setCustomColor)
  const applyPreset = useBackgroundStore((state) => state.applyPreset)
  const [colorInputValue, setColorInputValue] = useState(customColor)

  // 当 customColor 从外部更新时，同步更新输入框
  useEffect(() => {
    setColorInputValue(customColor)
  }, [customColor])

  // 背景预设选项
  const backgroundOptions: { value: BackgroundType; label: string }[] = [
    { value: 'none', label: '无背景' },
    { value: 'solid', label: '纯色' },
    { value: 'particles', label: '粒子' },
    { value: 'grid', label: '网格' },
    { value: 'gradient', label: '渐变' },
    { value: 'animated', label: '动画（网格+光晕+粒子）' },
  ]

  // 模型位置（暂时使用本地状态，后续可以连接到模型 store）
  const [position, setPosition] = useState({ x: 0.0, y: 0.0, z: 0.0 })
  
  // Accordion 状态
  const [sceneSettingsOpen, setSceneSettingsOpen] = useState(true)
  const [backgroundSettingsOpen, setBackgroundSettingsOpen] = useState(false)
  const [modelPropertiesOpen, setModelPropertiesOpen] = useState(false)

  return (
    <div className="control-panel">
      <div className="control-panel-header">
        <div className="control-panel-title-section">
          <h1 className="control-panel-title">控制</h1>
          <p className="control-panel-subtitle">调整场景和模型</p>
        </div>
        <button 
          className="control-panel-toggle" 
          title="切换面板"
          onClick={onClose}
        >
          <SettingOutlined />
        </button>
      </div>

    <div className="control-panel-content">
        {/* Light Mode 切换 */}
        <div className="light-mode-toggle">
          <div className="light-mode-left">
            <div className="light-mode-icon">
              <SunOutlined />
            </div>
            <p className="light-mode-label">明亮模式</p>
          </div>
          <ThemeSwitch checked={isLightMode} onChange={toggleTheme} />
        </div>

        {/* Accordions */}
        <div className="accordions-container">
          {/* 场景设置 Accordion */}
          <details className="accordion-item" open={sceneSettingsOpen}>
            <summary 
              className="accordion-summary"
              onClick={(e) => {
                e.preventDefault()
                setSceneSettingsOpen(!sceneSettingsOpen)
              }}
            >
              <p className="accordion-title">场景设置</p>
              <DownOutlined className={`accordion-icon ${sceneSettingsOpen ? 'open' : ''}`} />
            </summary>
            <div className="accordion-content">
            {/* 环境光强度 */}
            <div className="control-item">
              <label className="control-label" htmlFor="ambient-intensity">
                环境光强度
              </label>
              <div className="slider-container">
                <input
                  type="range"
                  id="ambient-intensity"
                  min="0"
                  max="100"
                  value={ambientIntensityPercent}
                  onChange={handleAmbientIntensityChange}
                  className="slider-input"
                />
                <span className="slider-value">{ambientIntensityPercent}%</span>
              </div>
            </div>

            {/* 平行光强度 */}
            <div className="control-item">
              <label className="control-label" htmlFor="directional-intensity">
                平行光强度
              </label>
              <div className="slider-container">
                <input
                  type="range"
                  id="directional-intensity"
                  min="0"
                  max="200"
                  value={directionalIntensityPercent}
                  onChange={handleDirectionalIntensityChange}
                  className="slider-input"
                />
                <span className="slider-value">{directionalIntensityPercent}%</span>
              </div>
            </div>

            {/* 平行光位置 X */}
            <div className="control-item">
              <label className="control-label" htmlFor="directional-position-x">
                平行光位置 X
              </label>
              <div className="slider-container">
                <input
                  type="range"
                  id="directional-position-x"
                  min="-50"
                  max="50"
                  step="0.1"
                  value={dirPosX}
                  onChange={handleDirectionalPositionXChange}
                  className="slider-input"
                />
                <span className="slider-value">{dirPosX.toFixed(1)}</span>
              </div>
            </div>

            {/* 平行光位置 Y */}
              <div className="control-item">
              <label className="control-label" htmlFor="directional-position-y">
                平行光位置 Y
              </label>
              <div className="slider-container">
                <input
                  type="range"
                  id="directional-position-y"
                  min="-50"
                  max="50"
                  step="0.1"
                  value={dirPosY}
                  onChange={handleDirectionalPositionYChange}
                  className="slider-input"
                />
                <span className="slider-value">{dirPosY.toFixed(1)}</span>
              </div>
            </div>

            {/* 平行光位置 Z */}
              <div className="control-item">
              <label className="control-label" htmlFor="directional-position-z">
                平行光位置 Z
              </label>
              <div className="slider-container">
                <input
                  type="range"
                  id="directional-position-z"
                  min="-50"
                  max="50"
                  step="0.1"
                  value={dirPosZ}
                  onChange={handleDirectionalPositionZChange}
                  className="slider-input"
                />
                <span className="slider-value">{dirPosZ.toFixed(1)}</span>
              </div>
            </div>
            </div>
          </details>

          {/* 背景设置 Accordion */}
          <details className="accordion-item" open={backgroundSettingsOpen}>
            <summary 
              className="accordion-summary"
              onClick={(e) => {
                e.preventDefault()
                setBackgroundSettingsOpen(!backgroundSettingsOpen)
              }}
            >
              <p className="accordion-title">背景效果</p>
              <DownOutlined className={`accordion-icon ${backgroundSettingsOpen ? 'open' : ''}`} />
            </summary>
            <div className="accordion-content">
              {/* 背景类型选择 */}
              <div className="control-item">
                <label className="control-label" htmlFor="background-type">
                  背景类型
                </label>
                <select
                  id="background-type"
                  className="select-input"
                  value={backgroundType}
                  onChange={(e) => setBackgroundType(e.target.value as BackgroundType)}
                >
                  {backgroundOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 预设背景选择（仅当背景类型为 animated 时显示） */}
              {backgroundType === 'animated' && (
                <div className="control-item">
                  <label className="control-label">预设背景</label>
                  <div className="preset-grid">
                    {backgroundPresets.map((preset) => (
                      <button
                        key={preset.id}
                        className={`preset-card ${selectedPreset === preset.id ? 'active' : ''}`}
                        onClick={() => applyPreset(preset)}
                        title={preset.name}
                      >
                        <div className="preset-preview-wrapper">
                          <PresetPreview preset={preset} isActive={selectedPreset === preset.id} />
                        </div>
                        <span className="preset-name">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 自定义颜色（当背景类型不是 none 时显示） */}
              {backgroundType !== 'none' && (
                <div className="control-item">
                  <label className="control-label" htmlFor="background-color">
                    自定义颜色
                  </label>
                  <div className="color-picker-group">
                    <input
                      type="color"
                      id="background-color"
                      className="color-input"
                      value={customColor}
                      onChange={(e) => setCustomColor(e.target.value)}
                    />
                    <input
                      type="text"
                      className="color-text-input"
                      value={colorInputValue}
                      onChange={(e) => {
                        const value = e.target.value
                        // 允许输入，但只在格式正确时更新 store
                        if (/^#[0-9A-Fa-f]{0,6}$/.test(value) || value === '') {
                          setColorInputValue(value)
                          if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
                            setCustomColor(value)
                          }
                        }
                      }}
                      onBlur={(e) => {
                        // 失焦时，如果格式不正确，恢复为当前颜色
                        const value = e.target.value
                        if (!/^#[0-9A-Fa-f]{6}$/.test(value)) {
                          setColorInputValue(customColor)
                        }
                      }}
                      placeholder="#00d9ff"
                    />
                  </div>
                </div>
              )}
            </div>
          </details>

          {/* 模型属性 Accordion */}
          <details className="accordion-item" open={modelPropertiesOpen}>
            <summary 
              className="accordion-summary"
              onClick={(e) => {
                e.preventDefault()
                setModelPropertiesOpen(!modelPropertiesOpen)
              }}
            >
              <p className="accordion-title">模型属性</p>
              <DownOutlined className={`accordion-icon ${modelPropertiesOpen ? 'open' : ''}`} />
            </summary>
            <div className="accordion-content">
              <p className="accordion-description">调整模型变换、材质和显示属性。</p>
            {/* 位置 */}
            <div className="control-item">
              <label className="control-label">位置 (X, Y, Z)</label>
              <div className="input-grid">
                <input
                  type="number"
                  className="number-input"
                  placeholder="X"
                  value={position.x}
                  onChange={(e) =>
                    setPosition({ ...position, x: parseFloat(e.target.value) || 0 })
                  }
                  step="0.01"
                />
                <input
                  type="number"
                  className="number-input"
                  placeholder="Y"
                  value={position.y}
                  onChange={(e) =>
                    setPosition({ ...position, y: parseFloat(e.target.value) || 0 })
                  }
                  step="0.01"
                />
                <input
                  type="number"
                  className="number-input"
                  placeholder="Z"
                  value={position.z}
                  onChange={(e) =>
                    setPosition({ ...position, z: parseFloat(e.target.value) || 0 })
                  }
                  step="0.01"
                />
              </div>
            </div>
            </div>
          </details>
        </div>
          </div>
    </div>
  )
}
