import React from 'react'
import './EmptyState.css'

export function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        📦
      </div>
      <h2 className="empty-state-title">暂无模型</h2>
      <p className="empty-state-description">
        模型将从后端 API 自动加载
      </p>
    </div>
  )
}
