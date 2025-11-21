import { rmSync } from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron/simple'
import pkg from './package.json'
import { splitVendorChunkPlugin } from 'vite';

export default defineConfig(({ command }) => {
  rmSync('dist-electron', { recursive: true, force: true })

  const isServe = command === 'serve'
  const isBuild = command === 'build'
  const sourcemap = isServe || !!process.env.VSCODE_DEBUG

  return {
    // 关键：打包后资源路径改为相对路径（适配 Electron 的 file:// 协议）
    base: './',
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
      electron({
        main: {
          // Shortcut of `build.lib.entry`
          entry: 'electron/main/index.ts',
          onstart(args) {
            if (process.env.VSCODE_DEBUG) {
              console.log(/* For `.vscode/.debug.script.mjs` */ '[startup] Electron App')
            } else {
              args.startup()
            }
          },
          vite: {
            build: {
              sourcemap,
              minify: isBuild,
              outDir: 'dist-electron/main',
              rollupOptions: {
                external: Object.keys('dependencies' in pkg ? pkg.dependencies : {}),
              },
            },
          },
        },
        preload: {
          // Shortcut of `build.rollupOptions.input`.
          // Preload scripts may contain Web assets, so use the `build.rollupOptions.input` instead `build.lib.entry`.
          input: 'electron/preload/index.ts',
          vite: {
            build: {
              sourcemap: sourcemap ? 'inline' : undefined, // #332
              minify: isBuild,
              outDir: 'dist-electron/preload',
              rollupOptions: {
                external: Object.keys('dependencies' in pkg ? pkg.dependencies : {}),
                output: {
                  format: 'es',
                  entryFileNames: 'index.mjs',
                },
              },
            },
          },
        },
        // Ployfill the Electron and Node.js API for Renderer process.
        // If you want use Node.js in Renderer process, the `nodeIntegration` needs to be enabled in the Main process.
        // See 👉 https://github.com/electron-vite/vite-plugin-electron-renderer
        renderer: {},
      }),
      splitVendorChunkPlugin(), // 自动分离 vendor chunk
    ],
    server:
      process.env.VSCODE_DEBUG &&
      (() => {
        const url = new URL(pkg.debug.env.VITE_DEV_SERVER_URL)
        return {
          host: url.hostname,
          port: +url.port,
        }
      })(),
    clearScreen: false,
  }
})
