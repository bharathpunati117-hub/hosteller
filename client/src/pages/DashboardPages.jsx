import { ArrowRight, BadgeCheck, CirclePlus, Pencil, ShieldCheck, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import HostelCard from '../components/HostelCard'
import HostelForm from '../components/HostelForm'
import { EmptyState, ErrorMessage, Loading, SuccessMessage } from '../components/Feedback'
import useAuth from '../context/useAuth'
import api, { getErrorMessage } from '../services/api'

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`

function StatCard({ label, value, note }) {
  return <article className="stat-card"><span>{label}</span><strong>{value}</strong><small>{note}</small></article>
}

export function StudentDashboardPage() {
  const { user, updateUser } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/student/dashboard')
      .then(({ data }) => {
        setDashboard(data.data)
        setProfile({ name: data.data.student.name, phone: data.data.student.phone })
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }, [])

  const updateProfile = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    try {
      const { data } = await api.put('/student/profile', profile)
      setProfile({ name: data.data.student.name, phone: data.data.student.phone })
      updateUser(data.data.student)
      setSuccess('Your profile was updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  if (loading) return <Loading />

  return (
    <div className="container section dashboard-page">
      <div className="dashboard-heading">
        <div><span className="eyebrow">STUDENT DASHBOARD</span><h1>Welcome, {user.name.split(' ')[0]}</h1><p>Your shortlist and account details, all in one place.</p></div>
        <Link className="button button-primary" to="/hostels">Find a hostel <ArrowRight size={16} /></Link>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      <div className="stat-grid two-stats">
        <StatCard label="Available hostels" value={dashboard?.statistics.availableHostels ?? 0} note="Approved and active listings" />
        <StatCard label="Saved stays" value={dashboard?.statistics.favourites ?? 0} note="Your personal shortlist" />
      </div>
      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-heading"><div><span className="eyebrow">ACCOUNT</span><h2>Your profile</h2></div><BadgeCheck className="panel-icon" /></div>
          <form className="stack-form" onSubmit={updateProfile}>
            <label>Full name<input required minLength="2" maxLength="100" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
            <label>Email address<input disabled value={user.email} /></label>
            <label>Phone number<input required value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></label>
            <ErrorMessage>{error}</ErrorMessage>
            <SuccessMessage>{success}</SuccessMessage>
            <button className="button button-primary">Save profile</button>
          </form>
        </section>
        <section className="panel saved-panel">
          <div className="panel-heading"><div><span className="eyebrow">YOUR SHORTLIST</span><h2>Saved hostels</h2></div></div>
          <p>Keep the places you like together and come back when you’re ready.</p>
          <Link className="button button-outline" to="/student/favourites">View favourites <ArrowRight size={15} /></Link>
        </section>
      </div>
    </div>
  )
}

export function StudentFavouritesPage() {
  const [hostels, setHostels] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => api.get('/student/favourites')
    .then(({ data }) => setHostels(data.data.favourites))
    .catch((requestError) => setError(getErrorMessage(requestError)))
    .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  return (
    <div className="container section">
      <div className="page-title"><span className="eyebrow">STUDENT DASHBOARD</span><h1>Your saved stays</h1><p>Only active, approved hostels appear in your favourites.</p></div>
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? <Loading /> : hostels.length ? <div className="hostel-grid">{hostels.map((hostel) => <HostelCard key={hostel.id} hostel={hostel} savedInitially onFavoriteChange={(saved) => { if (!saved) setHostels((current) => current.filter((item) => item.id !== hostel.id)) }} onError={setError} />)}</div> : <EmptyState title="No favourites yet">Browse approved hostels and tap the heart to save the ones you like.</EmptyState>}
    </div>
  )
}

export function OwnerDashboardPage() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [hostels, setHostels] = useState([])
  const [formHostel, setFormHostel] = useState(undefined)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone })

  const load = async () => {
    return api.get('/owner/dashboard')
      .then(async ({ data }) => {
      setDashboard(data.data)
      setProfile({ name: data.data.application.name, phone: data.data.application.phone })
      if (data.data.application.ownerApprovalStatus === 'APPROVED') {
        const listings = await api.get('/owner/hostels')
        setHostels(listings.data.data.hostels)
      } else {
        setHostels([])
      }
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const submitListing = async (payload) => {
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      if (formHostel) {
        await api.put(`/owner/hostels/${formHostel.id}`, payload)
        setSuccess('Listing updated and sent for review.')
      } else {
        await api.post('/owner/hostels', payload)
        setSuccess('Listing submitted for admin approval.')
      }
      setFormHostel(undefined)
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const deleteListing = async (id) => {
    if (!window.confirm('Delete this hostel listing? This cannot be undone.')) return
    try {
      await api.delete(`/owner/hostels/${id}`)
      setSuccess('Hostel listing deleted.')
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  const reapply = async (event) => {
    event.preventDefault()
    setError('')
    try {
      await api.post('/owner/application/reapply', profile)
      setSuccess('Your updated application is pending admin review.')
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  if (loading) return <Loading />

  const application = dashboard?.application
  const status = application?.ownerApprovalStatus || user.ownerApprovalStatus
  return (
    <div className="container section dashboard-page">
      <div className="dashboard-heading">
        <div><span className="eyebrow">HOSTEL OWNER PORTAL</span><h1>Your owner dashboard</h1><p>Manage your application and hostel listings.</p></div>
        <span className={`status-pill status-${status?.toLowerCase()}`}>{status}</span>
      </div>
      <ErrorMessage>{error}</ErrorMessage><SuccessMessage>{success}</SuccessMessage>
      {status === 'PENDING' && <section className="status-banner"><span className="status-mark">↻</span><div><h2>Application under review</h2><p>An administrator must approve your owner account before you can publish hostel listings.</p></div></section>}
      {status === 'REJECTED' && <section className="panel rejection-panel"><span className="eyebrow">APPLICATION UPDATE</span><h2>Your application needs attention</h2><p><strong>Reason:</strong> {application?.rejectionReason || 'Please review your details and resubmit.'}</p><form className="form-grid" onSubmit={reapply}><label>Full name<input required minLength="2" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label><label>Phone number<input required value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></label><button className="button button-primary">Update and resubmit</button></form></section>}
      {status === 'APPROVED' && <>
        <div className="stat-grid">
          <StatCard label="All listings" value={dashboard?.statistics.totalHostels ?? 0} note="Managed in your account" />
          <StatCard label="Pending review" value={dashboard?.statistics.pendingHostels ?? 0} note="Awaiting an administrator" />
          <StatCard label="Published" value={dashboard?.statistics.approvedHostels ?? 0} note="Visible to students" />
        </div>
        <div className="dashboard-heading listing-heading"><div><span className="eyebrow">PROPERTY MANAGEMENT</span><h2>Your hostel listings</h2></div><button className="button button-primary" onClick={() => setFormHostel(null)}><CirclePlus size={17} /> Add a hostel</button></div>
        {formHostel !== undefined && <HostelForm key={formHostel?.id || 'new'} hostel={formHostel || null} onSubmit={submitListing} onCancel={() => setFormHostel(undefined)} busy={busy} />}
        {hostels.length ? <div className="owner-list">
          {hostels.map((hostel) => <article className="owner-list-item" key={hostel.id}>
            {hostel.images?.[0] ? <img src={hostel.images[0]} alt="" /> : <div className="owner-list-image">H</div>}
            <div className="owner-list-info"><span className={`status-pill status-${hostel.approvalStatus.toLowerCase()}`}>{hostel.approvalStatus}</span><h3>{hostel.hostelName}</h3><p>{hostel.city} · {money(hostel.monthlyRent)} / month</p>{hostel.rejectionReason && <small className="reason-text">{hostel.rejectionReason}</small>}</div>
            <div className="owner-list-actions"><button className="icon-button" aria-label="Edit listing" onClick={() => setFormHostel(hostel)}><Pencil size={17} /></button><button className="icon-button danger-icon" aria-label="Delete listing" onClick={() => deleteListing(hostel.id)}><Trash2 size={17} /></button></div>
          </article>)}
        </div> : formHostel === undefined && <EmptyState title="No hostel listings yet">Create a listing to start sharing your property with students.</EmptyState>}
      </>}
    </div>
  )
}

export function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null)
  const [owners, setOwners] = useState([])
  const [hostels, setHostels] = useState([])
  const [managedHostels, setManagedHostels] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = () => Promise.all([
    api.get('/admin/dashboard'),
    api.get('/admin/owners/pending?limit=100'),
    api.get('/admin/hostels/pending?limit=100'),
    api.get('/admin/hostels?limit=100'),
    api.get('/admin/users?limit=10'),
  ]).then(([dashboardResponse, ownersResponse, hostelsResponse, managedHostelsResponse, usersResponse]) => {
    setDashboard(dashboardResponse.data.data.statistics)
    setOwners(ownersResponse.data.data.owners)
    setHostels(hostelsResponse.data.data.hostels)
    setManagedHostels(managedHostelsResponse.data.data.hostels)
    setUsers(usersResponse.data.data.users)
  }).catch((requestError) => setError(getErrorMessage(requestError))).finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const review = async (kind, item, decision) => {
    let reason
    if (decision === 'reject') {
      reason = window.prompt(`Why are you rejecting ${kind === 'owner' ? 'this owner application' : 'this hostel listing'}?`)
      if (reason === null) return
      if (!reason.trim()) {
        setError('A rejection reason is required.')
        return
      }
    }
    try {
      const endpoint = kind === 'owner' ? `/admin/owners/${item.id}` : `/admin/hostels/${item.id}`
      await api.patch(`${endpoint}/${decision}`, decision === 'reject' ? { reason } : {})
      setSuccess(`${kind === 'owner' ? 'Owner application' : 'Hostel listing'} ${decision === 'approve' ? 'approved' : 'rejected'}.`)
      setError('')
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  const changeActivation = async (hostel) => {
    try {
      await api.patch(`/admin/hostels/${hostel.id}/${hostel.isActive ? 'deactivate' : 'activate'}`)
      setSuccess(`Listing ${hostel.isActive ? 'deactivated' : 'activated'}.`)
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  const removeHostel = async (hostel) => {
    if (!window.confirm(`Permanently delete "${hostel.hostelName}"?`)) return
    try {
      await api.delete(`/admin/hostels/${hostel.id}`)
      setSuccess('Hostel listing deleted.')
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  const removeUser = async (user) => {
    if (!window.confirm(`Permanently delete ${user.name} and related records?`)) return
    try {
      await api.delete(`/admin/users/${user.id}`)
      setSuccess('User and related records deleted.')
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  if (loading) return <Loading />
  const statistics = dashboard || {}
  return (
    <div className="container section dashboard-page">
      <div className="dashboard-heading"><div><span className="eyebrow">PLATFORM MANAGEMENT</span><h1>Admin dashboard</h1><p>Review applications and keep HOSTELLER listings up to date.</p></div><ShieldCheck size={30} className="admin-shield" /></div>
      <ErrorMessage>{error}</ErrorMessage><SuccessMessage>{success}</SuccessMessage>
      <div className="stat-grid admin-stats">
        <StatCard label="Students" value={statistics.totalStudents ?? 0} note="Registered accounts" />
        <StatCard label="Hostel owners" value={statistics.totalOwners ?? 0} note={`${statistics.approvedOwners ?? 0} approved`} />
        <StatCard label="Owner applications" value={statistics.pendingOwners ?? 0} note="Awaiting review" />
        <StatCard label="Hostel listings" value={statistics.totalHostels ?? 0} note={`${statistics.pendingHostels ?? 0} pending approval`} />
      </div>
      <section className="panel admin-section">
        <div className="panel-heading"><div><span className="eyebrow">OWNER VERIFICATION</span><h2>Pending owner applications <span className="count-badge">{owners.length}</span></h2></div></div>
        {owners.length ? <div className="review-list">{owners.map((owner) => <article className="review-row" key={owner.id}>
          <div className="avatar">{owner.name.slice(0, 1).toUpperCase()}</div><div className="review-main"><strong>{owner.name}</strong><span>{owner.email} · {owner.phone}</span><small>Applied {new Date(owner.createdAt).toLocaleDateString()}</small></div>
          <div className="review-actions"><button className="button button-primary button-small" onClick={() => review('owner', owner, 'approve')}>Approve</button><button className="button button-outline button-small" onClick={() => review('owner', owner, 'reject')}>Reject</button></div>
        </article>)}</div> : <EmptyState title="No pending owner applications">New owner registrations will appear here.</EmptyState>}
      </section>
      <section className="panel admin-section">
        <div className="panel-heading"><div><span className="eyebrow">LISTING REVIEW</span><h2>Pending hostel listings <span className="count-badge">{hostels.length}</span></h2></div></div>
        {hostels.length ? <div className="review-list">{hostels.map((hostel) => <article className="review-row hostel-review-row" key={hostel.id}>
          <div className="review-main"><strong>{hostel.hostelName}</strong><span>{hostel.city} · {hostel.owner?.name || 'Owner'} · {money(hostel.monthlyRent)}/month</span><small>{hostel.hostelType.replace('_', ' ')} · {hostel.availableBeds} beds · {hostel.amenities.join(', ')}</small>{hostel.images?.[0] && <a className="text-link" href={hostel.images[0]} target="_blank" rel="noreferrer">View first photo</a>}</div>
          <div className="review-actions"><button className="button button-primary button-small" onClick={() => review('hostel', hostel, 'approve')}>Approve</button><button className="button button-outline button-small" onClick={() => review('hostel', hostel, 'reject')}>Reject</button></div>
        </article>)}</div> : <EmptyState title="No pending hostel listings">New submissions from approved owners will appear here.</EmptyState>}
      </section>
      <section className="panel admin-section">
        <div className="panel-heading"><div><span className="eyebrow">LISTING MANAGEMENT</span><h2>All hostel listings</h2></div></div>
        {managedHostels.length ? <div className="review-list">{managedHostels.map((hostel) => <article className="review-row" key={hostel.id}>
          <div className="review-main"><strong>{hostel.hostelName}</strong><span>{hostel.city} · {hostel.owner?.name || 'Owner'}</span><small><span className={`status-pill status-${hostel.approvalStatus.toLowerCase()}`}>{hostel.approvalStatus}</span> · {hostel.isActive ? 'Active' : 'Inactive'}</small></div>
          <div className="review-actions">{hostel.approvalStatus === 'APPROVED' && <button className="button button-outline button-small" onClick={() => changeActivation(hostel)}>{hostel.isActive ? 'Deactivate' : 'Activate'}</button>}<button className="icon-button danger-icon" aria-label={`Delete ${hostel.hostelName}`} onClick={() => removeHostel(hostel)}><Trash2 size={16} /></button></div>
        </article>)}</div> : <EmptyState title="No hostel listings">Listings will appear here after owners submit them.</EmptyState>}
      </section>
      <section className="panel admin-section">
        <div className="panel-heading"><div><span className="eyebrow">ACCOUNT MANAGEMENT</span><h2>Recent users</h2></div></div>
        {users.length ? <div className="review-list">{users.map((account) => <article className="review-row" key={account.id}>
          <div className="avatar">{account.name.slice(0, 1).toUpperCase()}</div><div className="review-main"><strong>{account.name}</strong><span>{account.email} · {account.role.replace('_', ' ')}</span><small>{account.isActive ? 'Active' : 'Inactive'} · {new Date(account.createdAt).toLocaleDateString()}</small></div>
          {account.role !== 'ADMIN' && <button className="icon-button danger-icon" aria-label={`Delete ${account.name}`} onClick={() => removeUser(account)}><Trash2 size={17} /></button>}
        </article>)}</div> : <EmptyState title="No user accounts">Registered users appear here.</EmptyState>}
      </section>
    </div>
  )
}
