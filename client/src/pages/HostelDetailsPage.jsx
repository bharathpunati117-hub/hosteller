import { ArrowLeft, Heart, MapPin, Utensils, Users, Wifi } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorMessage, Loading } from '../components/Feedback'
import useAuth from '../context/useAuth'
import api, { getErrorMessage } from '../services/api'

export default function HostelDetailsPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [hostel, setHostel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    api.get(`/hostels/${id}`)
      .then(({ data }) => setHostel(data.data.hostel))
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }, [id])

  const save = async () => {
    if (user?.role !== 'STUDENT') {
      setError('Sign in as a student to save hostels.')
      return
    }
    try {
      if (saved) {
        await api.delete(`/student/favourites/${id}`)
        setSaved(false)
      } else {
        await api.post(`/student/favourites/${id}`)
        setSaved(true)
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  if (loading) return <Loading label="Loading hostel details…" />
  if (!hostel) return <div className="container section"><ErrorMessage>{error || 'Hostel not found.'}</ErrorMessage><Link className="text-link" to="/hostels"><ArrowLeft size={16} /> Back to search</Link></div>

  return (
    <div className="container section detail-page">
      <Link className="text-link" to="/hostels"><ArrowLeft size={16} /> Back to hostels</Link>
      <ErrorMessage>{error}</ErrorMessage>
      <div className="detail-hero">
        {hostel.images?.[0] ? <img src={hostel.images[0]} alt={hostel.hostelName} /> : <div className="detail-placeholder">HOSTELLER</div>}
      </div>
      <div className="detail-grid">
        <section className="detail-main">
          <span className="eyebrow">{hostel.hostelType.replace('_', ' ')} HOSTEL · {hostel.city}</span>
          <h1>{hostel.hostelName}</h1>
          <p className="detail-address"><MapPin size={17} /> {hostel.address}</p>
          <p className="detail-description">{hostel.description}</p>
          <h2>Facilities and amenities</h2>
          <div className="amenity-list">
            {hostel.foodAvailable && <span><Utensils size={16} /> Food available</span>}
            {hostel.amenities.map((amenity) => <span key={amenity}>{amenity.toLowerCase().includes('wi') ? <Wifi size={16} /> : <span className="amenity-dot" />} {amenity}</span>)}
          </div>
          <h2>Room options</h2>
          <div className="room-list">{hostel.roomTypes.map((room) => <div className="room-option" key={room.name}><span>{room.name}</span><strong>₹{Number(room.rent).toLocaleString('en-IN')}<small> / month</small></strong></div>)}</div>
          {hostel.locationUrl && <a className="text-link" href={hostel.locationUrl} target="_blank" rel="noreferrer">Open map location <span aria-hidden="true">↗</span></a>}
        </section>
        <aside className="contact-card">
          <span className="eyebrow">MONTHLY RENT FROM</span>
          <div className="detail-rent">₹{Number(hostel.monthlyRent).toLocaleString('en-IN')}<small> / month</small></div>
          <p><Users size={16} /> {hostel.availableBeds} beds currently available</p>
          <button className="button button-primary button-full" onClick={save}><Heart size={16} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved to favourites' : 'Save this hostel'}</button>
          <div className="contact-divider" />
          <span className="eyebrow">CONTACT THE OWNER</span>
          <strong>{hostel.owner?.name}</strong>
          <a href={`tel:${hostel.contactNumber}`}>{hostel.contactNumber}</a>
          {hostel.owner?.email && <a href={`mailto:${hostel.owner.email}`}>{hostel.owner.email}</a>}
          <p className="privacy-note">Contact details are shown for approved, active listings.</p>
        </aside>
      </div>
    </div>
  )
}
