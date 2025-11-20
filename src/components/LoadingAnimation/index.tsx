import { motion } from 'framer-motion'
import CubeLoader from '@/components/CubeLoader'
import './index.css'

interface LoadingAnimationProps {
  size?: 'small' | 'medium' | 'large'
  text?: string
  variant?: 'ring' | 'clip'
}

export default function LoadingAnimation({
  size = 'medium',
  text = '加载中...',
  variant = 'ring',
}: LoadingAnimationProps) {
  // 添加淡入淡出动画
  return (
    <motion.div
      className={`loading-container loading-${size}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.3 }}
    >
      <CubeLoader />
      {text && (
        <motion.div
          className="loading-text"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.3 }}
        >
          {text}
        </motion.div>
      )}
    </motion.div>
  )
}
