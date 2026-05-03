import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import useStore from '../../store'
import { tAuto } from '../../i18n'
import config from '../../config'

function HeightScreen({ onNext }) {
  const setReading = useStore((s) => s.setReading)
  const [height, setHeight] = useState(null)
  const [done, setDone] = useState(false)

  
  // Auto-advance after 35 seconds if sensor not responding
  useEffect(() => {
    const timeout = setTimeout(() => {
      console.log('[Sensor] Auto-advancing after timeout')
      onNext()
    }, 35000)
    return () => clearTimeout(timeout)
  }, [])

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${config.API_BASE}/api/sensors/live`)
        const data = await res.json()
        if (data.height_cm && data.height_cm >= 100 && data.height_cm <= 220) {
          setHeight(data.height_cm)
          setReading('height_cm', data.height_cm)
          setDone(true)
          clearInterval(interval)
          setTimeout(onNext, 1500)
        }
      } catch (e) {}
    }, 500)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-8">
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="text-8xl">🧍</motion.div>
      <p className="text-2xl font-bold text-white">{tAuto('height_instruction')}</p>
      {height ? (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex flex-col items-center gap-1">
          <span className="text-6xl font-bold text-green-400">{height.toFixed(1)}</span>
          <span className="text-gray-400 text-xl">cm</span>
          <span className="text-4xl mt-2">✅</span>
        </motion.div>
      ) : (
        <motion.p animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5 }} className="text-gray-400 text-lg">
          {tAuto('height_reading_status')}
        </motion.p>
      )}
    </div>
  )
}

export default HeightScreen
