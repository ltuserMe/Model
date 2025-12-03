import React from 'react'
import ThreeDSimulator from '@/components/3DSimulator'
import './index.css'

const ModelViewer = () => {
  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <ThreeDSimulator />
    </div>
  )
}

export default ModelViewer
