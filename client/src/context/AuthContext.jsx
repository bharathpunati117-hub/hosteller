import { useEffect, useMemo, useState } from 'react'
import AuthContext from './authContextValue'
import api, { getErrorMessage } from '../services/api'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(window.sessionStorage.getItem('hosteller.token')))
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    const token = window.sessionStorage.getItem('hosteller.token')
    if (!token) return

    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.data.user))
      .catch((error) => {
        window.sessionStorage.removeItem('hosteller.token')
        setAuthError(getErrorMessage(error))
      })
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password, expectedRole) => {
    setAuthError('')
    const { data } = await api.post('/auth/login', { email, password })
    const { user: account, token } = data.data
    if (expectedRole && account.role !== expectedRole) {
      throw new Error('These credentials do not belong to this login portal.')
    }
    window.sessionStorage.setItem('hosteller.token', token)
    setUser(account)
    return account
  }

  const register = async (role, details) => {
    setAuthError('')
    const endpoint = role === 'HOSTEL_OWNER' ? '/auth/register/owner' : '/auth/register/student'
    const { data } = await api.post(endpoint, details)
    return data.data
  }

  const verifyEmail = async (email, role, code) => {
    setAuthError('')
    const { data } = await api.post('/auth/verify-email', { email, role, code })
    const { user: account, token } = data.data
    window.sessionStorage.setItem('hosteller.token', token)
    setUser(account)
    return account
  }

  const resendEmailOtp = async (email, role) => {
    setAuthError('')
    const { data } = await api.post('/auth/resend-email-otp', { email, role })
    return data.data
  }

  const logout = () => {
    window.sessionStorage.removeItem('hosteller.token')
    setUser(null)
  }

  const updateUser = (account) => setUser(account)

  const value = useMemo(
    () => ({ user, loading, authError, login, register, verifyEmail, resendEmailOtp, logout, updateUser }),
    [user, loading, authError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
