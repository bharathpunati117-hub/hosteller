import { ArrowLeft, ArrowRight, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import HostelCard from '../components/HostelCard'
import { EmptyState, ErrorMessage, Loading } from '../components/Feedback'
import api, { getErrorMessage } from '../services/api'

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [hostels, setHostels] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const queryString = searchParams.toString()

  useEffect(() => {
    api.get('/hostels', { params: Object.fromEntries(new URLSearchParams(queryString).entries()) })
      .then(({ data }) => {
        setHostels(data.data.hostels)
        setPagination(data.data.pagination)
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }, [queryString])

  const submit = (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const params = new URLSearchParams()
    formData.forEach((value, key) => {
      if (typeof value === 'string' && value.trim()) params.set(key, value.trim())
    })
    params.set('page', '1')
    params.set('limit', '12')
    setError('')
    setLoading(true)
    setSearchParams(params)
  }

  const changePage = (page) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(page))
    setLoading(true)
    setSearchParams(params)
  }

  const clearFilters = () => {
    setError('')
    setLoading(true)
    setSearchParams({ page: '1', limit: '12' })
  }

  return (
    <div className="container section search-page">
      <div className="page-title"><span className="eyebrow">HOSTEL DIRECTORY</span><h1>Find your next stay</h1><p>Search approved listings and narrow them down to what works for you.</p></div>
      <div className="search-layout">
        <form key={queryString} className="filter-panel" onSubmit={submit}>
          <div className="filter-title"><SlidersHorizontal size={17} /><h2>Filters</h2></div>
          <label>City<input name="city" defaultValue={searchParams.get('city') || ''} placeholder="e.g. Vijayawada" /></label>
          <label>Search<input name="search" defaultValue={searchParams.get('search') || ''} placeholder="Name or location" /></label>
          <div className="filter-pair">
            <label>Min. rent<input type="number" min="0" name="minRent" defaultValue={searchParams.get('minRent') || ''} placeholder="₹" /></label>
            <label>Max. rent<input type="number" min="0" name="maxRent" defaultValue={searchParams.get('maxRent') || ''} placeholder="₹" /></label>
          </div>
          <label>Hostel type
            <select name="hostelType" defaultValue={searchParams.get('hostelType') || ''}>
              <option value="">All types</option><option value="BOYS">Boys</option><option value="GIRLS">Girls</option><option value="CO_ED">Co-ed</option>
            </select>
          </label>
          <label>Food
            <select name="foodAvailable" defaultValue={searchParams.get('foodAvailable') || ''}>
              <option value="">Any</option><option value="true">Available</option><option value="false">Not available</option>
            </select>
          </label>
          <label>Amenities <span className="field-hint">Separate with commas</span><input name="amenities" defaultValue={searchParams.get('amenities') || ''} placeholder="Wi-Fi, Laundry" /></label>
          <button className="button button-primary button-full">Apply filters</button>
          <button type="button" className="button button-quiet button-full" onClick={clearFilters}>Clear filters</button>
        </form>

        <section className="results-panel">
          <div className="results-heading"><div><span className="eyebrow">AVAILABLE STAYS</span><h2>{pagination ? `${pagination.total} hostels found` : 'Hostels'}</h2></div></div>
          <ErrorMessage>{error}</ErrorMessage>
          {loading ? <Loading label="Searching verified listings…" /> : hostels.length ? (
            <>
              <div className="hostel-grid results-grid">{hostels.map((hostel) => <HostelCard key={hostel.id} hostel={hostel} onError={setError} />)}</div>
              {pagination?.totalPages > 1 && <div className="pagination">
                <button className="button button-outline" disabled={pagination.page <= 1} onClick={() => changePage(pagination.page - 1)}><ArrowLeft size={15} /> Previous</button>
                <span>Page {pagination.page} of {pagination.totalPages}</span>
                <button className="button button-outline" disabled={pagination.page >= pagination.totalPages} onClick={() => changePage(pagination.page + 1)}>Next <ArrowRight size={15} /></button>
              </div>}
            </>
          ) : !error ? <EmptyState title="No stays match those filters">Try widening your budget or removing one of the filters.</EmptyState> : null}
        </section>
      </div>
    </div>
  )
}
