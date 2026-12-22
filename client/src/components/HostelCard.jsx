import { ArrowUpRight, Heart, MapPin, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import useAuth from '../context/useAuth'
import api, { getErrorMessage } from '../services/api'

export default function HostelCard({ hostel, onError, savedInitially = false, onFavoriteChange }) {
  const { user } = useAuth()
  const [saved, setSaved] = useState(savedInitially)
  const [busy, setBusy] = useState(false)
  const image = hostel.images?.[0]

  const toggleFavourite = async (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (user?.role !== 'STUDENT') {
      onError?.('Sign in as a student to save hostels.')
      return
    }

    setBusy(true)
    try {
      if (saved) {
        await api.delete(`/student/favourites/${hostel.id}`)
        setSaved(false)
        onFavoriteChange?.(false)
      } else {
        await api.post(`/student/favourites/${hostel.id}`)
        setSaved(true)
        onFavoriteChange?.(true)
      }
    } catch (error) {
      onError?.(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="hostel-card">
      <Link to={`/hostels/${hostel.id}`} className="hostel-card-link">
        <div className={`hostel-image ${image ? 'has-image' : ''}`}>
          {image ? <img src={image} alt={hostel.hostelName} loading="lazy" /> : <span>HOSTELLER</span>}
          <span className="image-type">{hostel.hostelType.replace('_', ' ')}</span>
        </div>
        <div className="hostel-card-body">
          <div className="card-title-row">
            <h3>{hostel.hostelName}</h3>
            <span className="card-arrow"><ArrowUpRight size={17} /></span>
          </div>
          <p className="card-location"><MapPin size={15} /> {hostel.city}</p>
          <div className="card-meta">
            <span><Users size={15} /> {hostel.availableBeds} beds</span>
            {hostel.foodAvailable && <span className="food-badge">Food</span>}
          </div>
          <div className="card-price">
            <strong>₹{Number(hostel.monthlyRent).toLocaleString('en-IN')}</strong>
            <span>/ month</span>
          </div>
        </div>
      </Link>
      <button
        className={`favorite-button ${saved ? 'is-saved' : ''}`}
        type="button"
        disabled={busy}
        aria-label={saved ? 'Remove from favourites' : 'Save hostel'}
        onClick={toggleFavourite}
      >
        <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
      </button>
    </article>
  )
}
