import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import useStore from '../../store'
import config from '../../config'
import SensorWrapper from '../../components/SensorWrapper'

function BPScreen({ onNext }) {
  const setReading = useStore((s) => s.setReading)
  const [systolic, setSystolic] = useState(null)
  const [diastolic, setDiastolic] = useState(null)
  const [status, setStatus] = useState('waiting')
  const [countdown, setCountdown] = useState(45)
  const [done, setDone] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [manualMode, setManualMode] = useState(false)
  const [manualInput, setManualInput] = useState('')
  const timerRef = useRef(null)
  const pollRef = useRef(null)
  const timeoutRef = useRef(null)

  const statusMessages = [
    { at: 45, msg: 'कफ तैयार करें…' },
    { at: 35, msg: 'कफ फुला रहा है…' },
    { at: 20, msg: 'माप रहा है…' },
    { at: 5,  msg: 'रीडिंग पढ़ रहे हैं…' },
  ]

  function startReading() {
    setDone(false)
    setSystolic(null)
    setDiastolic(null)
    setCountdown(45)
    setManualMode(false)
    setStatus('waiting')

    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        const msg = statusMessages.find((s) => c <= s.at)
        if (msg) setStatus(msg.msg)
        if (c <= 1) {
          clearInterval(timerRef.current)
          return 0
        }
        return c - 1
      })
    }, 1000)

    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${config.API_BASE}/api/ocr/bp/latest`)
        const data = await res.json()
        if (data.systolic >= 70 && data.diastolic >= 40) {
          clearInterval(pollRef.current)
          clearInterval(timerRef.current)
          clearTimeout(timeoutRef.current)
          setSystolic(data.systolic)
          setDiastolic(data.diastolic)
          setDone(true)
          setReading('bp_systolic', data.systolic)
          setReading('bp_diastolic', data.diastolic)
          setTimeout(onNext, 2000)
        }
      } catch (e) {}
    }, 3000)

    // After 50 seconds show manual entry
    timeoutRef.current = setTimeout(() => {
      clearInterval(pollRef.current)
      clearInterval(timerRef.current)
      setManualMode(true)
    }, 50000)
  }

  function handleManualSubmit() {
    const parts = manualInput.split('/')
    if (parts.length === 2) {
      const sys = parseInt(parts[0])
      const dia = parseInt(parts[1])
      if (sys >= 70 && sys <= 220 && dia >= 40 && dia <= 130) {
        setSystolic(sys)
        setDiastolic(dia)
        setDone(true)
        setReading('bp_systolic', sys)
        setReading('bp_diastolic', dia)
        setTimeout(onNext, 1500)
        return
      }
    }
    alert('सही फॉर्मेट डालें: 120/80')
  }

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current)
      clearInterval(pollRef.current)
      clearTimeout(timeoutRef.current)
    }
  }, [])

  function handleSkip() {
    clearInterval(timerRef.current)
    clearInterval(pollRef.current)
    clearTimeout(timeoutRef.current)
    setReading('bp_systolic', null)
    setReading('bp_diastolic', null)
    onNext()
  }

  return (
    <SensorWrapper
      title="बाईं बांह पर BP कफ लगाएं"
      subtitle="Wrap the BP cuff on your left arm"
      animation={<div className="text-9xl">💪</div>}
      readyHint="कफ को कोहनी से 2 सेंटीमीटर ऊपर लगाएं और बैठ जाएं"
      onStart={startReading}
      hasPresence={true}
      onSkip={handleSkip}
      retryCount={retryCount}
    >
      {!manualMode ? (
        <div className="flex flex-col items-center gap-6 w-full">
          <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 2 }}
            className="text-8xl">🩺</motion.div>

          <motion.p animate={{ opacity: [0.6, 1, 0.6] }} transition={{ repeat: Infinity, duration: 2 }}
            className="text-white text-xl font-medium">{status}</motion.p>

          {systolic ? (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
              className="text-5xl font-bold text-green-400">{systolic}/{diastolic} mmHg</motion.div>
          ) : (
            <div className="w-20 h-20 rounded-full border-4 border-blue-500 flex items-center justify-center">
              <span className="text-blue-400 font-bold text-xl">{countdown}</span>
            </div>
          )}

          {done && <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-5xl">✅</motion.div>}

          <motion.button whileTap={{ scale: 0.95 }} onClick={() => setManualMode(true)}
            className="px-6 py-3 rounded-xl border border-gray-600 text-gray-400 text-sm cursor-pointer"
            style={{ backgroundColor: 'transparent' }}>
            मैन्युअल नंबर दर्ज करें
          </motion.button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-6 w-full max-w-sm">
          <div className="text-6xl">⌨️</div>
          <p className="text-white text-xl font-bold text-center">BP मशीन का नंबर डालें</p>
          <p className="text-gray-400 text-center">फॉर्मेट: 120/80</p>
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="120/80"
            className="w-full py-4 px-6 rounded-2xl text-2xl text-center font-bold border border-gray-600"
            style={{ backgroundColor: '#111827', color: '#fff' }}
          />
          <motion.button whileTap={{ scale: 0.95 }} onClick={handleManualSubmit}
            className="w-full py-4 rounded-2xl text-xl font-bold cursor-pointer"
            style={{ backgroundColor: '#16a34a', color: '#fff' }}>
            ✅ दर्ज करें
          </motion.button>
        </div>
      )}
    </SensorWrapper>
  )
}

export default BPScreen
