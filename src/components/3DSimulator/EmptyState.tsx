import React from 'react'
import { UploadOutlined } from '@ant-design/icons'
import { openFile } from '@/utils/fileUtils'
import AnimatedButton from '@/components/AnimatedButton'
import './EmptyState.css'

export function EmptyState() {
  const handleOpenFile = async () => {
    await openFile()
  }

  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <UploadOutlined />
      </div>
      <h2 className="empty-state-title">未加载模型</h2>
      <p className="empty-state-description">
        将 3D 模型文件拖放到此处，或点击&ldquo;打开文件&rdquo;按钮开始。
      </p>
      <AnimatedButton onClick={handleOpenFile}>
        打开文件
      </AnimatedButton>
    </div>
  )
}
