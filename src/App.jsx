import { useState } from 'react'
import DonorSignupForm from './components/DonorSignupForm'
import RequestForm from './components/RequestForm'
import MatchResults from './components/MatchResults'
import './App.css'

const TABS = [
  { id: 'donor', label: 'I\'m a donor' },
  { id: 'hospital', label: 'I need blood' },
  { id: 'matches', label: 'View matches' },
]

function App() {
  const [activeTab, setActiveTab] = useState('donor')
  const [justSubmittedRequestId, setJustSubmittedRequestId] = useState(null)

  function handleRequestSubmitted(newRequestId) {
    setJustSubmittedRequestId(newRequestId)
    setActiveTab('matches')
  }

  return (
    <div className="app-background">
      <div className="tab-bar">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'donor' && <DonorSignupForm />}
      {activeTab === 'hospital' && <RequestForm onSubmitted={handleRequestSubmitted} />}
      {activeTab === 'matches' && <MatchResults initialRequestId={justSubmittedRequestId} />}
    </div>
  )
}

export default App