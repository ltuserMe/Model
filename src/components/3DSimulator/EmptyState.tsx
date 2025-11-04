import React from 'react'
export function EmptyState() {
  return (
    <div
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        color: '#000000',
        textAlign: 'center',
        zIndex: 10,
      }}
    >
      <p>请通过菜单 &quot;文件 → 打开模型&quot; 或按 Ctrl+O 选择模型文件</p>
    </div>
  )
}
