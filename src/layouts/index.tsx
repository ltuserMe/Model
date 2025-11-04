import { Outlet } from 'react-router-dom'
import './index.css'

function Layout() {
  return (
    <div className="layout">
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout

