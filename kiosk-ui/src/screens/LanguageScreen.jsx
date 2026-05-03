import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import useStore from '../store'

const LANGUAGES = [
  { code: 'hi', label: 'हिंदी', sub: 'Hindi' },
  { code: 'en', label: 'English', sub: 'English' },
  { code: 'mr', label: 'मराठी', sub: 'Marathi' },
  { code: 'bn', label: 'বাংলা', sub: 'Bengali' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ', sub: 'Punjabi' },
  { code: 'ta', label: 'தமிழ்', sub: 'Tamil' },
  { code: 'te', label: 'తెలుగు', sub: 'Telugu' },
  { code: 'bho', label: 'भोजपुरी', sub: 'Bhojpuri' },
]

function LanguageScreen() {
  const navigate = useNavigate()
  const setLanguage = useStore((s) => s.setLanguage)

  function handleSelect(code) {
    setLanguage(code)
    navigate('/login')
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-8" style={{ backgroundColor: '#0A0F1E' }}>
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-3xl font-bold text-white"
      >
        अपनी भाषा चुनें / Select Language
      </motion.h1>
      <div className="grid grid-cols-4 gap-4">
        {LANGUAGES.map((lang, i) => (
          <motion.button
            key={lang.code}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleSelect(lang.code)}
            className="flex flex-col items-center gap-1 px-8 py-6 rounded-2xl border border-gray-700 cursor-pointer"
            style={{ backgroundColor: '#111827' }}
          >
            <span className="text-2xl font-bold text-white">{lang.label}</span>
            <span className="text-xs text-gray-500">{lang.sub}</span>
          </motion.button>
        ))}
      </div>
    </div>
  )
}

export default LanguageScreen
