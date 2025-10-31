import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import Layout from '@/layouts'
import Home from '@/pages/Home'

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: <Home />,
      },
    ],
  },
])

function Router() {
  return <RouterProvider router={router} />
}

export default Router

