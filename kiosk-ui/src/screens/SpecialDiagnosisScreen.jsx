import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import useStore from '../store'

function SpecialDiagnosisScreen() {
  const navigate = useNavigate()
  const setSymptomsText = useStore((s) => s.setSymptomsText)
  const setMode = useStore((s) => s.setMode)

  const [phase, setPhase] = useState('idle') // idle | listening | done | error
  const [transcript, setTranscript] = useState('')
  const [interimText, setInterimText] = useState('')
  const recognitionRef = useRef(null)
  const transcriptRef = useRef('')

  useEffect(() => {
    setMode('special')
  }, [])

  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setPhase('error')
      return
    }

    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition
    recognition.lang = 'hi-IN'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      setPhase('listening')
      setTranscript('')
      setInterimText('')
    }

    recognition.onresult = (event) => {
      let finalText = ''
      let interim = ''
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript + ' '
        } else {
          interim += event.results[i][0].transcript
        }
      }
      setTranscript(finalText)
        transcriptRef.current = finalText
      setInterimText(interim)
    }

    recognition.onerror = (event) => {
      console.error('Speech error:', event.error)
      if (event.error === 'no-speech' || event.error === 'audio-capture') {
        setPhase('error')
      }
    }

    recognition.onend = () => {
      setInterimText('')
      if (transcriptRef.current.trim().length > 0) {
        setPhase('done')
      } else {
        setPhase('idle')
      }
    }

    recognition.start()
  }

  function stopListening() {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
  }

  function handleConfirm() {
    const full = (transcript + ' ' + interimText).trim()
    if (!full) return
    setSymptomsText(full)
    navigate('/special-chat')
  }

  function handleRetry() {
    setTranscript('')
    setInterimText('')
    setPhase('idle')
  }

  const fullText = transcript + interimText

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-8 px-8"
      style={{ backgroundColor: '#0A0F1E' }}
    >
      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <p className="text-4xl font-bold text-white mb-2">बोलिए</p>
        <p className="text-gray-400 text-lg">आपको क्या तकलीफ है?</p>
      </motion.div>

      {/* Mic Button */}
      <AnimatePresence mode="wait">
        {phase === 'idle' && (
          <motion.button
            key="idle-mic"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            whileTap={{ scale: 0.93 }}
            onClick={startListening}
            className="w-40 h-40 rounded-full flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: '#1a2744', border: '3px solid #3b82f6' }}
          >
            <span style={{ fontSize: 64 }}>🎤</span>
          </motion.button>
        )}

        {phase === 'listening' && (
          <motion.button
            key="listening-mic"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            whileTap={{ scale: 0.93 }}
            onClick={stopListening}
            className="w-40 h-40 rounded-full flex items-center justify-center cursor-pointer relative"
            style={{ backgroundColor: '#1a0a0a', border: '3px solid #ef4444' }}
          >
            {/* Pulsing rings */}
            <motion.div
              animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="absolute w-40 h-40 rounded-full"
              style={{ border: '2px solid #ef4444' }}
            />
            <motion.div
              animate={{ scale: [1, 1.7, 1], opacity: [0.4, 0, 0.4] }}
              transition={{ repeat: Infinity, duration: 1.5, delay: 0.3 }}
              className="absolute w-40 h-40 rounded-full"
              style={{ border: '2px solid #ef4444' }}
            />
            <span style={{ fontSize: 64 }}>🔴</span>
          </motion.button>
        )}

        {phase === 'done' && (
          <motion.div
            key="done-mic"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-40 h-40 rounded-full flex items-center justify-center"
            style={{ backgroundColor: '#0a1a0a', border: '3px solid #22c55e' }}
          >
            <span style={{ fontSize: 64 }}>✅</span>
          </motion.div>
        )}

        {phase === 'error' && (
          <motion.div
            key="error-mic"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-40 h-40 rounded-full flex items-center justify-center"
            style={{ backgroundColor: '#1a1000', border: '3px solid #f59e0b' }}
          >
            <span style={{ fontSize: 64 }}>⚠️</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Status text */}
      <AnimatePresence mode="wait">
        {phase === 'idle' && (
          <motion.p key="s-idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="text-blue-400 text-xl font-medium">
            माइक पर टैप करें और बोलें
          </motion.p>
        )}
        {phase === 'listening' && (
          <motion.p key="s-listen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="text-red-400 text-xl font-medium">
            सुन रहा हूं... बोलते रहें। रोकने के लिए टैप करें।
          </motion.p>
        )}
        {phase === 'done' && (
          <motion.p key="s-done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="text-green-400 text-xl font-medium">
            सुन लिया ✓
          </motion.p>
        )}
        {phase === 'error' && (
          <motion.p key="s-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="text-amber-400 text-xl font-medium text-center">
            माइक नहीं मिला। कृपया Safari में माइक की अनुमति दें।
          </motion.p>
        )}
      </AnimatePresence>

      {/* Live caption box */}
      <AnimatePresence>
        {(phase === 'listening' || phase === 'done') && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-xl rounded-2xl p-6 min-h-24"
            style={{ backgroundColor: '#111827', border: '1px solid #374151' }}
          >
            {fullText ? (
              <p className="text-white text-xl leading-relaxed">
                {transcript}
                {interimText && (
                  <span style={{ color: '#9ca3af' }}>{interimText}</span>
                )}
              </p>
            ) : (
              <p className="text-gray-600 text-lg">आपकी आवाज़ यहाँ दिखेगी...</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action buttons */}
      <div className="flex gap-4">
        {phase === 'done' && (
          <>
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleRetry}
              className="px-6 py-3 rounded-xl text-gray-300 font-medium cursor-pointer"
              style={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
            >
              फिर से बोलें
            </motion.button>
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleConfirm}
              className="px-8 py-3 rounded-xl font-bold text-white cursor-pointer"
              style={{ backgroundColor: '#16a34a' }}
            >
              आगे बढ़ें →
            </motion.button>
          </>
        )}
        {phase === 'error' && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleRetry}
            className="px-8 py-3 rounded-xl font-bold text-white cursor-pointer"
            style={{ backgroundColor: '#d97706' }}
          >
            फिर कोशिश करें
          </motion.button>
        )}
      </div>
    </div>
  )
}

export default SpecialDiagnosisScreen
