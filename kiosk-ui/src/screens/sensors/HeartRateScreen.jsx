import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import useStore from '../../store'
import config from '../../config'
import SensorWrapper from '../../components/SensorWrapper'

function HeartRateScreen({ onNext }) {
  const setReading = useStore((s) => s.setReading)
  const [hr, setHr] = useState(null)
  const [spo2, setSpo2] = useState(null)
  const [fingerDetected, setFingerDetected] = useState(false)
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState(false)
  const [started, setStarted] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const intervalRef = useRef(null)
  const timeoutRef = useRef(null)

  function startReading() {
    setStarted(true)
    setProgress(0)
    setHr(null)
    setSpo2(null)
    setDone(false)

    intervalRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${config.API_BASE}/api/sensors/live`)
        const data = await res.json()
        setFingerDetected(data.finger_detected || false)
        if (data.finger_detected) {
          if (data.hr >= 40 && data.hr <= 200) setHr(data.hr)
          if (data.spo2 >= 85) setSpo2(data.spo2)
          setProgress((p) => Math.min(p + 5, 100))
        }
      } catch (e) {}
    }, 500)

    // 30 second timeout — save best reading so far, then retry or skip
    timeoutRef.current = setTimeout(() => {
      clearInterval(intervalRef.current)
      if (!done) {
        // Save whatever we have so far (even partial readings)
        setReading('hr', hr)
        setReading('spo2', spo2)
        if (retryCount < 2) {
          setRetryCount((r) => r + 1)
          setStarted(false)
        } else {
          onNext()
        }
      }
    }, 30000)
  }

  useEffect(() => {
    if (progress >= 100 && !done) {
      setDone(true)
      clearInterval(intervalRef.current)
      clearTimeout(timeoutRef.current)
      setReading('hr', hr)
      setReading('spo2', spo2)
      setTimeout(onNext, 1500)
    }
  }, [progress])

  useEffect(() => {
    return () => {
      clearInterval(intervalRef.current)
      clearTimeout(timeoutRef.current)
    }
  }, [])

  function handleSkip() {
    clearInterval(intervalRef.current)
    clearTimeout(timeoutRef.current)
    setReading('hr', null)
    setReading('spo2', null)
    onNext()
  }

  return (
    <SensorWrapper
      title="अपनी उंगली सेंसर स्लॉट में डालें"
      subtitle="Insert your finger into the sensor slot"
      animation={<div className="text-9xl">👆</div>}
      readyHint="लाल रोशनी वाले स्लॉट में उंगली डालें और स्थिर रखें"
      onStart={startReading}
      hasPresence={fingerDetected}
      onSkip={handleSkip}
      retryCount={retryCount}
    >
      {/* Live reading UI */}
      <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 0.8 }}
        className="text-8xl">💓</motion.div>

      {!fingerDetected && (
        <motion.p animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1 }}
          className="text-amber-400 text-lg">उंगली ठीक से नहीं लगी — सेंसर पर रखें</motion.p>
      )}

      <div className="flex gap-12">
        <div className="flex flex-col items-center">
          <span className="text-5xl font-bold text-red-400">{hr || '--'}</span>
          <span className="text-gray-400 text-sm">BPM</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-5xl font-bold text-blue-400">{spo2 || '--'}%</span>
          <span className="text-gray-400 text-sm">SpO2</span>
        </div>
      </div>

      <div className="w-64 h-3 bg-gray-800 rounded-full overflow-hidden">
        <motion.div className="h-full bg-red-500 rounded-full" style={{ width: `${progress}%` }} />
      </div>
      <p className="text-gray-500 text-sm">{Math.round(progress)}% पूर्ण</p>

      {done && <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-5xl">✅</motion.div>}
    </SensorWrapper>
  )
}

export default HeartRateScreen
