import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

function SensorWrapper({
  title,
  subtitle,
  animation,
  readyHint,
  onStart,
  hasPresence,
  onSkip,
  retryCount = 0,
  fullscreen = false,
  children,
}) {
  const [phase, setPhase] = useState('ready')
  const presenceTimer = useRef(null)

  useEffect(() => {
    if (phase !== 'reading') return
    clearTimeout(presenceTimer.current)
    if (hasPresence) return
    presenceTimer.current = setTimeout(() => {
      setPhase('confirming')
    }, 6000)
    return () => clearTimeout(presenceTimer.current)
  }, [phase, hasPresence])

  useEffect(() => {
    if (phase === 'confirming' && hasPresence) setPhase('reading')
  }, [hasPresence, phase])

  function handleReady() {
    setPhase('reading')
    onStart()
  }

  return (
    <div className={fullscreen ? "w-full h-full flex flex-col" : "w-full h-full flex flex-col items-center justify-center gap-6 px-8"}
      style={{ backgroundColor: '#0A0F1E' }}>
      <AnimatePresence mode="wait">

        {phase === 'ready' && (
          <motion.div key="ready"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center gap-6 w-full max-w-md">
            {retryCount > 0 && (
              <div className="px-4 py-2 rounded-xl bg-amber-900 border border-amber-500">
                <p className="text-amber-300 text-sm text-center">दोबारा कोशिश करें ({retryCount}/3)</p>
              </div>
            )}
            <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 2 }}>
              {animation}
            </motion.div>
            <p className="text-white text-2xl font-bold text-center leading-relaxed">{title}</p>
            {subtitle && <p className="text-gray-400 text-base text-center">{subtitle}</p>}
            {readyHint && <p className="text-green-400 text-sm text-center">{readyHint}</p>}
            <motion.button whileTap={{ scale: 0.95 }} onClick={handleReady}
              className="mt-2 w-full max-w-xs py-5 rounded-2xl text-xl font-bold cursor-pointer"
              style={{ backgroundColor: '#16a34a', color: '#fff' }}>
              ✅ मैं तैयार हूँ
            </motion.button>
            {retryCount >= 3 && (
              <motion.button whileTap={{ scale: 0.95 }} onClick={onSkip}
                className="w-full max-w-xs py-3 rounded-2xl text-base cursor-pointer border border-gray-600"
                style={{ backgroundColor: 'transparent', color: '#9ca3af' }}>
                छोड़ें (Skip)
              </motion.button>
            )}
          </motion.div>
        )}

        {phase === 'reading' && (
          <motion.div key="reading"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className={fullscreen ? "w-full h-full flex flex-col" : "w-full h-full flex flex-col items-center justify-center gap-6"}>
            {children}
          </motion.div>
        )}

        {phase === 'confirming' && (
          <motion.div key="confirming"
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-6 w-full max-w-md">
            <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}
              className="text-7xl">🤔</motion.div>
            <p className="text-white text-2xl font-bold text-center">क्या आपने सेंसर पर लगाया?</p>
            <p className="text-gray-400 text-center">{title}</p>
            <div className="flex gap-4 w-full">
              <motion.button whileTap={{ scale: 0.95 }} onClick={() => setPhase('reading')}
                className="flex-1 py-5 rounded-2xl text-xl font-bold cursor-pointer"
                style={{ backgroundColor: '#16a34a', color: '#fff' }}>
                हाँ, लगा दिया ✅
              </motion.button>
              <motion.button whileTap={{ scale: 0.95 }} onClick={() => setPhase('ready')}
                className="flex-1 py-5 rounded-2xl text-xl font-bold cursor-pointer border border-gray-600"
                style={{ backgroundColor: '#111827', color: '#e5e7eb' }}>
                फिर से 🔄
              </motion.button>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  )
}

export default SensorWrapper
