import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import useStore from '../store'
import { tAuto } from '../i18n'
import config from '../config'

const ROLES = ['farmer', 'labour', 'homemaker', 'elderly', 'student']
const ROLE_LABELS = { farmer: 'किसान', labour: 'मजदूर', homemaker: 'गृहिणी', elderly: 'बुजुर्ग', student: 'छात्र' }
const ROLE_ICONS = { farmer: '🌾', labour: '🔨', homemaker: '🏠', elderly: '👴', student: '📚' }

function RegisterScreen() {
  const navigate = useNavigate()
  const setPatient = useStore((s) => s.setPatient)
  const setSessionId = useStore((s) => s.setSessionId)
  const language = useStore((s) => s.language)
  const mode = useStore((s) => s.mode)
  const [form, setForm] = useState({ name: '', age: '', gender: '', village: '', role: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isValid = form.name && form.age && form.gender && form.village && form.role && form.phone.length === 10

  async function handleSubmit() {
    if (!isValid) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${config.API_BASE}/api/patients/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, age: parseInt(form.age), language }),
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
        navigate(mode === 'special' ? '/special' : '/sensors')
      } else {
        setError('पंजीकरण विफल। दोबारा कोशिश करें।')
      }
    } catch (e) {
      setError('सर्वर से कनेक्ट नहीं हो सका।')
    }
    setLoading(false)
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-6 px-8" style={{ backgroundColor: '#0A0F1E' }}>
      <motion.h1 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-3xl font-bold text-white">{tAuto('register_title')}</motion.h1>

      <div className="w-full max-w-lg flex flex-col gap-4">
        <input
          className="w-full px-4 py-3 rounded-xl bg-gray-800 text-white text-lg border border-gray-700 outline-none"
          placeholder={tAuto("name")}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <div className="flex gap-4">
          <input
            className="flex-1 px-4 py-3 rounded-xl bg-gray-800 text-white text-lg border border-gray-700 outline-none"
            placeholder="आयु"
            type="number"
            value={form.age}
            onChange={(e) => setForm({ ...form, age: e.target.value })}
          />
          <div className="flex gap-2">
            {['male', 'female', 'other'].map((g) => (
              <button
                key={g}
                onClick={() => setForm({ ...form, gender: g })}
                className="px-4 py-3 rounded-xl border text-sm cursor-pointer"
                style={{
                  backgroundColor: form.gender === g ? '#166534' : '#1f2937',
                  borderColor: form.gender === g ? '#22c55e' : '#374151',
                  color: form.gender === g ? '#86efac' : '#9ca3af',
                }}
              >
                {g === 'male' ? 'पुरुष' : g === 'female' ? 'महिला' : 'अन्य'}
              </button>
            ))}
          </div>
        </div>
        <input
          className="w-full px-4 py-3 rounded-xl bg-gray-800 text-white text-lg border border-gray-700 outline-none"
          placeholder={tAuto("village")}
          value={form.village}
          onChange={(e) => setForm({ ...form, village: e.target.value })}
        />
        <div className="flex gap-2 flex-wrap">
          {ROLES.map((r) => (
            <button
              key={r}
              onClick={() => setForm({ ...form, role: r })}
              className="flex items-center gap-2 px-4 py-3 rounded-xl border text-sm cursor-pointer"
              style={{
                backgroundColor: form.role === r ? '#1e3a5f' : '#1f2937',
                borderColor: form.role === r ? '#3b82f6' : '#374151',
                color: form.role === r ? '#93c5fd' : '#9ca3af',
              }}
            >
              <span>{ROLE_ICONS[r]}</span>
              <span>{ROLE_LABELS[r]}</span>
            </button>
          ))}
        </div>
        <input
          className="w-full px-4 py-3 rounded-xl bg-gray-800 text-white text-lg border border-gray-700 outline-none"
          placeholder="मोबाइल नंबर (10 अंक)"
          type="number"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleSubmit}
          disabled={!isValid || loading}
          className="w-full py-4 rounded-xl text-lg font-bold cursor-pointer"
          style={{
            backgroundColor: isValid ? '#166534' : '#1f2937',
            color: isValid ? '#86efac' : '#4b5563',
          }}
        >
          {loading ? 'जमा हो रहा है...' : 'जमा करें'}
        </motion.button>
        <button onClick={() => navigate('/login')} className="text-gray-500 text-sm text-center cursor-pointer">
          पहले से पंजीकृत हैं? लॉगिन करें
        </button>
      </div>
    </div>
  )
}

export default RegisterScreen
