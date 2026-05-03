import { useState, useEffect, useRef } from 'react'

const API = 'http://192.168.0.100:8080'
const WS = 'ws://192.168.0.100:8080/ws'

function RiskBadge({ level }) {
  const colors = {
    GREEN: 'bg-green-500/20 text-green-400 border border-green-500/40',
    YELLOW: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40',
    RED: 'bg-red-500/20 text-red-400 border border-red-500/40',
  }
  const labels = { GREEN: 'सुरक्षित', YELLOW: 'सावधान', RED: 'तत्काल' }
  return (
    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${colors[level] || 'bg-gray-700 text-gray-400'}`}>
      {labels[level] || level}
    </span>
  )
}

function StatCard({ label, value, sub, color }) {
  return (
    <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
      <div className="text-gray-400 text-xs mb-1">{label}</div>
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
      {sub && <div className="text-gray-500 text-xs mt-1">{sub}</div>}
    </div>
  )
}

function PatientCard({ patient, selected, onClick }) {
  const borderColors = { GREEN: 'border-green-500/50', YELLOW: 'border-yellow-500/50', RED: 'border-red-500/50' }
  const isNew = Date.now() - new Date(patient.completed_at).getTime() < 10000
  return (
    <div
      onClick={onClick}
      className={`p-3 rounded-xl border cursor-pointer transition-all mb-2
        ${selected ? 'bg-gray-700 border-blue-500' : 'bg-gray-800 border-gray-700 hover:border-gray-500'}
        ${borderColors[patient.risk_level] || ''}
        ${isNew ? 'animate-pulse' : ''}`}
    >
      <div className="flex justify-between items-start mb-1">
        <div className="font-semibold text-white text-sm">{patient.name}</div>
        <RiskBadge level={patient.risk_level} />
      </div>
      <div className="text-gray-400 text-xs">{patient.age} वर्ष • {patient.gender} • {patient.village}</div>
      <div className="flex gap-3 mt-2 text-xs text-gray-500">
        {patient.hr && <span>HR {patient.hr}</span>}
        {patient.spo2 && <span>SpO2 {patient.spo2}%</span>}
        {patient.bp && <span>BP {patient.bp}</span>}
        {patient.temp && <span>{patient.temp}°C</span>}
      </div>
    </div>
  )
}

function DetailPanel({ patient }) {
  if (!patient) return (
    <div className="flex items-center justify-center h-full text-gray-600 text-sm">
      कोई मरीज़ चुनें
    </div>
  )
  const readings = patient.readings || {}
  return (
    <div className="overflow-y-auto h-full pr-1">
      <div className="mb-4">
        <div className="text-white font-bold text-lg">{patient.name}</div>
        <div className="text-gray-400 text-sm">{patient.age} वर्ष • {patient.gender} • {patient.village}</div>
        <div className="mt-2"><RiskBadge level={patient.risk_level} /></div>
      </div>

      <div className="bg-gray-800 rounded-xl p-3 mb-3 border border-gray-700">
        <div className="text-gray-400 text-xs mb-2 font-semibold uppercase tracking-wider">जांच परिणाम</div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[
            ['HR', patient.hr ? `${patient.hr} BPM` : 'N/A'],
            ['SpO2', patient.spo2 ? `${patient.spo2}%` : 'N/A'],
            ['Temp', patient.temp ? `${patient.temp}°C` : 'N/A'],
            ['BP', patient.bp || 'N/A'],
            ['Height', patient.height ? `${patient.height} cm` : 'N/A'],
            ['BMI', patient.bmi || 'N/A'],
            ['Eye', patient.eye || 'N/A'],
            ['PHQ-9', patient.phq9 !== undefined ? `${patient.phq9}/27` : 'N/A'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between bg-gray-700/50 rounded px-2 py-1">
              <span className="text-gray-400">{k}</span>
              <span className="text-white font-medium">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {patient.diagnosis_hindi && (
        <div className="bg-gray-800 rounded-xl p-3 mb-3 border border-gray-700">
          <div className="text-gray-400 text-xs mb-2 font-semibold uppercase tracking-wider">AI निदान</div>
          <div className="text-white text-sm leading-relaxed">{patient.diagnosis_hindi}</div>
          {patient.what_to_do && (
            <div className="mt-2 text-yellow-400 text-xs">{patient.what_to_do}</div>
          )}
        </div>
      )}

      <div className="text-gray-600 text-xs text-center mt-2">
        {patient.completed_at ? new Date(patient.completed_at).toLocaleTimeString('hi-IN') : ''}
      </div>
    </div>
  )
}

function OutbreakPanel({ alerts }) {
  if (!alerts.length) return (
    <div className="text-gray-600 text-sm text-center py-4">कोई अलर्ट नहीं</div>
  )
  const colors = {
    WATCH: 'border-yellow-500/50 bg-yellow-500/10',
    WARNING: 'border-orange-500/50 bg-orange-500/10',
    OUTBREAK: 'border-red-500/50 bg-red-500/10 animate-pulse',
  }
  const icons = { WATCH: '👁', WARNING: '⚠️', OUTBREAK: '🚨' }
  return (
    <div className="space-y-2">
      {alerts.map((a, i) => (
        <div key={i} className={`rounded-xl p-3 border ${colors[a.alert_level] || 'border-gray-700'}`}>
          <div className="flex items-center gap-2 mb-1">
            <span>{icons[a.alert_level]}</span>
            <span className="text-white text-xs font-bold">{a.alert_level}</span>
            <span className="text-gray-400 text-xs ml-auto">{a.village}</span>
          </div>
          <div className="text-gray-300 text-xs">{a.symptom} — {a.patient_count} मरीज़</div>
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const [patients, setPatients] = useState([])
  const [selected, setSelected] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [stats, setStats] = useState({ total: 0, green: 0, yellow: 0, red: 0, villageScore: 0 })
  const [connected, setConnected] = useState(false)
  const wsRef = useRef(null)

  useEffect(() => {
    fetchVisits()
    fetchAlerts()
    connectWS()
    const interval = setInterval(fetchVisits, 30000)
    return () => clearInterval(interval)
  }, [])

  async function fetchVisits() {
    try {
      const res = await fetch(`${API}/api/patients/recent-visits`)
      if (!res.ok) return
      const data = await res.json()
      const sorted = (data.visits || []).sort((a, b) => {
        const order = { RED: 0, YELLOW: 1, GREEN: 2 }
        return (order[a.risk_level] ?? 3) - (order[b.risk_level] ?? 3)
      })
      setPatients(sorted)
      const green = sorted.filter(p => p.risk_level === 'GREEN').length
      const yellow = sorted.filter(p => p.risk_level === 'YELLOW').length
      const red = sorted.filter(p => p.risk_level === 'RED').length
      const score = sorted.length
        ? Math.round((green * 100 + yellow * 60 + red * 20) / sorted.length)
        : 0
      setStats({ total: sorted.length, green, yellow, red, villageScore: score })
    } catch (e) {}
  }

  async function fetchAlerts() {
    try {
      const res = await fetch(`${API}/api/surveillance/alerts`)
      if (!res.ok) return
      const data = await res.json()
      setAlerts(data.alerts || [])
    } catch (e) {}
  }

  function connectWS() {
    const ws = new WebSocket(WS)
    wsRef.current = ws
    ws.onopen = () => setConnected(true)
    ws.onclose = () => { setConnected(false); setTimeout(connectWS, 3000) }
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)
        if (msg.type === 'new_patient' || msg.type === 'session_complete') fetchVisits()
        if (msg.type === 'outbreak_alert') fetchAlerts()
      } catch (e) {}
    }
  }

  const scoreColor = stats.villageScore > 70 ? 'text-green-400' : stats.villageScore > 40 ? 'text-yellow-400' : 'text-red-400'

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="text-green-400 font-bold text-xl">GramAI</div>
          <div className="text-gray-400 text-sm">Doctor Dashboard</div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`} />
          <span className="text-gray-400 text-xs">{connected ? 'Live' : 'Connecting...'}</span>
        </div>
      </div>

      {/* Three columns */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left — Stats 25% */}
        <div className="w-1/4 p-4 border-r border-gray-700 overflow-y-auto space-y-3">
          <div className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-2">ग्राम स्वास्थ्य</div>
          <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 text-center">
            <div className="text-gray-400 text-xs mb-1">ग्राम स्वास्थ्य स्कोर</div>
            <div className={`text-5xl font-bold ${scoreColor}`}>{stats.villageScore}</div>
            <div className="text-gray-500 text-xs mt-1">/ 100</div>
          </div>
          <StatCard label="कुल मरीज़ (आज)" value={stats.total} color="text-white" />
          <StatCard label="सुरक्षित" value={stats.green} color="text-green-400" sub="GREEN" />
          <StatCard label="सावधानी" value={stats.yellow} color="text-yellow-400" sub="YELLOW" />
          <StatCard label="तत्काल" value={stats.red} color="text-red-400" sub="RED" />

          <div className="mt-4">
            <div className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-2">अलर्ट</div>
            <OutbreakPanel alerts={alerts} />
          </div>
        </div>

        {/* Center — Queue 50% */}
        <div className="w-1/2 p-4 border-r border-gray-700 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="text-gray-400 text-xs font-semibold uppercase tracking-wider">मरीज़ की कतार</div>
            <div className="text-gray-600 text-xs">{patients.length} मरीज़</div>
          </div>
          {patients.length === 0 && (
            <div className="text-center text-gray-600 py-12 text-sm">अभी कोई मरीज़ नहीं</div>
          )}
          {patients.map((p, i) => (
            <PatientCard
              key={p.visit_id || i}
              patient={p}
              selected={selected?.visit_id === p.visit_id}
              onClick={() => setSelected(p)}
            />
          ))}
        </div>

        {/* Right — Detail 25% */}
        <div className="w-1/4 p-4 overflow-y-auto">
          <div className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-3">मरीज़ विवरण</div>
          <DetailPanel patient={selected} />
        </div>

      </div>
    </div>
  )
}
