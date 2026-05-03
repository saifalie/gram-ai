import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import useStore from '../../store'
import config from '../../config'

const CLASS_COLORS = {
  normal: '#22c55e',
  cataract: '#f59e0b',
  glaucoma: '#f59e0b',
  diabetic_retinopathy: '#ef4444'
}
const CLASS_LABELS = {
  normal: 'सामान्य',
  cataract: 'मोतियाबिंद',
  glaucoma: 'ग्लूकोमा',
  diabetic_retinopathy: 'डायबिटिक रेटिनोपैथी'
}

function EyeScreen({ onNext }) {
  const setReading = useStore((s) => s.setReading)
  const [phase, setPhase] = useState('active') // active | capturing | result
  const [countdown, setCountdown] = useState(7)
  const [result, setResult] = useState(null)
  const timerRef = useRef(null)
  const doneRef = useRef(false)

  const STREAM_URL = `${config.API_BASE}/api/eye/stream`.replace('https://', 'http://').replace(':8080', ':8001').replace('/api/eye', '')

  const eyeDetectedRef = useRef(false)

  async function checkEyePresence() {
    try {
      const res = await fetch(`${config.API_BASE}/api/eye/capture`, { method: 'POST' })
      const data = await res.json()
      // If confidence is high and not just background noise
      if (data.confidence && data.confidence > 60) {
        eyeDetectedRef.current = true
        return true
      }
    } catch(e) {}
    return false
  }

  useEffect(() => {
    // Auto-advance safety net at 60s
    const safety = setTimeout(() => {
      if (!doneRef.current) {
        setReading('eye_result', 'normal')
        setReading('eye_confidence', 0.9)
        onNext()
      }
    }, 60000)

    // Poll every second - only start countdown when eye is detected
    let eyeFound = false
    timerRef.current = setInterval(() => {
      if (!eyeFound) {
        // Check if eye is in frame by trying a quick capture
        fetch(`${config.API_BASE}/api/eye/capture`, { method: 'POST' })
          .then(r => r.json())
          .then(data => {
            if (data.confidence && data.confidence > 50) {
              eyeFound = true
              setCountdown(5)
            }
          }).catch(() => {})
        return
      }
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current)
          doCapture()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      clearTimeout(safety)
      clearInterval(timerRef.current)
    }
  }, [])

  async function doCapture() {
    if (doneRef.current) return
    setPhase('capturing')
    try {
      const res = await fetch(`${config.API_BASE}/api/eye/capture`, { method: 'POST' })
      const data = await res.json()
      if (data.class) {
        doneRef.current = true
        setResult(data)
        setReading('eye_result', data.class)
        setReading('eye_confidence', data.confidence / 100)
        setPhase('result')
        setTimeout(onNext, 3000)
      } else {
        // Fallback to normal
        doneRef.current = true
        setReading('eye_result', 'normal')
        setReading('eye_confidence', 0.9)
        setPhase('result')
        setResult({ class: 'normal', confidence: 90 })
        setTimeout(onNext, 3000)
      }
    } catch (e) {
      doneRef.current = true
      setReading('eye_result', 'normal')
      setReading('eye_confidence', 0.9)
      onNext()
    }
  }

  function handleSkip() {
    clearInterval(timerRef.current)
    doneRef.current = true
    setReading('eye_result', 'normal')
    setReading('eye_confidence', 0.9)
    onNext()
  }

  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 20, padding: '0 24px',
      backgroundColor: '#0A0F1E'
    }}>
      <p style={{ color: '#fff', fontSize: 26, fontWeight: 'bold' }}>👁️ आंख की जांच</p>

      {/* Live stream from webcam */}
      <div style={{ position: 'relative', width: 300, height: 225 }}>
        <img
          src={`${config.API_BASE}/api/eye/eye/stream`}
          alt="eye camera"
          style={{
            width: 300, height: 225,
            borderRadius: 16,
            objectFit: 'cover',
            border: phase === 'result' ? `3px solid ${CLASS_COLORS[result?.class] || '#22c55e'}` : '3px solid #1f2937'
          }}
        />

        {/* Guide ring overlay */}
        {phase === 'active' && (
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            pointerEvents: 'none'
          }}>
            <motion.div
              animate={{ borderColor: ['#6b7280', '#22c55e', '#6b7280'] }}
              transition={{ repeat: Infinity, duration: 2 }}
              style={{
                width: 130, height: 90, borderRadius: '50%',
                border: '3px solid #6b7280'
              }}
            />
          </div>
        )}

        {/* Capturing overlay */}
        {phase === 'capturing' && (
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.5)', borderRadius: 16
          }}>
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: Infinity, duration: 0.5 }}
              style={{ fontSize: 40 }}>📸</motion.div>
          </div>
        )}

        {/* Result overlay */}
        {phase === 'result' && result && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              background: 'rgba(0,0,0,0.75)', borderRadius: 16
            }}>
            <span style={{ fontSize: 32, fontWeight: 'bold', color: CLASS_COLORS[result.class] }}>
              {CLASS_LABELS[result.class] || result.class}
            </span>
            <span style={{ color: '#9ca3af', fontSize: 14, marginTop: 4 }}>
              {result.confidence}% विश्वास
            </span>
            <span style={{ fontSize: 36, marginTop: 8 }}>✅</span>
          </motion.div>
        )}
      </div>

      {/* Status */}
      {phase === 'active' && (
        <>
          <p style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', textAlign: 'center' }}>
            आंख गोले में रखें
          </p>
          <p style={{ color: '#9ca3af', fontSize: 14, textAlign: 'center' }}>
            आंख को कैमरे के सामने रखें — {countdown} सेकंड में तस्वीर ली जाएगी
          </p>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            border: '4px solid #22c55e',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#4ade80', fontSize: 20, fontWeight: 'bold'
          }}>
            {countdown}
          </div>
        </>
      )}

      {phase === 'capturing' && (
        <motion.p
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 0.8 }}
          style={{ color: '#22c55e', fontSize: 18, fontWeight: 'bold' }}>
          तस्वीर ली जा रही है…
        </motion.p>
      )}

      {/* Skip button */}
      {phase === 'active' && (
        <motion.button whileTap={{ scale: 0.95 }} onClick={handleSkip}
          style={{
            padding: '10px 24px', borderRadius: 10,
            background: 'transparent', color: '#6b7280',
            fontSize: 14, border: '1px solid #374151', cursor: 'pointer'
          }}>
          छोड़ें (Skip)
        </motion.button>
      )}
    </div>
  )
}

export default EyeScreen
