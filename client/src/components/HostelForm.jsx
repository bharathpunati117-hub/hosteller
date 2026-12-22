import { useState } from 'react'

const toFormValues = (hostel) => ({
  hostelName: hostel?.hostelName || '',
  description: hostel?.description || '',
  city: hostel?.city || '',
  address: hostel?.address || '',
  locationUrl: hostel?.locationUrl || '',
  hostelType: hostel?.hostelType || 'CO_ED',
  monthlyRent: hostel?.monthlyRent ?? '',
  roomTypes: hostel?.roomTypes?.map((room) => `${room.name}:${room.rent}`).join(', ') || 'Shared:1',
  availableBeds: hostel?.availableBeds ?? '',
  amenities: hostel?.amenities?.join(', ') || '',
  foodAvailable: hostel?.foodAvailable || false,
  contactNumber: hostel?.contactNumber || '',
  images: hostel?.images?.join('\n') || '',
})

export default function HostelForm({ hostel, onSubmit, onCancel, busy }) {
  const [values, setValues] = useState(() => toFormValues(hostel))

  const update = (event) => {
    const { name, value, checked, type } = event.target
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  const submit = (event) => {
    event.preventDefault()
    const roomTypes = values.roomTypes.split(',').map((entry) => {
      const [name, rent] = entry.split(':')
      return { name: name?.trim(), rent: Number(rent) }
    })
    const images = values.images.split(/\r?\n/).map((image) => image.trim()).filter(Boolean)

    onSubmit({
      ...values,
      monthlyRent: Number(values.monthlyRent),
      availableBeds: Number(values.availableBeds),
      roomTypes,
      amenities: values.amenities.split(',').map((item) => item.trim()).filter(Boolean),
      images,
    })
  }

  return (
    <form className="form-grid hostel-form" onSubmit={submit}>
      <div className="form-heading">
        <div>
          <span className="eyebrow">LISTING DETAILS</span>
          <h3>{hostel ? 'Update your hostel' : 'Create a hostel listing'}</h3>
        </div>
        <button type="button" className="icon-button" onClick={onCancel} aria-label="Close form">×</button>
      </div>
      <label>Hostel name<input required name="hostelName" value={values.hostelName} onChange={update} maxLength="150" /></label>
      <label>City<input required name="city" value={values.city} onChange={update} maxLength="100" /></label>
      <label className="field-wide">Description<textarea required name="description" rows="3" value={values.description} onChange={update} maxLength="2000" /></label>
      <label className="field-wide">Full address<textarea required name="address" rows="2" value={values.address} onChange={update} maxLength="500" /></label>
      <label>Map URL<input type="url" name="locationUrl" value={values.locationUrl} onChange={update} placeholder="https://maps.google.com/..." /></label>
      <label>Hostel type
        <select name="hostelType" value={values.hostelType} onChange={update}>
          <option value="BOYS">Boys</option><option value="GIRLS">Girls</option><option value="CO_ED">Co-ed</option>
        </select>
      </label>
      <label>Monthly rent (₹)<input required type="number" min="1" name="monthlyRent" value={values.monthlyRent} onChange={update} /></label>
      <label>Available beds<input required type="number" min="0" step="1" name="availableBeds" value={values.availableBeds} onChange={update} /></label>
      <label className="field-wide">Room types <span className="field-hint">Format: Single:12000, Shared:8000</span>
        <input required name="roomTypes" value={values.roomTypes} onChange={update} placeholder="Single:12000, Shared:8000" />
      </label>
      <label className="field-wide">Amenities <span className="field-hint">Separate with commas</span>
        <input name="amenities" value={values.amenities} onChange={update} placeholder="Wi-Fi, Laundry, Parking" />
      </label>
      <label>Contact number<input required name="contactNumber" value={values.contactNumber} onChange={update} maxLength="20" /></label>
      <label className="check-field"><input type="checkbox" name="foodAvailable" checked={values.foodAvailable} onChange={update} /> Food available</label>
      <label className="field-wide">Photo URLs <span className="field-hint">One publicly accessible HTTP(S) image URL per line (up to 10).</span>
        <textarea name="images" rows="3" value={values.images} onChange={update} placeholder="https://example.com/hostel-photo.jpg" />
      </label>
      <div className="form-actions field-wide">
        <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : hostel ? 'Save changes' : 'Submit for approval'}</button>
        <button type="button" className="button button-outline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
