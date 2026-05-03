import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import useStore from '../store'

const QUESTIONS = [
  {
    key: 'sleep',
    hi: 'आप रात में कितने घंटे सोते हैं?',
    en: 'How many hours do you sleep at night?',
    options: [
      { label_hi: '8 घंटे या अधिक', label_en: '8 hours or more', value: 'good' },
      { label_hi: '6–7 घंटे', label_en: '6–7 hours', value: 'okay' },
      { label_hi: '5 घंटे से कम', label_en: 'Less than 5 hours', value: 'poor' },
    ],
  },
  {
    key: 'diet',
    hi: 'आप आमतौर पर क्या खाते हैं?',
    en: 'What do you usually eat?',
    options: [
      { label_hi: 'घर का खाना, सब्जियाँ', label_en: 'Home food, vegetables', value: 'good' },
      { label_hi: 'मिला-जुला खाना', label_en: 'Mixed diet', value: 'okay' },
      { label_hi: 'तला-भुना, बाहर का खाना', label_en: 'Fried or outside food', value: 'poor' },
    ],
  },
  {
    key: 'exercise',
    hi: 'आप कितना शारीरिक काम या व्यायाम करते हैं?',
    en: 'How much physical work or exercise do you do?',
    options: [
      { label_hi: 'रोज़ाना काफी काम', label_en: 'Daily physical work', value: 'good' },
      { label_hi: 'कभी-कभी', label_en: 'Sometimes', value: 'okay' },
      { label_hi: 'बहुत कम', label_en: 'Very little', value: 'poor' },
    ],
  },
  {
    key: 'stress',
    hi: 'पिछले हफ्ते आप कितने तनाव में थे?',
    en: 'How stressed were you in the past week?',
    options: [
      { label_hi: 'बिल्कुल नहीं', label_en: 'Not at all', value: 'good' },
      { label_hi: 'थोड़ा तनाव था', label_en: 'A little stressed', value: 'okay' },
      { label_hi: 'बहुत तनाव था', label_en: 'Very stressed', value: 'poor' },
    ],
  },
  {
    key: 'smoking',
    hi: 'क्या आप धूम्रपान या तंबाकू का सेवन करते हैं?',
    en: 'Do you smoke or use tobacco?',
    options: [
      { label_hi: 'नहीं', label_en: 'No', value: 'good' },
      { label_hi: 'कभी-कभी', label_en: 'Sometimes', value: 'okay' },
      { label_hi: 'हाँ, रोज़', label_en: 'Yes, daily', value: 'poor' },
    ],
  },
]

function LifestyleScreen() {
  const navigate = useNavigate()
  const language = useStore((s) => s.language)
  const setReading = useStore((s) => s.setReading)
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState({})

  const q = QUESTIONS[current]
  const isHindi = language === 'hi'

  function handleAnswer(value) {
    const newAnswers = { ...answers, [q.key]: value }
    setAnswers(newAnswers)

    if (current < QUESTIONS.length - 1) {
      setCurrent(current + 1)
    } else {
      // All answered — save to store and proceed to analysis
      setReading('lifestyle', newAnswers)
      navigate('/analysis')
    }
  }

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center px-8 gap-8"
      style={{ backgroundColor: '#0A0F1E' }}
    >
      {/* Progress */}
      <div className="flex gap-2">
        {QUESTIONS.map((_, i) => (
          <div
            key={i}
            className="w-3 h-3 rounded-full transition-all"
            style={{
              backgroundColor: i < current ? '#22c55e' : i === current ? '#4ade80' : '#1f2937',
              transform: i === current ? 'scale(1.3)' : 'scale(1)',
            }}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-lg flex flex-col gap-6"
        >
          {/* Question number */}
          <p className="text-green-400 text-sm text-center">
            {isHindi ? `प्रश्न ${current + 1} / ${QUESTIONS.length}` : `Question ${current + 1} / ${QUESTIONS.length}`}
          </p>

          {/* Question text */}
          <p className="text-white text-2xl font-bold text-center leading-relaxed">
            {isHindi ? q.hi : q.en}
          </p>

          {/* Options */}
          <div className="flex flex-col gap-3">
            {q.options.map((opt, i) => (
              <motion.button
                key={i}
                whileTap={{ scale: 0.97 }}
                onClick={() => handleAnswer(opt.value)}
                className="w-full py-4 px-6 rounded-2xl text-lg text-left border border-gray-700 cursor-pointer"
                style={{ backgroundColor: '#111827', color: '#e5e7eb' }}
              >
                {isHindi ? opt.label_hi : opt.label_en}
              </motion.button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export default LifestyleScreen
