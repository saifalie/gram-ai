import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import useStore from '../store'
import config from '../config'

function AIAnalysisScreen() {
  const navigate = useNavigate()
  const patient = useStore((s) => s.patient)
  const readings = useStore((s) => s.readings)
  const sessionId = useStore((s) => s.sessionId)
  const mode = useStore((s) => s.mode)
  const setDiagnosisResult = useStore((s) => s.setDiagnosisResult)

  const [phase, setPhase] = useState('analyzing')
  const [question, setQuestion] = useState(null)
  const [questionCount, setQuestionCount] = useState(0)
  const wsRef = useRef(null)
  const doneRef = useRef(false)

  // ─── DAILY CHECKUP: single-shot, no back-and-forth ───────────────────────
  useEffect(() => {
    if (mode !== 'daily') return

    async function runDailyDiagnosis() {
      try {
        // 1. Push all readings to session first
        if (sessionId && readings && Object.keys(readings).length > 0) {
          for (const [sensor_type, value] of Object.entries(readings)) {
            await fetch(`${config.API_BASE}/api/sessions/${sessionId}/reading`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sensor_type, value, quality_score: 1.0 }),
            }).catch(() => {})
          }
        }

        // 2. Complete session — send readings inline so LLM always has data
        const res = await fetch(`${config.API_BASE}/api/sessions/${sessionId}/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'daily', readings }),
        })
        const data = await res.json()
        console.log('[Daily] Session completed:', data)

        // 3. Poll for result — daily mode AI should respond quickly
        let attempts = 0
        const poll = setInterval(async () => {
          attempts++
          if (doneRef.current) { clearInterval(poll); return }
          if (attempts > 40) {
            clearInterval(poll)
            showFallback()
            return
          }
          try {
            const r = await fetch(`${config.API_BASE}/api/sessions/${sessionId}`)
            const d = await r.json()
            const session = d.session
            if (session?.status === 'completed' && session?.diagnosis?.diagnosis) {
              if (doneRef.current) return
              doneRef.current = true
              clearInterval(poll)
              setDiagnosisResult(session.diagnosis.diagnosis)
              navigate('/results')
            }
          } catch (e) {}
        }, 3000)

      } catch (e) {
        console.error('[Daily] Error:', e)
        showFallback()
      }
    }

    runDailyDiagnosis()
  }, [mode])

  // ─── SPECIAL DIAGNOSIS: WebSocket dynamic question loop ──────────────────
  useEffect(() => {
    if (mode !== 'special') return

    async function runSpecialDiagnosis() {
      // 1. Push all readings to session
      if (sessionId && readings && Object.keys(readings).length > 0) {
        for (const [sensor_type, value] of Object.entries(readings)) {
          await fetch(`${config.API_BASE}/api/sessions/${sessionId}/reading`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sensor_type, value, quality_score: 1.0 }),
          }).catch(() => {})
        }
      }

      // 2. Connect WebSocket
      try {
        const ws = new WebSocket(config.WS_URL)
        wsRef.current = ws

        ws.onopen = () => {
          console.log('[Special] WS connected')
          fetch(`${config.API_BASE}/api/sessions/${sessionId}/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'special' }),
          }).catch(() => {})
        }

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            if (data.type === 'diagnosis_question') {
              const q = data.data || data
              setQuestion(q)
              setPhase('question')
              setQuestionCount((c) => c + 1)
            }
            if (data.type === 'diagnosis_result') {
              const inner = data.data || data
              const diag = inner.diagnosis
              if (diag && !doneRef.current) {
                doneRef.current = true
                setDiagnosisResult(diag)
                navigate('/results')
              }
            }
          } catch (e) {}
        }

        ws.onerror = () => startPolling()
        ws.onclose = () => { if (!doneRef.current) startPolling() }

      } catch (e) {
        startPolling()
      }
    }

    runSpecialDiagnosis()

    return () => {
      if (wsRef.current) wsRef.current.close()
    }
  }, [mode])

  const pollRef = useRef(null)

  function startPolling() {
    if (pollRef.current) return
    let attempts = 0
    pollRef.current = setInterval(async () => {
      attempts++
      if (doneRef.current) { clearInterval(pollRef.current); return }
      if (attempts > 60) { clearInterval(pollRef.current); showFallback(); return }
      try {
        const r = await fetch(`${config.API_BASE}/api/sessions/${sessionId}`)
        const d = await r.json()
        const session = d.session
        if (session?.status === 'completed' && session?.diagnosis?.diagnosis) {
          if (doneRef.current) return
          doneRef.current = true
          clearInterval(pollRef.current)
          setDiagnosisResult(session.diagnosis.diagnosis)
          navigate('/results')
        }
      } catch (e) {}
    }, 3000)
  }

  function showFallback() {
    if (doneRef.current) return
    doneRef.current = true
    const r = readings || {}
    const sys = r.bp_systolic || 118
    const spo2 = r.spo2 || 98
    const temp = r.temperature || 36.8
    let risk = 'GREEN'
    if (sys > 180 || spo2 < 90 || temp > 40) risk = 'RED'
    else if (sys > 140 || spo2 < 95 || temp > 37.5) risk = 'YELLOW'
    const results = {
      GREEN: { risk_level: 'GREEN', summary_hindi: 'आपका स्वास्थ्य सामान्य है।', summary_english: 'Your health is normal.', what_to_do: '30 दिन बाद दोबारा जांच कराएं।', doctor_type: null, return_in_days: 30 },
      YELLOW: { risk_level: 'YELLOW', summary_hindi: 'कुछ स्वास्थ्य संकेतक सामान्य से अधिक हैं।', summary_english: 'Some readings are above normal.', what_to_do: 'नजदीकी PHC में डॉक्टर से मिलें।', doctor_type: 'General Physician', return_in_days: 14 },
      RED: { risk_level: 'RED', summary_hindi: 'आपके स्वास्थ्य संकेतक गंभीर हैं। तुरंत डॉक्टर से मिलें।', summary_english: 'Critical readings. See a doctor immediately.', what_to_do: 'आज ही जिला अस्पताल जाएं।', doctor_type: 'Cardiologist', return_in_days: 1 },
    }
    setDiagnosisResult(results[risk])
    navigate('/results')
  }

  async function handleAnswer(answer) {
    setPhase('analyzing')
    setQuestion(null)
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'diagnosis_answer',
        session_id: sessionId,
        answer,
      }))
    } else {
      await fetch(`${config.API_BASE}/api/diagnosis/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, answer }),
      }).catch(() => {})
    }
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-8 px-8"
      style={{ backgroundColor: '#0A0F1E' }}>
      <AnimatePresence mode="wait">

        {phase === 'analyzing' && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-8"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
              className="w-24 h-24 rounded-full border-4 border-t-green-400 border-green-900"
            />
            <p className="text-2xl font-bold text-white text-center">
              आपकी सभी जानकारी का विश्लेषण हो रहा है…
            </p>
            <motion.div className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  animate={{ scale: [1, 1.4, 1] }}
                  transition={{ repeat: Infinity, duration: 1, delay: i * 0.3 }}
                  className="w-3 h-3 rounded-full bg-green-500"
                />
              ))}
            </motion.div>
            {questionCount > 0 && (
              <p className="text-gray-500 text-sm">{questionCount} प्रश्न पूछे गए</p>
            )}
          </motion.div>
        )}

        {phase === 'question' && question && (
          <motion.div
            key="question"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            className="w-full max-w-lg flex flex-col gap-6"
          >
            <p className="text-sm text-green-400 text-center">प्रश्न • Q{questionCount}</p>
            <p className="text-2xl font-bold text-white text-center leading-relaxed">
              {question.question}
            </p>
            <div className="flex flex-col gap-3">
              {(question.options || []).map((opt, i) => (
                <motion.button
                  key={i}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleAnswer(opt)}
                  className="w-full py-4 px-6 rounded-2xl text-lg text-left cursor-pointer border border-gray-700"
                  style={{ backgroundColor: '#111827', color: '#e5e7eb' }}
                >
                  {opt}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  )
}

export default AIAnalysisScreen
