import { ArrowRight, House } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ErrorMessage } from '../components/Feedback'
import useAuth from '../context/useAuth'
import { getDashboardPath } from '../utils/navigation'
import { getErrorMessage } from '../services/api'

const roleDetails = {
  STUDENT: { label: 'Student', title: 'Welcome back', register: '/register', login: '/login' },
  HOSTEL_OWNER: { label: 'Hostel owner', title: 'Owner sign in', register: '/owner/register', login: '/owner/login' },
  ADMIN: { label: 'Administrator', title: 'Admin sign in', register: null, login: '/admin/login' },
}

export function LoginPage({ role = 'STUDENT' }) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const details = roleDetails[role]

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const account = await login(email, password, role)
      navigate(getDashboardPath(account.role))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-mark"><House size={20} /> HOSTELLER</Link>
        <span className="eyebrow">{details.label.toUpperCase()} PORTAL</span>
        <h1>{details.title}</h1>
        <p>Sign in to continue to your HOSTELLER account.</p>
        <ErrorMessage>{error}</ErrorMessage>
        <form className="stack-form" onSubmit={submit}>
          <label>Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <button className="button button-primary button-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} /></button>
        </form>
        {details.register && <p className="auth-switch">New here? <Link to={details.register}>Create a {details.label.toLowerCase()} account</Link></p>}
        {role === 'STUDENT' && <p className="auth-switch">Listing a hostel? <Link to="/owner/login">Owner login</Link></p>}
        <div className="auth-portals"><Link to="/owner/login">Owner portal</Link><Link to="/admin/login">Admin portal</Link></div>
      </div>
    </div>
  )
}

export function RegisterPage({ role = 'STUDENT' }) {
  const { register, verifyEmail, resendEmailOtp } = useAuth()
  const navigate = useNavigate()
  const details = roleDetails[role]
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [step, setStep] = useState('details')
  const [pendingEmail, setPendingEmail] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (step === 'details') {
        const result = await register(role, form)
        setPendingEmail(result.email)
        setStep('verify')
        setNotice(`We sent a six-digit code to ${result.email}.`)
      } else {
        const account = await verifyEmail(pendingEmail, role, code)
        navigate(getDashboardPath(account.role))
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await resendEmailOtp(pendingEmail, role)
      setNotice(`A new code was sent to ${pendingEmail}.`)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-mark"><House size={20} /> HOSTELLER</Link>
        <span className="eyebrow">{details.label.toUpperCase()} PORTAL</span>
        <h1>{step === 'details' ? 'Create your account' : 'Verify your email'}</h1>
        <p>
          {step === 'verify'
            ? `Enter the six-digit code sent to ${pendingEmail}. It expires in 10 minutes.`
            : role === 'HOSTEL_OWNER'
              ? 'Register to submit your owner application for review.'
              : 'Join HOSTELLER to discover and save your next stay.'}
        </p>
        <ErrorMessage>{error}</ErrorMessage>
        {notice && <p role="status">{notice}</p>}
        <form className="stack-form" onSubmit={submit}>
          {step === 'details' ? (
            <>
              <label>Full name<input required minLength="2" maxLength="100" name="name" autoComplete="name" value={form.name} onChange={update} /></label>
              <label>Email address<input required type="email" name="email" autoComplete="email" value={form.email} onChange={update} /></label>
              <label>Phone number<input required name="phone" autoComplete="tel" value={form.phone} onChange={update} /></label>
              <label>Password<input required type="password" minLength="8" maxLength="72" name="password" autoComplete="new-password" value={form.password} onChange={update} /></label>
              <button className="button button-primary button-full" disabled={busy}>{busy ? 'Sending code…' : 'Continue'} <ArrowRight size={16} /></button>
            </>
          ) : (
            <>
              <label>Verification code<input required type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" value={code} onChange={(event) => setCode(event.target.value)} /></label>
              <button className="button button-primary button-full" disabled={busy}>{busy ? 'Verifying…' : 'Verify email'} <ArrowRight size={16} /></button>
              <button className="button button-outline button-full" type="button" disabled={busy} onClick={resend}>Resend code</button>
              <button className="button button-outline button-full" type="button" disabled={busy} onClick={() => { setStep('details'); setCode(''); setError(''); setNotice('') }}>Use a different email</button>
            </>
          )}
        </form>
        {step === 'details' && <p className="auth-switch">Already registered? <Link to={details.login}>Sign in</Link></p>}
        <div className="auth-portals"><Link to="/login">Student portal</Link><Link to="/admin/login">Admin portal</Link></div>
      </div>
    </div>
  )
}
