import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import useStore from '../store'
import config from '../config'

const SENSOR_LABELS = {
  temperature: '🌡️ तापमान',
  heartrate: '❤️ हृदय गति + SpO2',
  ecg: '📈 ECG जांच',
  eye: '👁️ आँख की जांच',
  bp: '🩺 रक्तचाप',
  height: '📏 ऊंचाई',
  weight: '⚖️ वजन',
  phq9: '🧠 मानसिक स्वास्थ्य',
}

function SpecialChatScreen() {
  const navigate = useNavigate()
  const patient = useStore((s) => s.patient)
  const symptomsText = useStore((s) => s.symptomsText)
  const sessionId = useStore((s) => s.sessionId)
  const setSelectedSensors = useStore((s) => s.setSelectedSensors)
  const setDiagnosisResult = useStore((s) => s.setDiagnosisResult)
  const sensorReadings = useStore((s) => s.sensorReadings)

  const [phase, setPhase] = useState('thinking')
  const [currentQuestion, setCurrentQuestion] = useState(null)
  const [questionCount, setQuestionCount] = useState(0)
  const [selectedSensorsLocal, setSelectedSensorsLocal] = useState([])
  const [sensorMessage, setSensorMessage] = useState('')
  const [history, setHistory] = useState([])
  const [collectedReadings, setCollectedReadings] = useState({})

  useEffect(() => {
    if (!symptomsText) {
      navigate('/special')
      return
    }
    startConversation()
  }, [])

  // When we return from sensor screens, readings will be in store
  // Merge them into collectedReadings and continue conversation
  useEffect(() => {
    if (phase === 'waiting_for_sensors' && sensorReadings && Object.keys(sensorReadings).length > 0) {
      const merged = { ...collectedReadings, ...sensorReadings }
      setCollectedReadings(merged)
      setPhase('thinking')
      continueAfterSensors(merged)
    }
  }, [phase, sensorReadings])

  async function callAI(lastAnswer = null, readings = collectedReadings) {
    const conversation = []
    for (const h of history) {
      conversation.push({ role: 'assistant', content: h.q })
      conversation.push({ role: 'user', content: h.a })
    }
    if (lastAnswer !== null && currentQuestion) {
      conversation.push({ role: 'assistant', content: currentQuestion.question })
      conversation.push({ role: 'user', content: lastAnswer })
    }

    try {
      const res = await fetch(`${config.API_BASE}/api/diagnosis/special-chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient,
          symptoms: symptomsText,
          conversation,
          question_count: currentCount,
          sensor_readings: readings,
          session_id: sessionId,
        }),
      })
      if (!res.ok) throw new Error('API failed')
      return await res.json()
    } catch (err) {
      console.error('AI call failed:', err)
      return null
    }
  }

  async function startConversation() {
    setPhase('thinking')
    const response = await callAI()
    if (!response) {
      setCurrentQuestion({
        question: 'आपको यह तकलीफ कितने दिनों से है?',
        options: ['1-2 दिन से', '1 हफ्ते से', '1 महीने से', '1 महीने से ज्यादा']
      })
      setQuestionCount(1)
      setPhase('question')
      return
    }
    handleAIResponse(response)
  }

  async function continueAfterSensors(readings) {
    const response = await callAI(null, readings)
    if (!response) {
      setPhase('question')
      return
    }
    handleAIResponse(response)
  }

  function handleAIResponse(response) {
    const action = response.action

    if (action === 'ask_question') {
      setCurrentQuestion(response)
      setQuestionCount((c) => c + 1)
      setPhase('question')
    } else if (action === 'select_sensors') {
      const sensors = response.sensors || []
      setSelectedSensorsLocal(sensors)
      setSelectedSensors(sensors)
      setSensorMessage(response.message || 'अब मैं आपकी जांच करूंगा।')
      setPhase('sensors_decided')
    } else if (action === 'final_diagnosis') {
      setDiagnosisResult(response.diagnosis)
      navigate('/results')
    }
  }

  async function handleAnswer(answer) {
    // Capture current question BEFORE any state changes
    const capturedQuestion = currentQuestion
    const capturedHistory = [...history, { q: capturedQuestion.question, a: answer }]
    setHistory(capturedHistory)
    setPhase('thinking')
    // Pass full updated history directly to avoid stale state
    const response = await callAIWithHistory(answer, capturedQuestion, capturedHistory, collectedReadings, capturedHistory.length)
    if (!response) {
      setPhase('question')
      return
    }
    handleAIResponse(response)
  }

  async function callAIWithHistory(lastAnswer, capturedQuestion, capturedHistory, readings = collectedReadings, currentCount = questionCount) {
    const conversation = []
    for (const h of capturedHistory.slice(0, -1)) {
      conversation.push({ role: 'assistant', content: h.q })
      conversation.push({ role: 'user', content: h.a })
    }
    if (lastAnswer !== null && capturedQuestion) {
      conversation.push({ role: 'assistant', content: capturedQuestion.question })
      conversation.push({ role: 'user', content: lastAnswer })
    }
    try {
      const res = await fetch(`${config.API_BASE}/api/diagnosis/special-chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient,
          symptoms: symptomsText,
          conversation,
          question_count: currentCount,
          sensor_readings: readings,
          session_id: sessionId,
        }),
      })
      if (!res.ok) throw new Error('API failed')
      return await res.json()
    } catch (err) {
      console.error('AI call failed:', err)
      return null
    }
  }

  function handleStartSensors() {
    setPhase('waiting_for_sensors')
    navigate('/sensors')
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center px-8"
      style={{ backgroundColor: '#0A0F1E' }}>

      <AnimatePresence mode="wait">

        {phase === 'thinking' && (
          <motion.div key="thinking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-8">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
              className="w-20 h-20 rounded-full border-4 border-t-blue-400 border-blue-900"
            />
            <p className="text-white text-2xl font-bold">सोच रहा हूं...</p>
            <p className="text-gray-500 text-sm text-center">"{symptomsText}"</p>
            {Object.keys(collectedReadings).length > 0 && (
              <p className="text-green-400 text-sm">✓ जांच के नतीजे मिल गए</p>
            )}
          </motion.div>
        )}

        {phase === 'waiting_for_sensors' && (
          <motion.div key="waiting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-8">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
              className="w-20 h-20 rounded-full border-4 border-t-green-400 border-green-900"
            />
            <p className="text-white text-2xl font-bold">जांच चल रही है...</p>
            <p className="text-gray-400 text-center">जांच पूरी होने पर वापस आएंगे</p>
          </motion.div>
        )}

        {phase === 'question' && currentQuestion && (
          <motion.div
            key={`q-${questionCount}`}
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="w-full max-w-xl flex flex-col gap-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                style={{ backgroundColor: '#1d4ed8' }}>
                {questionCount}
              </div>
              <p className="text-blue-400 text-sm">GramAI Doctor का सवाल</p>
            </div>

            <div className="px-4 py-2 rounded-xl text-sm text-gray-400"
              style={{ backgroundColor: '#111827' }}>
              "{symptomsText}"
            </div>

            {Object.keys(collectedReadings).length > 0 && (
              <div className="px-4 py-2 rounded-xl text-xs text-green-400"
                style={{ backgroundColor: '#0a1a0a', border: '1px solid #166534' }}>
                ✓ जांच हो चुकी है — {Object.keys(collectedReadings).length} readings
              </div>
            )}

            <p className="text-white text-2xl font-bold leading-relaxed">
              {currentQuestion.question}
            </p>

            <div className="flex flex-col gap-3 mt-2">
              {(currentQuestion.options || []).map((opt, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleAnswer(opt)}
                  className="w-full py-4 px-6 rounded-2xl text-left text-white text-lg font-medium cursor-pointer"
                  style={{ backgroundColor: '#111827', border: '1px solid #374151' }}
                >
                  {opt}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {phase === 'sensors_decided' && (
          <motion.div key="sensors" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-xl flex flex-col gap-6 items-center">
            <div className="text-5xl">🩺</div>
            <p className="text-white text-2xl font-bold text-center">जांच तैयार है</p>
            <p className="text-gray-400 text-center text-lg leading-relaxed">{sensorMessage}</p>

            <div className="w-full rounded-2xl p-5 flex flex-col gap-3"
              style={{ backgroundColor: '#111827', border: '1px solid #1d4ed8' }}>
              <p className="text-blue-400 font-bold text-sm mb-1">इन जांचों की जरूरत है:</p>
              {selectedSensorsLocal.map((s) => (
                <div key={s} className="flex items-center gap-3 py-2 px-3 rounded-xl"
                  style={{ backgroundColor: '#1e3a8a20' }}>
                  <span className="text-xl">{SENSOR_LABELS[s]?.split(' ')[0]}</span>
                  <span className="text-white font-medium">
                    {SENSOR_LABELS[s]?.split(' ').slice(1).join(' ') || s}
                  </span>
                </div>
              ))}
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleStartSensors}
              className="w-full py-5 rounded-2xl font-bold text-white text-xl cursor-pointer"
              style={{ backgroundColor: '#16a34a' }}
            >
              जांच शुरू करें →
            </motion.button>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  )
}

export default SpecialChatScreen
