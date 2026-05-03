import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import useStore from '../../store'
import { tAuto } from '../../i18n'

const QUESTIONS = {
  hi: [
    'काम करने में मन नहीं लगता या आनंद नहीं आता?',
    'उदास, निराश या बेहोपी महसूस होती है?',
    'सोने में परेशानी या बहुत ज़्यादा नींद आती है?',
    'थकान या ऊर्जा की कमी महसूस होती है?',
    'भूख कम लगती है या बहुत ज़्यादा खाते हैं?',
    'खुद को बुरा इंसान महसूस करते हैं?',
    'ध्यान लगाने में परेशानी होती है?',
    'बहुत धीरे बोलते/चलते हैं या बेचैन रहते हैं?',
    'खुद को नुकसान पहुँचाने के विचार आते हैं?',
  ],
  en: [
    'Little interest or pleasure in doing things?',
    'Feeling down, depressed, or hopeless?',
    'Trouble falling or staying asleep, or sleeping too much?',
    'Feeling tired or having little energy?',
    'Poor appetite or overeating?',
    'Feeling bad about yourself?',
    'Trouble concentrating on things?',
    'Moving or speaking slowly, or being restless?',
    'Thoughts of hurting yourself?',
  ]
}

const OPTIONS = {
  hi: [
    { label: 'बिल्कुल नहीं', score: 0 },
    { label: 'कुछ दिन', score: 1 },
    { label: 'आधे से ज़्यादा दिन', score: 2 },
    { label: 'लगभग हर दिन', score: 3 },
  ],
  en: [
    { label: 'Not at all', score: 0 },
    { label: 'Several days', score: 1 },
    { label: 'More than half the days', score: 2 },
    { label: 'Nearly every day', score: 3 },
  ]
}

function PHQ9Screen({ onNext }) {
  const setReading = useStore((s) => s.setReading)
  const language = useStore((s) => s.language)
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState([])

  const questions = QUESTIONS[language] || QUESTIONS.hi
  const options = OPTIONS[language] || OPTIONS.hi

  function handleAnswer(score) {
    const newAnswers = [...answers, score]
    if (current < questions.length - 1) {
      setAnswers(newAnswers)
      setCurrent(current + 1)
    } else {
      const total = newAnswers.reduce((a, b) => a + b, 0)
      setReading('phq9_score', total)
      setReading('phq9_answers', newAnswers)
      onNext()
    }
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center px-8"
      style={{ backgroundColor: '#0A0F1E' }}>
      <div className="text-center mb-6">
        <p className="text-gray-400 text-lg">{tAuto('phq9_title')}</p>
        <p className="text-gray-500 text-sm mt-1">{tAuto('phq9_subtitle')}</p>
        <p className="text-gray-500 text-sm mt-1">
          {language === 'en' ? `Question ${current + 1}/9` : `प्रश्न ${current + 1}/9`}
        </p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={current} initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}
          transition={{ duration: 0.3 }} className="w-full max-w-2xl">
          <h2 className="text-white text-2xl font-bold text-center mb-8 leading-relaxed">
            {questions[current]}
          </h2>
          <div className="space-y-3">
            {options.map((opt) => (
              <motion.button key={opt.score} whileTap={{ scale: 0.97 }}
                onClick={() => handleAnswer(opt.score)}
                className="w-full py-4 px-6 rounded-xl text-white text-lg text-left"
                style={{ backgroundColor: '#1a2035', border: '1px solid #2a3045' }}>
                {opt.label}
              </motion.button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="flex gap-2 mt-8">
        {questions.map((_, i) => (
          <div key={i} className="w-2 h-2 rounded-full"
            style={{ backgroundColor: i <= current ? '#00ff88' : '#2a3045' }} />
        ))}
      </div>
    </div>
  )
}

export default PHQ9Screen
