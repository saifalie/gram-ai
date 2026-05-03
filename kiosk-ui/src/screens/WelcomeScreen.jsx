import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import useStore from '../store'
import { t, tAuto } from '../i18n'
import config from '../config'

function WelcomeScreen() {
  const navigate = useNavigate()
  const language = useStore((s) => s.language)
  const setMode = useStore((s) => s.setMode)
  const resetSession = useStore((s) => s.resetSession)
  const idleTimer = useRef(null)

  useEffect(() => {
    resetSession()
  }, [])

  useEffect(() => {
    function resetIdle() {
      clearTimeout(idleTimer.current)
      idleTimer.current = setTimeout(() => {
        navigate('/')
      }, 5 * 60 * 1000)
    }
    window.addEventListener('touchstart', resetIdle)
    window.addEventListener('click', resetIdle)
    resetIdle()
    return () => {
      clearTimeout(idleTimer.current)
      window.removeEventListener('touchstart', resetIdle)
      window.removeEventListener('click', resetIdle)
    }
  }, [])

  function handleMode(mode) {
    setMode(mode)
    navigate('/language')
  }

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-12"
      style={{ backgroundColor: '#0A0F1E' }}
    >
      {/* Logo and greeting */}
      <div className="flex flex-col items-center gap-4">
        <motion.div
          animate={{ scale: [1, 1.04, 1] }}
          transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
          className="flex flex-col items-center gap-2"
        >
          <div
            className="text-6xl font-bold tracking-tight"
            style={{ color: '#22c55e' }}
          >
            GramAI
          </div>
          <div className="text-gray-400 text-sm tracking-widest uppercase">
            Doctors treat illness. We prevent it.
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="text-5xl font-bold mt-4"
          style={{ color: '#f0fdf4' }}
        >
          {t('namaste', language)}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.8 }}
          className="text-xl text-gray-400"
        >
          {t('tagline', language)}
        </motion.div>
      </div>

      {/* Mode buttons */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0, duration: 0.6, type: 'spring' }}
        className="flex gap-8"
      >
        {/* Daily Checkup */}
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => handleMode('daily')}
          className="flex flex-col items-center gap-3 px-12 py-8 rounded-3xl border-2 cursor-pointer"
          style={{
            backgroundColor: '#052e16',
            borderColor: '#16a34a',
            minWidth: '220px',
          }}
        >
          <span className="text-5xl">🩺</span>
          <span className="text-2xl font-bold text-green-400">
            {t('daily_checkup', language)}
          </span>
          <span className="text-sm text-green-700">
            {t('daily_checkup_sub', language)}
          </span>
        </motion.button>

        {/* Special Diagnosis */}
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => handleMode('special')}
          className="flex flex-col items-center gap-3 px-12 py-8 rounded-3xl border-2 cursor-pointer"
          style={{
            backgroundColor: '#431407',
            borderColor: '#d97706',
            minWidth: '220px',
          }}
        >
          <span className="text-5xl">🔍</span>
          <span className="text-2xl font-bold text-amber-400">
            {t('special_diagnosis', language)}
          </span>
          <span className="text-sm text-amber-700">
            {t('special_diagnosis_sub', language)}
          </span>
        </motion.button>
      </motion.div>

      {/* Pulse ring at bottom */}
      <motion.div
        animate={{ opacity: [0.3, 0.7, 0.3] }}
        transition={{ repeat: Infinity, duration: 2.5 }}
        className="text-gray-600 text-xs mt-4"
      >
        ● {tAuto('sensor_ready')}
      </motion.div>
    </div>
  )
}

export default WelcomeScreen
