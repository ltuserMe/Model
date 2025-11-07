import { useCallback } from 'react'
import Particles from 'react-particles'
import { loadSlim } from 'tsparticles-slim'
import type { Engine } from 'tsparticles-engine'
import type { Container } from 'tsparticles-engine'
import './index.css'

interface AnimatedBackgroundProps {
  particleCount?: number
  speed?: number
}

export default function AnimatedBackground({
  particleCount = 80,
  speed = 0.5,
}: AnimatedBackgroundProps) {
  const particlesInit = useCallback(async (engine: Engine) => {
    await loadSlim(engine)
  }, [])

  const particlesLoaded = useCallback(async (_container: Container | undefined) => {
    // 粒子加载完成后的回调
  }, [])

  return (
    <div className="animated-background">
      {/* 科技网格背景 */}
      <div className="grid-background"></div>
      
      {/* 动态渐变光晕 - 科技感配色 */}
      <div className="gradient-orb orb-1"></div>
      <div className="gradient-orb orb-2"></div>
      <div className="gradient-orb orb-3"></div>

      {/* 粒子系统 - 科技感配色 */}
      <Particles
        id="tsparticles"
        init={particlesInit}
        loaded={particlesLoaded}
        className="particle-background"
        style={{ pointerEvents: 'none' }}
        options={{
          background: {
            color: {
              value: 'transparent',
            },
          },
          fpsLimit: 120,
          particles: {
            number: {
              value: particleCount,
              density: {
                enable: true,
                value_area: 800,
              },
            },
            color: {
              value: ['#00d9ff', '#0099ff', '#0066ff', '#00ffff', '#00ccff'],
            },
            shape: {
              type: 'circle',
            },
            opacity: {
              value: { min: 0.3, max: 0.8 },
              random: true,
              anim: {
                enable: true,
                speed: 1.5,
                opacity_min: 0.2,
                sync: false,
              },
            },
            size: {
              value: { min: 1, max: 4 },
              random: true,
              anim: {
                enable: true,
                speed: 3,
                size_min: 0.5,
                sync: false,
              },
            },
            line_linked: {
              enable: true,
              distance: 200,
              color: {
                value: '#00d9ff',
              },
              opacity: { min: 0.15, max: 0.4 },
              width: 1,
              triangles: {
                enable: true,
                opacity: 0.05,
              },
            },
            move: {
              enable: true,
              speed: speed,
              direction: 'none',
              random: true,
              straight: false,
              out_mode: 'out',
              bounce: false,
              attract: {
                enable: true,
                rotateX: 600,
                rotateY: 1200,
              },
            },
          },
          interactivity: {
            detect_on: 'canvas',
            events: {
              onhover: {
                enable: false,
              },
              onclick: {
                enable: false,
              },
              resize: true,
            },
          },
          retina_detect: true,
        }}
      />
    </div>
  )
}

