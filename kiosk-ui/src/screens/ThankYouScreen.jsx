import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import useStore from '../store'
import { tAuto } from '../i18n'

function ThankYouScreen() {
  const navigate = useNavigate()
  const patient = useStore((s) => s.patient)
  const resetSession = useStore((s) => s.resetSession)
  const [countdown, setCountdown] = useState(30)

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timer)
          resetSession()
          navigate('/')
          return 0
        }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-8"
      style={{ backgroundColor: '#0A0F1E' }}>

      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="text-8xl"
      >
        ✅
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex flex-col items-center gap-3"
      >
        <p className="text-4xl font-bold text-white">
          {tAuto('thankyou')}{patient?.name ? `, ${patient.name}` : ''}!
        </p>
        <p className="text-gray-400 text-xl">{tAuto('checkup_complete')}</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="flex flex-col items-center gap-2 p-6 rounded-2xl border border-gray-700"
        style={{ backgroundColor: '#111827' }}
      >
        <span className="text-4xl">🖨️</span>
        <p className="text-xl font-bold text-green-400">{tAuto('take_receipt')}</p>
        <p className="text-gray-400 text-sm">{tAuto('collect_receipt')}</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="flex flex-col items-center gap-2"
      >
        <p className="text-gray-600 text-sm">{tAuto('returning_in')} {countdown}s...</p>
        <div className="w-48 h-1 bg-gray-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-green-600 rounded-full"
            initial={{ width: '100%' }}
            animate={{ width: '0%' }}
            transition={{ duration: 30, ease: 'linear' }}
          />
        </div>
      </motion.div>

      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => { resetSession(); navigate('/') }}
        className="px-8 py-3 rounded-xl text-gray-400 border border-gray-700 cursor-pointer text-sm"
      >
        {tAuto('go_back_now')}
      </motion.button>
    </div>
  )
}

export default ThankYouScreen
