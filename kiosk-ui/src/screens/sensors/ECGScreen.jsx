import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import useStore from '../../store'
import config from '../../config'

// Pure CSS animated ECG — works in all browsers including Safari
// Two identical SVG paths side by side, animated with CSS to scroll left
const ECG_WAVE_PATH = "M0,60 L15,60 L20,58 L25,62 L30,60 L45,60 L50,55 L55,20 L58,80 L62,60 L70,60 L80,60 L85,52 L95,68 L100,60 L115,60 L120,60"

function ECGMonitor({ active, hr }) {
  return (
    <div style={{
      width: '100%', height: '100%',
      backgroundColor: '#000',
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Grid background */}
      <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
        xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="smallgrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(0,200,80,0.12)" strokeWidth="0.5"/>
          </pattern>
          <pattern id="biggrid" width="100" height="100" patternUnits="userSpaceOnUse">
            <rect width="100" height="100" fill="url(#smallgrid)"/>
            <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(0,200,80,0.2)" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#biggrid)" />
      </svg>

      {/* ECG waveform — CSS animated */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <style>{`
          @keyframes ecgScroll {
            from { transform: translateX(0); }
            to { transform: translateX(-50%); }
          }
          .ecg-scroll {
            animation: ecgScroll ${active ? '2s' : '8s'} linear infinite;
            display: flex;
            width: 200%;
          }
        `}</style>

        <div className="ecg-scroll" style={{ position: 'absolute', top: 0, left: 0, height: '100%' }}>
          {/* Two copies for seamless loop */}
          {[0, 1].map((copy) => (
            <svg key={copy} width="50%" height="100%" viewBox="0 0 600 160"
              preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
              {active ? (
                // Real ECG pattern when signal present
                <g>
                  {/* Flat baseline */}
                  <line x1="0" y1="80" x2="80" y2="80" stroke="#00FF88" strokeWidth="2.5" strokeLinecap="round"/>
                  {/* P wave — small bump */}
                  <path d="M80,80 C90,80 95,65 100,80" fill="none" stroke="#00FF88" strokeWidth="2.5" strokeLinecap="round"/>
                  {/* PR segment */}
                  <line x1="100" y1="80" x2="130" y2="80" stroke="#00FF88" strokeWidth="2.5"/>
                  {/* Q dip */}
                  <line x1="130" y1="80" x2="145" y2="95" stroke="#00FF88" strokeWidth="2.5" strokeLinecap="round"/>
                  {/* R spike UP — the big one */}
                  <line x1="145" y1="95" x2="155" y2="10" stroke="#00FF88" strokeWidth="3"
                    style={{ filter: 'drop-shadow(0 0 4px #00FF88)' }} strokeLinecap="round"/>
                  {/* S dip */}
                  <line x1="155" y1="10" x2="165" y2="130" stroke="#00FF88" strokeWidth="3" strokeLinecap="round"/>
                  {/* Return to baseline */}
                  <line x1="165" y1="130" x2="180" y2="80" stroke="#00FF88" strokeWidth="2.5" strokeLinecap="round"/>
                  {/* ST segment */}
                  <line x1="180" y1="80" x2="210" y2="80" stroke="#00FF88" strokeWidth="2.5"/>
                  {/* T wave — smooth bump */}
                  <path d="M210,80 C225,80 235,40 250,40 C265,40 275,80 290,80" fill="none" stroke="#00FF88" strokeWidth="2.5" strokeLinecap="round"/>
                  {/* Flat to end */}
                  <line x1="290" y1="80" x2="600" y2="80" stroke="#00FF88" strokeWidth="2.5"/>
                </g>
              ) : (
                // Slow gentle wave when no signal
                <path d={`M0,80 C50,80 100,${75 + copy * 2},150,80 C200,85 250,80 300,80 C350,75 400,80 450,80 C500,85 550,80 600,80`}
                  fill="none" stroke="rgba(0,255,136,0.4)" strokeWidth="1.5" strokeLinecap="round"/>
              )}
            </svg>
          ))}
        </div>

        {/* HR display — top right */}
        {hr && (
          <div style={{ position: 'absolute', top: 12, right: 20, textAlign: 'right', zIndex: 10 }}>
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              style={{ fontSize: 52, fontWeight: '900', color: '#00FF88',
                lineHeight: 1, textShadow: '0 0 20px rgba(0,255,136,0.5)' }}
            >{hr}</motion.div>
            <div style={{ color: '#4ade80', fontSize: 14, fontWeight: 'bold', letterSpacing: 2 }}>BPM</div>
          </div>
        )}

        {/* SpO2 display — top left */}
        <div style={{ position: 'absolute', top: 12, left: 20, zIndex: 10 }}>
          <div style={{ fontSize: 18, color: 'rgba(0,255,136,0.5)', fontWeight: 'bold', letterSpacing: 1 }}>
            {active ? 'ECG' : 'ECG'}
          </div>
          <div style={{ fontSize: 13, color: active ? '#4ade80' : '#6b7280' }}>
            {active ? '● LIVE' : '○ NO SIGNAL'}
          </div>
        </div>
      </div>

      {/* No signal overlay */}
      <AnimatePresence>
        {!active && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{
              position: 'absolute', bottom: 60, left: 0, right: 0,
              display: 'flex', justifyContent: 'center', zIndex: 10
            }}
          >
            <motion.div
              animate={{ opacity: [0.6, 1, 0.6] }}
              transition={{ repeat: Infinity, duration: 1.2 }}
              style={{
                backgroundColor: 'rgba(245,158,11,0.15)',
                border: '1px solid rgba(245,158,11,0.5)',
                borderRadius: 12, padding: '10px 24px',
                color: '#f59e0b', fontSize: 17, fontWeight: 'bold'
              }}
            >
              ⚠️ हथेलियाँ ECG पैड पर रखें
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ECGScreen({ onNext }) {
  const setReading = useStore((s) => s.setReading)
  const [phase, setPhase] = useState('ready')
  const [hasSignal, setHasSignal] = useState(false)
  const [hr, setHr] = useState(null)
  const [countdown, setCountdown] = useState(7)
  const [done, setDone] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const pollRef = useRef(null)
  const timerRef = useRef(null)
  const countdownRef = useRef(7)
  const doneRef = useRef(false)
  const signalDebounceRef = useRef(null)
  const stableSignalRef = useRef(false)
  const hasSignalRef = useRef(false)

  function startReading() {
    setPhase('reading')
    setDone(false)
    doneRef.current = false
    setCountdown(7)
    countdownRef.current = 7

    // Poll sensor every 300ms
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${config.API_BASE}/api/sensors/live`)
        const data = await res.json()
        const ecgVal = data.ecg_value || 0
        const leadsOn = data.leads_connected === true
        const realSignal = leadsOn
        if (realSignal !== stableSignalRef.current) {
          clearTimeout(signalDebounceRef.current)
          signalDebounceRef.current = setTimeout(() => {
            stableSignalRef.current = realSignal
            hasSignalRef.current = realSignal
            setHasSignal(realSignal)
          }, 1500)
        }
        if (data.hr && data.hr > 30 && data.hr < 200) setHr(data.hr)
      } catch (e) {}
    }, 300)

    // Countdown — only ticks when signal is present
    timerRef.current = setInterval(() => {
      if (!hasSignalRef.current) return // pause when no signal
      countdownRef.current -= 1
      setCountdown(countdownRef.current)
      if (countdownRef.current <= 0) {
        clearInterval(timerRef.current)
        clearInterval(pollRef.current)
        if (!doneRef.current) {
          doneRef.current = true
          setDone(true)
          setReading('ecg', 'recorded')
          setTimeout(onNext, 2000)
        }
      }
    }, 1000)
  }

  useEffect(() => {
    return () => {
      clearInterval(pollRef.current)
      clearInterval(timerRef.current)
    }
  }, [])

  function handleSkip() {
    clearInterval(pollRef.current)
    clearInterval(timerRef.current)
    setReading('ecg', null)
    onNext()
  }

  // READY PHASE
  if (phase === 'ready') {
    return (
      <div style={{
        width: '100%', height: '100%', backgroundColor: '#0A0F1E',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', gap: 24, padding: '0 32px'
      }}>
        {retryCount > 0 && (
          <div style={{ padding: '8px 20px', borderRadius: 12, backgroundColor: 'rgba(217,119,6,0.2)',
            border: '1px solid rgba(217,119,6,0.5)', color: '#fbbf24', fontSize: 15 }}>
            दोबारा कोशिश करें ({retryCount}/3)
          </div>
        )}
        <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 2 }}
          style={{ fontSize: 80 }}>🖐️</motion.div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#fff', fontSize: 26, fontWeight: 'bold', marginBottom: 8 }}>
            दोनों हथेलियाँ ECG पैड पर रखें
          </p>
          <p style={{ color: '#9ca3af', fontSize: 16, marginBottom: 4 }}>
            Place both palms on the copper ECG pads
          </p>
          <p style={{ color: '#4ade80', fontSize: 14 }}>
            बाईं हथेली बाएं पैड पर, दाईं हथेली दाएं पैड पर
          </p>
        </div>
        <motion.button whileTap={{ scale: 0.95 }} onClick={startReading}
          style={{
            width: 280, padding: '18px 0', borderRadius: 16,
            backgroundColor: '#16a34a', color: '#fff',
            fontSize: 20, fontWeight: 'bold', border: 'none', cursor: 'pointer'
          }}>
          ✅ मैं तैयार हूँ
        </motion.button>
        {retryCount >= 3 && (
          <motion.button whileTap={{ scale: 0.95 }} onClick={handleSkip}
            style={{
              width: 280, padding: '14px 0', borderRadius: 16,
              backgroundColor: 'transparent', color: '#9ca3af',
              fontSize: 16, border: '1px solid #374151', cursor: 'pointer'
            }}>
            छोड़ें (Skip)
          </motion.button>
        )}
      </div>
    )
  }

  // READING PHASE — full screen ECG monitor
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: '#000' }}>

      {/* ECG Monitor — takes all space except bottom bar */}
      <div style={{ flex: 1, minHeight: 0 }}>
        <ECGMonitor active={hasSignal} hr={hr} />
      </div>

      {/* Bottom status bar */}
      <div style={{
        backgroundColor: '#0A0F1E', borderTop: '1px solid #1f2937',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 28px', flexShrink: 0
      }}>
        <div>
          <div style={{ color: hasSignal ? '#4ade80' : '#f59e0b', fontSize: 16, fontWeight: 'bold' }}>
            {hasSignal ? '● ECG रिकॉर्ड हो रहा है' : '○ सिग्नल का इंतज़ार है'}
          </div>
          <div style={{ color: '#6b7280', fontSize: 13, marginTop: 2 }}>
            {hasSignal ? 'हथेलियाँ स्थिर रखें' : 'हथेलियाँ पैड पर रखें'}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {done ? (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
              style={{ fontSize: 36 }}>✅</motion.div>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                border: `4px solid ${hasSignal ? '#22c55e' : '#374151'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backgroundColor: 'rgba(0,0,0,0.3)'
              }}>
                <span style={{ color: hasSignal ? '#4ade80' : '#6b7280', fontWeight: 'bold', fontSize: 16 }}>
                  {countdown}
                </span>
              </div>
              <div style={{ color: '#6b7280', fontSize: 11, marginTop: 4 }}>सेकंड</div>
            </div>
          )}
          <motion.button whileTap={{ scale: 0.95 }} onClick={handleSkip}
            style={{
              padding: '8px 16px', borderRadius: 8,
              backgroundColor: 'transparent', color: '#6b7280',
              fontSize: 13, border: '1px solid #374151', cursor: 'pointer'
            }}>
            छोड़ें
          </motion.button>
        </div>
      </div>
    </div>
  )
}

export default ECGScreen
