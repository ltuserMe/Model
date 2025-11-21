// 使用 HashRouter 而不是 BrowserRouter，适配 Electron 的 file:// 协议
// BrowserRouter 依赖 HTTP 服务的 HTML5 History 模式，在 file:// 协议下会 404
import { createHashRouter, RouterProvider } from 'react-router-dom'
import Layout from '@/layouts'
// import Home from '@/pages/Home'
import ModelViewer from '@/pages/ModelViewer'

const router = createHashRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      // {
      //   index: true,
      //   element: <Home />,
      // },
      {
        index: true,
        // path: '/model-viewer',
        element: <ModelViewer />,
      },
    ],
  },
])

function Router() {
  return <RouterProvider router={router} />
}

export default Router
