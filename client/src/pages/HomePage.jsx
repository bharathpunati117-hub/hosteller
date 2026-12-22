import { ArrowRight, BadgeCheck, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import HostelCard from '../components/HostelCard'
import { EmptyState, ErrorMessage, Loading } from '../components/Feedback'
import api, { getErrorMessage } from '../services/api'

export default function HomePage() {
  const [hostels, setHostels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [city, setCity] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/hostels', { params: { limit: 3 } })
      .then(({ data }) => setHostels(data.data.hostels))
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }, [])

  const search = (event) => {
    event.preventDefault()
    const query = new URLSearchParams()
    if (city.trim()) query.set('city', city.trim())
    navigate(`/hostels?${query.toString()}`)
  }

  return (
    <>
      <section className="hero-section">
        <div className="hero-glow" />
        <div className="container hero-content">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow"><Sparkles size={14} /> A better way to find your stay</span>
            <h1>Find your stay.<br /><span>Feel at home.</span></h1>
            <p>Discover verified hostels that fit your life, your budget, and the place you want to be.</p>
            <form className="search-bar" onSubmit={search}>
              <Search size={20} />
              <input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Where are you moving?" aria-label="City" />
              <button className="button button-primary">Explore stays <ArrowRight size={16} /></button>
            </form>
            <div className="hero-proof"><BadgeCheck size={17} /> Every listing is reviewed before it goes live</div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-picture">
              <div className="picture-sun" />
              <div className="picture-building"><i /><i /><i /><i /><i /><i /></div>
              <div className="picture-ground" />
            </div>
            <div className="floating-note"><ShieldCheck size={19} /><span><b>Thoughtfully verified</b><small>Find a place with confidence</small></span></div>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-heading">
          <div><span className="eyebrow">DISCOVER YOUR NEXT PLACE</span><h2>Stays worth settling into</h2></div>
          <Link className="text-link" to="/hostels">Explore all hostels <ArrowRight size={16} /></Link>
        </div>
        <ErrorMessage>{error}</ErrorMessage>
        {loading ? <Loading label="Finding available stays…" /> : hostels.length ? (
          <div className="hostel-grid">
            {hostels.map((hostel) => <HostelCard key={hostel.id} hostel={hostel} onError={setError} />)}
          </div>
        ) : !error ? (
          <EmptyState title="New stays are on the way">No approved listings yet. Check back soon or explore by city.</EmptyState>
        ) : null}
      </section>

      <section className="feature-band">
        <div className="container feature-grid">
          <div><span className="feature-number">01</span><h3>Search with clarity</h3><p>Filter by city, budget, hostel type, and the facilities that matter to you.</p></div>
          <div><span className="feature-number">02</span><h3>Reviewed listings</h3><p>Hostel listings stay hidden until an administrator reviews and approves them.</p></div>
          <div><span className="feature-number">03</span><h3>Your shortlist</h3><p>Save approved hostels to your student account and compare your favourites.</p></div>
        </div>
      </section>

      <section className="container owner-cta">
        <div><span className="eyebrow">FOR HOSTEL OWNERS</span><h2>Bring your place to the right people.</h2><p>Create a listing and manage it in one simple place.</p></div>
        <Link className="button button-dark" to="/owner/register">List your hostel <ArrowRight size={16} /></Link>
      </section>
    </>
  )
}
