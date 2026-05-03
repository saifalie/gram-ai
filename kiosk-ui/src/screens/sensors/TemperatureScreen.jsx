import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import useStore from '../../store'
import config from '../../config'
import SensorWrapper from '../../components/SensorWrapper'

function TemperatureScreen({ onNext }) {
  const setReading = useStore((s) => s.setReading)
  const [temp, setTemp] = useState(null)
  const [done, setDone] = useState(false)
  const doneRef = useRef(false)
  const [started, setStarted] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const intervalRef = useRef(null)
  const timeoutRef = useRef(null)

  function startReading() {
    setStarted(true)
    setTemp(null)
    setDone(false)

    intervalRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${config.API_BASE}/api/sensors/live`)
        const data = await res.json()
        if (data.temperature && data.temperature >= 34 && data.temperature <= 42) {
          setTemp(data.temperature)
          setDone(true)
          doneRef.current = true
          clearInterval(intervalRef.current)
          clearTimeout(timeoutRef.current)
          setReading('temperature', data.temperature)
          setTimeout(onNext, 1500)
        }
      } catch (e) {}
    }, 500)

    timeoutRef.current = setTimeout(() => {
      clearInterval(intervalRef.current)
      if (!doneRef.current) {
        if (retryCount < 3) {
          setRetryCount((r) => r + 1)
          setStarted(false)
        } else {
          setReading('temperature', null)
          onNext()
        }
      }
    }, 20000)
  }

  useEffect(() => {
    return () => {
      clearInterval(intervalRef.current)
      clearTimeout(timeoutRef.current)
    }
  }, [])

  function handleSkip() {
    clearInterval(intervalRef.current)
    clearTimeout(timeoutRef.current)
    setReading('temperature', null)
    onNext()
  }

  return (
    <SensorWrapper
      title="अपनी कलाई सेंसर के पास लाएं"
      subtitle="Hold your wrist close to the sensor"
      animation={<div className="text-9xl">🌡️</div>}
      readyHint="कलाई को सेंसर से 2-3 सेंटीमीटर दूर रखें"
      onStart={startReading}
      hasPresence={temp !== null}
      onSkip={handleSkip}
      retryCount={retryCount}
    >
      <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 2 }}
        className="text-8xl">🌡️</motion.div>

      {temp ? (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
          className="text-6xl font-bold text-green-400">{temp.toFixed(1)}°C</motion.div>
      ) : (
        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-gray-400 text-xl">रीडिंग ले रहे हैं…</motion.div>
      )}

      {done && <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-5xl">✅</motion.div>}
    </SensorWrapper>
  )
}

export default TemperatureScreen
