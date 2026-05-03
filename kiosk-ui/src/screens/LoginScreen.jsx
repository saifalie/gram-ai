import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import useStore from '../store'
import { tAuto } from '../i18n'
import config from '../config'

function LoginScreen() {
  const navigate = useNavigate()
  const setPatient = useStore((s) => s.setPatient)
  const setSessionId = useStore((s) => s.setSessionId)
  const setWatchdogAlerts = useStore((s) => s.setWatchdogAlerts)
  const mode = useStore((s) => s.mode)
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function handleKey(key) {
    if (key === 'DEL') {
      setPhone((p) => p.slice(0, -1))
    } else if (phone.length < 10) {
      setPhone((p) => p + key)
    }
  }

  async function handleLogin() {
    if (phone.length !== 10) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${config.API_BASE}/api/patients/login/phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      const data = await res.json()
      if (data.patient) {
        setPatient(data.patient)
        // Create session
        try {
          const simRes = await fetch(`${config.API_BASE}/admin/simulation/status`)
          const simData = await simRes.json().catch(() => ({}))
          const sessRes = await fetch(`${config.API_BASE}/api/sessions/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              patient_id: data.patient.id,
              session_type: 'daily',
              simulation_mode: simData.simulation_mode || false,
              simulation_dataset: simData.dataset || 'green',
            }),
          })
          const sessData = await sessRes.json()
          if (sessData.session_id) setSessionId(sessData.session_id)
        } catch (e) {}
        if (data.watchdog_alerts) setWatchdogAlerts(data.watchdog_alerts)
        navigate(mode === 'special' ? '/special' : '/sensors')
      } else {
        setError('नंबर नहीं मिला। नया पंजीकरण करें।')
      }
    } catch (e) {
      setError('सर्वर से कनेक्ट नहीं हो सका।')
    }
    setLoading(false)
  }

  const keys = ['1','2','3','4','5','6','7','8','9','','0','DEL']

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-8" style={{ backgroundColor: '#0A0F1E' }}>
      <motion.h1 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-3xl font-bold text-white">
        {tAuto('login_title')}
      </motion.h1>

      <div className="flex flex-col items-center gap-6 w-full max-w-xs">
        {/* Phone display */}
        <div className="w-full px-6 py-4 rounded-2xl bg-gray-800 border border-gray-700 text-center">
          <span className="text-4xl font-mono text-white tracking-widest">
            {phone || '__________'}
          </span>
        </div>

        {/* Number pad */}
        <div className="grid grid-cols-3 gap-3 w-full">
          {keys.map((key, i) => (
            <motion.button
              key={i}
              whileTap={{ scale: 0.92 }}
              onClick={() => key && handleKey(key)}
              className="py-4 rounded-xl text-2xl font-bold cursor-pointer"
              style={{
                backgroundColor: key === 'DEL' ? '#374151' : key === '' ? 'transparent' : '#1f2937',
                color: key === 'DEL' ? '#f87171' : '#ffffff',
                cursor: key === '' ? 'default' : 'pointer',
              }}
            >
              {key === 'DEL' ? '⌫' : key}
            </motion.button>
          ))}
        </div>

        {error && <p className="text-red-400 text-sm text-center">{error}</p>}

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleLogin}
          disabled={phone.length !== 10 || loading}
          className="w-full py-4 rounded-xl text-lg font-bold cursor-pointer"
          style={{
            backgroundColor: phone.length === 10 ? '#166534' : '#1f2937',
            color: phone.length === 10 ? '#86efac' : '#4b5563',
          }}
        >
          {loading ? tAuto('retry') : tAuto('submit')}
        </motion.button>

        <button
          onClick={() => navigate('/register')}
          className="text-gray-500 text-sm cursor-pointer"
        >
          {tAuto('new_patient')}
        </button>
      </div>
    </div>
  )
}

export default LoginScreen
