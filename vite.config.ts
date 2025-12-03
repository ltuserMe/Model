import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { splitVendorChunkPlugin } from 'vite';

export default defineConfig(() => {
  return {
    base: '/',
    resolve: {
      alias: {
        '@': path.join(__dirname, 'src'),//根节点配置
      },
      dedupe: ['react', 'react-dom'],//分包chunk
    },
    optimizeDeps: {
      include: [//预加载模块
        'react',
        'react-dom',
        'react/jsx-runtime',
        'three',
        'use-sync-external-store',
        'use-sync-external-store/shim',
        'use-sync-external-store/shim/with-selector',
        '@react-three/fiber',
        '@react-three/drei',
      ],
      exclude: ['@react-three/postprocessing', '@react-three/cannon'],
      esbuildOptions: {
        target: 'esnext',
        format: 'esm',
      },
    },
    // 关键：让 Vite 识别 3D 资源后缀，打包时复制到 dist/assets
    assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.fbx'],
    build: {
      cssCodeSplit: true, // 启用 CSS 提取
      rollupOptions: {
        output: {
          manualChunks: {
            // 动态导入配置，将 react 和 react-dom 分离为单独的 chunk
            vendor: ['react', 'react-dom'],
          },
        },
      },
    },
    plugins: [
      react(),
      splitVendorChunkPlugin(), // 自动分离 vendor chunk
    ],
    server: {
      port: 5173,
      open: true,
    },
    clearScreen: false,
  }
})
