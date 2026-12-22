import { Heart, House, LogOut, Search, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth'
import { getDashboardPath } from '../utils/navigation'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const signOut = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="site-header">
      <div className="nav-container">
        <Link className="brand" to="/" aria-label="Hosteller home">
          <span className="brand-mark"><House size={20} /></span>
          <span>hosteller<span className="brand-dot">.</span></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link to="/hostels"><Search size={16} /> Find a stay</Link>
          <Link to="/about">About</Link>
          {user?.role === 'STUDENT' && <Link to="/student/favourites"><Heart size={16} /> Saved</Link>}
          {user && <Link to={getDashboardPath(user.role)}>Dashboard</Link>}
        </nav>
        <div className="nav-actions">
          {user ? (
            <>
              <span className="nav-user"><UserRound size={16} /> {user.name}</span>
              <button className="button button-outline button-small" onClick={signOut}>
                <LogOut size={15} /> Sign out
              </button>
            </>
          ) : (
            <>
              <Link className="nav-login" to="/login">Log in</Link>
              <Link className="button button-primary button-small" to="/register">Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
