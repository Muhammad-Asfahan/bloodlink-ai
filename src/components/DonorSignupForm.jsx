import { useState } from 'react'
import { supabase } from '../supabaseClient'
import './DonorSignupForm.css'

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const MIN_DAYS_BETWEEN_DONATIONS = 56 // standard whole-blood eligibility gap

function daysSince(dateString) {
  if (!dateString) return null
  const then = new Date(dateString)
  const now = new Date()
  return Math.floor((now - then) / (1000 * 60 * 60 * 24))
}

export default function DonorSignupForm() {
  const [form, setForm] = useState({
    name: '',
    bloodType: '',
    phone: '',
    email: '',
    lastDonationDate: '',
    available: true,
  })
  const [coords, setCoords] = useState(null)
  const [status, setStatus] = useState('idle') // idle | saving | success | error
  const [errorMsg, setErrorMsg] = useState('')

  const daysSinceLastDonation = daysSince(form.lastDonationDate)
  const isEligible =
    daysSinceLastDonation === null || daysSinceLastDonation >= MIN_DAYS_BETWEEN_DONATIONS
  const daysUntilEligible = isEligible
    ? 0
    : MIN_DAYS_BETWEEN_DONATIONS - daysSinceLastDonation

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setErrorMsg('Location is not supported on this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setErrorMsg('')
      },
      () => setErrorMsg('Could not get your location. You can still submit without it.')
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('saving')
    setErrorMsg('')

    const { error } = await supabase.from('donors').insert({
      name: form.name,
      blood_type: form.bloodType,
      phone: form.phone,
      email: form.email,
      last_donation_date: form.lastDonationDate || null,
      available: form.available,
      latitude: coords?.lat ?? null,
      longitude: coords?.lng ?? null,
    })

    if (error) {
      setStatus('error')
      setErrorMsg(error.message)
      return
    }

    setStatus('success')
    setForm({
      name: '',
      bloodType: '',
      phone: '',
      email: '',
      lastDonationDate: '',
      available: true,
    })
    setCoords(null)
  }

  return (
    <div className="donor-card">
      <div className="pulse-rail" aria-hidden="true">
        <svg viewBox="0 0 40 400" preserveAspectRatio="none">
          <path
            className="pulse-path"
            d="M0,40 L0,160 L10,160 L16,110 L22,210 L28,160 L40,160 L40,400"
            fill="none"
          />
        </svg>
      </div>

      <div className="donor-card-body">
        <p className="eyebrow">Become a donor</p>
        <h1>Register to save a life</h1>
        <p className="subhead">
          Your profile helps hospitals find eligible, nearby donors the moment an emergency
          request comes in.
        </p>

        <form onSubmit={handleSubmit} className="donor-form">
          <label>
            Full name
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Blood type
            <select name="bloodType" value={form.bloodType} onChange={handleChange} required>
              <option value="" disabled>Select your blood type</option>
              {BLOOD_TYPES.map((bt) => (
                <option key={bt} value={bt}>{bt}</option>
              ))}
            </select>
          </label>

          <label>
            Phone number
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Email
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
            />
          </label>

          <label>
            Last donation date
            <input
              type="date"
              name="lastDonationDate"
              value={form.lastDonationDate}
              onChange={handleChange}
            />
          </label>

          {form.lastDonationDate && (
            <p className={`eligibility-badge ${isEligible ? 'eligible' : 'waiting'}`}>
              {isEligible
                ? 'Eligible to donate now'
                : `Eligible again in ${daysUntilEligible} day${daysUntilEligible === 1 ? '' : 's'}`}
            </p>
          )}

          <label className="checkbox-row">
            <input
              type="checkbox"
              name="available"
              checked={form.available}
              onChange={handleChange}
            />
            I'm currently available to be contacted
          </label>

          <button type="button" className="location-btn" onClick={useMyLocation}>
            {coords ? 'Location added ✓' : 'Share my location'}
          </button>

          {errorMsg && <p className="form-error">{errorMsg}</p>}

          <button type="submit" className="submit-btn" disabled={status === 'saving'}>
            {status === 'saving' ? 'Saving…' : 'Register as a donor'}
          </button>

          {status === 'success' && (
            <p className="form-success">You're registered. Thank you for being ready.</p>
          )}
        </form>
      </div>
    </div>
  )
}