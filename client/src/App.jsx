import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { ErrorMessage, Loading } from './components/Feedback'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext.jsx'
import useAuth from './context/useAuth'
import AboutPage from './pages/AboutPage'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import {
  AdminDashboardPage,
  OwnerDashboardPage,
  StudentDashboardPage,
  StudentFavouritesPage,
} from './pages/DashboardPages'
import HostelDetailsPage from './pages/HostelDetailsPage'
import HomePage from './pages/HomePage'
import SearchPage from './pages/SearchPage'

function DashboardRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  const path =
    user.role === 'STUDENT'
      ? '/student/dashboard'
      : user.role === 'HOSTEL_OWNER'
        ? '/owner/dashboard'
        : '/admin/dashboard'
  return <Navigate to={path} replace />
}

function NotFoundPage() {
  return (
    <div className="container section not-found">
      <span className="eyebrow">404 · PAGE NOT FOUND</span>
      <h1>This stay is not on our map.</h1>
      <p>The page may have moved or the link may be incorrect.</p>
      <a className="button button-primary" href="/">Back to HOSTELLER</a>
    </div>
  )
}

function AppContent() {
  const { authError, loading } = useAuth()

  return (
    <BrowserRouter>
      <Navbar />
      {authError && <div className="container auth-warning"><ErrorMessage>{authError}</ErrorMessage></div>}
      <main>
        {loading ? <Loading label="Restoring your session…" /> : (
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/hostels" element={<SearchPage />} />
            <Route path="/hostels/:id" element={<HostelDetailsPage />} />
            <Route path="/login" element={<LoginPage role="STUDENT" />} />
            <Route path="/owner/login" element={<LoginPage role="HOSTEL_OWNER" />} />
            <Route path="/admin/login" element={<LoginPage role="ADMIN" />} />
            <Route path="/register" element={<RegisterPage role="STUDENT" />} />
            <Route path="/owner/register" element={<RegisterPage role="HOSTEL_OWNER" />} />
            <Route path="/student/dashboard" element={<ProtectedRoute roles={['STUDENT']}><StudentDashboardPage /></ProtectedRoute>} />
            <Route path="/student/favourites" element={<ProtectedRoute roles={['STUDENT']}><StudentFavouritesPage /></ProtectedRoute>} />
            <Route path="/owner/dashboard" element={<ProtectedRoute roles={['HOSTEL_OWNER']}><OwnerDashboardPage /></ProtectedRoute>} />
            <Route path="/admin/dashboard" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />
            <Route path="/dashboard" element={<DashboardRedirect />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        )}
      </main>
      <Footer />
    </BrowserRouter>
  )
}

export default function App() {
  return <AuthProvider><AppContent /></AuthProvider>
}
