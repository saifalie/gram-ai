import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import useStore from '../store'
import { tAuto } from '../i18n'
import config from '../config'

// RISK_CONFIG moved inside component

function ResultsScreen() {
  const RISK_CONFIG = {
    GREEN: { bg: '#052e16', circle: '#16a34a', text: '#86efac', label: tAuto('result_green'), emoji: '✅' },
    YELLOW: { bg: '#431407', circle: '#d97706', text: '#fcd34d', label: tAuto('result_yellow'), emoji: '⚠️' },
    RED: { bg: '#450a0a', circle: '#dc2626', text: '#fca5a5', label: tAuto('result_red'), emoji: '🚨' },
  }
  const navigate = useNavigate()
  const patient = useStore((s) => s.patient)
  const readings = useStore((s) => s.readings)
  const sessionId = useStore((s) => s.sessionId)
  const diagnosisResult = useStore((s) => s.diagnosisResult)

  const result = diagnosisResult || {
    risk_level: 'GREEN',
    summary_hindi: tAuto('language') === 'en' ? 'Your health is normal.' : 'आपका स्वास्थ्य सामान्य है।',
    what_to_do: tAuto('language') === 'en' ? 'Exercise regularly.' : 'नियमित व्यायाम करें।',
    doctor_type: null,
    ayushman_eligible: false,
    return_in_days: 30,
  }

  const risk = result.risk_level || 'GREEN'
  const cfg = RISK_CONFIG[risk] || RISK_CONFIG.GREEN

  useEffect(() => {
    // Trigger print
    if (patient && sessionId) {
      fetch(`${config.API_BASE}/api/printer/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient, readings, result, session_id: sessionId }),
      }).catch(() => {})
    }
  }, [])

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-6 px-8"
      style={{ backgroundColor: cfg.bg }}>

      {/* Risk circle */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      >
        <motion.div
          animate={{ boxShadow: [`0 0 0px ${cfg.circle}`, `0 0 40px ${cfg.circle}`, `0 0 0px ${cfg.circle}`] }}
          transition={{ repeat: Infinity, duration: 2.5 }}
          className="w-40 h-40 rounded-full flex flex-col items-center justify-center border-4"
          style={{ backgroundColor: cfg.bg, borderColor: cfg.circle }}
        >
          <span className="text-4xl">{cfg.emoji}</span>
          <span className="text-xl font-bold mt-1" style={{ color: cfg.text }}>{cfg.label}</span>
        </motion.div>
      </motion.div>

      {/* Summary */}
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="text-xl text-center leading-relaxed max-w-md"
        style={{ color: cfg.text }}
      >
        {localStorage.getItem('gramai_language') === 'en' && result.summary_english ? result.summary_english : result.summary_hindi}
      </motion.p>

      {/* What to do */}
      {result.what_to_do && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="w-full max-w-md p-4 rounded-2xl border"
          style={{ backgroundColor: 'rgba(0,0,0,0.3)', borderColor: cfg.circle }}
        >
          <p className="text-sm text-gray-400 mb-1">{tAuto('what_to_do')}</p>
          <p className="text-lg font-medium" style={{ color: cfg.text }}>{localStorage.getItem('gramai_language') === 'en' && result.what_to_do_english ? result.what_to_do_english : result.what_to_do}</p>
          {result.doctor_type && (
            <p className="text-sm text-gray-400 mt-2">👨‍⚕️ {result.doctor_type}</p>
          )}
        </motion.div>
      )}

      {/* Ayushman */}
      {result.ayushman_eligible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="px-6 py-3 rounded-xl bg-blue-900 border border-blue-500"
        >
          <p className="text-blue-300 font-medium">आयुष्मान भारत: पात्र हैं ✓</p>
        </motion.div>
      )}

      {/* Printing */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1 }}
        className="flex items-center gap-2 text-gray-500 text-sm"
      >
        <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5 }}>
          🖨️ {tAuto('printing')}
        </motion.span>
      </motion.div>

      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => navigate('/thankyou')}
        className="mt-2 px-10 py-4 rounded-2xl text-lg font-bold cursor-pointer"
        style={{ backgroundColor: cfg.circle, color: '#fff' }}
      >
        {tAuto('next_btn')} →
      </motion.button>
    </div>
  )
}

export default ResultsScreen
