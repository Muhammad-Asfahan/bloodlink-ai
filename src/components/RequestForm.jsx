import { useState } from 'react'
import { supabase } from '../supabaseClient'
import './RequestForm.css'

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export default function RequestForm({ onSubmitted }) {
  const [form, setForm] = useState({
    hospitalName: '',
    bloodTypeNeeded: '',
    unitsNeeded: 1,
    urgency: 'urgent',
    contactInfo: '',
  })
  const [coords, setCoords] = useState(null)
  const [status, setStatus] = useState('idle')
  const [errorMsg, setErrorMsg] = useState('')

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function useMyLocation() {
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setErrorMsg('Could not get location. You can still submit without it.')
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('saving')
    setErrorMsg('')

    const { data, error } = await supabase
      .from('requests')
      .insert({
        hospital_name: form.hospitalName,
        blood_type_needed: form.bloodTypeNeeded,
        units_needed: Number(form.unitsNeeded),
        urgency: form.urgency,
        contact_info: form.contactInfo,
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
      })
      .select()
      .single()

    if (error) {
      setStatus('error')
      setErrorMsg(error.message)
      return
    }

    setStatus('success')
    setForm({ hospitalName: '', bloodTypeNeeded: '', unitsNeeded: 1, urgency: 'urgent', contactInfo: '' })
    setCoords(null)

    if (onSubmitted && data) {
      onSubmitted(data.id)
    }
  }

  return (
    <div className="request-card">
      <p className="eyebrow">Emergency request</p>
      <h1>Request blood now</h1>
      <p className="subhead">We'll match you with eligible donors nearby instantly.</p>

      <form onSubmit={handleSubmit} className="request-form">
        <label>
          Hospital / requester name
          <input type="text" name="hospitalName" value={form.hospitalName} onChange={handleChange} required />
        </label>

        <label>
          Blood type needed
          <select name="bloodTypeNeeded" value={form.bloodTypeNeeded} onChange={handleChange} required>
            <option value="" disabled>Select blood type</option>
            {BLOOD_TYPES.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
          </select>
        </label>

        <label>
          Units needed
          <input type="number" name="unitsNeeded" min="1" value={form.unitsNeeded} onChange={handleChange} required />
        </label>

        <label>
          Urgency
          <select name="urgency" value={form.urgency} onChange={handleChange}>
            <option value="critical">Critical</option>
            <option value="urgent">Urgent</option>
            <option value="routine">Routine</option>
          </select>
        </label>

        <label>
          Contact info
          <input type="text" name="contactInfo" value={form.contactInfo} onChange={handleChange} required />
        </label>

        <button type="button" className="location-btn" onClick={useMyLocation}>
          {coords ? 'Location added ✓' : 'Share hospital location'}
        </button>

        {errorMsg && <p className="form-error">{errorMsg}</p>}

        <button type="submit" className="submit-btn" disabled={status === 'saving'}>
          {status === 'saving' ? 'Submitting…' : 'Submit request'}
        </button>

        {status === 'success' && <p className="form-success">Request submitted. Finding donors...</p>}
      </form>
    </div>
  )
}