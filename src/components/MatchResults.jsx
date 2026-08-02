import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import './MatchResults.css'

export default function MatchResults({ initialRequestId }) {
  const [requests, setRequests] = useState([])
  const [selectedRequestId, setSelectedRequestId] = useState('')
  const [matches, setMatches] = useState([])
  const [assignedIds, setAssignedIds] = useState([])
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    async function loadRequests() {
      const { data, error } = await supabase
        .from('requests')
        .select('id, hospital_name, blood_type_needed, urgency, created_at')
        .order('created_at', { ascending: false })

      if (error) {
        setErrorMsg(error.message)
        return
      }
      setRequests(data)

      if (initialRequestId) {
        findMatches(initialRequestId)
      }
    }
    loadRequests()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRequestId])

  async function findMatches(requestId) {
    setSelectedRequestId(requestId)
    setLoading(true)
    setErrorMsg('')
    setAssignedIds([])

    const { data, error } = await supabase.rpc('get_matches_for_request', {
      req_id: requestId,
    })

    if (error) {
      setErrorMsg(error.message)
      setMatches([])
    } else {
      setMatches(data)
    }
    setLoading(false)
  }

  async function assignDonor(donorId, score) {
    const { error } = await supabase.from('matches').insert({
      request_id: selectedRequestId,
      donor_id: donorId,
      score: score,
      status: 'pending',
    })

    if (error) {
      setErrorMsg(error.message)
      return
    }

    setAssignedIds((prev) => [...prev, donorId])
  }

  const isShowingOwnRequest = initialRequestId && selectedRequestId === initialRequestId

  return (
    <div className="matches-card">
      <p className="eyebrow">Donor matching</p>
      <h1>{isShowingOwnRequest ? 'Your matches' : 'Find matches for a request'}</h1>

      {isShowingOwnRequest && (
        <p className="subhead">
          Showing donors matched to the request you just submitted.
        </p>
      )}

      <details className="browse-others" open={!initialRequestId}>
        <summary>Browse all requests</summary>
        <div className="request-picker">
          {requests.length === 0 && <p className="empty-note">No requests yet — submit one above.</p>}
          {requests.map((r) => (
            <button
              key={r.id}
              className={`request-chip urgency-${r.urgency} ${selectedRequestId === r.id ? 'active' : ''}`}
              onClick={() => findMatches(r.id)}
            >
              <span className="chip-hospital">{r.hospital_name}</span>
              <span className="chip-meta">{r.blood_type_needed} · {r.urgency}</span>
            </button>
          ))}
        </div>
      </details>

      {loading && <p className="loading-note">Scoring donors…</p>}
      {errorMsg && <p className="form-error">{errorMsg}</p>}

      {!loading && selectedRequestId && matches.length === 0 && !errorMsg && (
        <p className="empty-note">No eligible donors found for this request yet.</p>
      )}

      <div className="matches-list">
        {matches.map((m, i) => (
          <div key={m.donor_id} className="match-row">
            <span className="match-rank">#{i + 1}</span>
            <div className="match-info">
              <strong>{m.name}</strong>
              <span className="match-sub">{m.blood_type} · {m.phone}</span>
            </div>
            <div className="match-meta">
              {m.distance_km != null && <span>{m.distance_km.toFixed(1)} km away</span>}
              <span className="match-score">Score: {m.score.toFixed(0)}</span>
            </div>
            <button
              className="assign-btn"
              disabled={assignedIds.includes(m.donor_id)}
              onClick={() => assignDonor(m.donor_id, m.score)}
            >
              {assignedIds.includes(m.donor_id) ? 'Notified ✓' : 'Notify donor'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}