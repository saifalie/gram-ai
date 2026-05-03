import { useState } from 'react'
import { motion } from 'framer-motion'
import useStore from '../../store'
import { tAuto } from '../../i18n'

function WeightScreen({ onNext }) {
  function getBMICategory(bmi) {
    if (bmi < 18.5) return { label: tAuto('bmi_underweight'), color: '#60a5fa' }
    if (bmi < 25) return { label: tAuto('bmi_normal'), color: '#22c55e' }
    if (bmi < 30) return { label: tAuto('bmi_overweight'), color: '#f59e0b' }
    return { label: tAuto('bmi_obese'), color: '#ef4444' }
  }
  const setReading = useStore((s) => s.setReading)
  const readings = useStore((s) => s.readings)
  const [weight, setWeight] = useState('')

  const height = readings.height_cm || 165
  const bmi = weight ? (parseFloat(weight) / Math.pow(height / 100, 2)).toFixed(1) : null
  const bmiCat = bmi ? getBMICategory(parseFloat(bmi)) : null
  const isValid = weight && parseFloat(weight) >= 20 && parseFloat(weight) <= 200

  function handleKey(key) {
    if (key === 'DEL') {
      setWeight((w) => w.slice(0, -1))
    } else if (key === '.' && weight.includes('.')) {
      return
    } else if (weight.length < 5) {
      setWeight((w) => w + key)
    }
  }

  function handleSubmit() {
    if (!isValid) return
    setReading('weight_kg', parseFloat(weight))
    setReading('bmi', parseFloat(bmi))
    onNext()
  }

  const keys = ['1','2','3','4','5','6','7','8','9','.','0','DEL']

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-6">
      <p className="text-2xl font-bold text-white">{tAuto('weight_instruction')}</p>
      <div className="text-6xl font-bold text-white font-mono min-h-16">
        {weight || '0'} <span className="text-2xl text-gray-500">kg</span>
      </div>
      {bmi && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-1">
          <span className="text-3xl font-bold" style={{ color: bmiCat.color }}>BMI: {bmi}</span>
          <span className="text-lg" style={{ color: bmiCat.color }}>{bmiCat.label}</span>
        </motion.div>
      )}
      <div className="grid grid-cols-3 gap-3 w-64">
        {keys.map((key, i) => (
          <motion.button
            key={i}
            whileTap={{ scale: 0.92 }}
            onClick={() => key && handleKey(key)}
            className="py-4 rounded-xl text-xl font-bold cursor-pointer"
            style={{
              backgroundColor: key === 'DEL' ? '#374151' : key === '' ? 'transparent' : '#1f2937',
              color: key === 'DEL' ? '#f87171' : '#ffffff',
            }}
          >
            {key === 'DEL' ? '⌫' : key}
          </motion.button>
        ))}
      </div>
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={handleSubmit}
        disabled={!isValid}
        className="px-12 py-4 rounded-xl text-lg font-bold cursor-pointer"
        style={{ backgroundColor: isValid ? '#166534' : '#1f2937', color: isValid ? '#86efac' : '#4b5563' }}
      >
        {tAuto('next_btn')}
      </motion.button>
    </div>
  )
}

export default WeightScreen
