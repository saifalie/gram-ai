import { useNavigate } from 'react-router-dom'
import useStore from '../store'
import StepIndicator from '../components/StepIndicator'
import TemperatureScreen from './sensors/TemperatureScreen'
import HeartRateScreen from './sensors/HeartRateScreen'
import ECGScreen from './sensors/ECGScreen'
import EyeScreen from './sensors/EyeScreen'
import BPScreen from './sensors/BPScreen'
import HeightScreen from './sensors/HeightScreen'
import WeightScreen from './sensors/WeightScreen'
import PHQ9Screen from './sensors/PHQ9Screen'

const ALL_SENSORS = [
  { key: 'temperature', component: TemperatureScreen },
  { key: 'heartrate',   component: HeartRateScreen },
  { key: 'ecg',         component: ECGScreen },
  { key: 'eye',         component: EyeScreen },
  { key: 'bp',          component: BPScreen },
  { key: 'height',      component: HeightScreen },
  { key: 'weight',      component: WeightScreen },
  { key: 'phq9',        component: PHQ9Screen },
]

function SensorFlow() {
  const navigate = useNavigate()
  const mode = useStore((s) => s.mode)
  const selectedSensors = useStore((s) => s.selectedSensors)
  const currentStep = useStore((s) => s.currentStep)
  const setCurrentStep = useStore((s) => s.setCurrentStep)

  // Special mode: only AI-selected sensors
  // Daily mode: all 8 sensors
  const activeSensors = (mode === 'special' && selectedSensors.length > 0)
    ? ALL_SENSORS.filter((s) => selectedSensors.includes(s.key))
    : ALL_SENSORS

  function handleNext() {
    if (currentStep < activeSensors.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      // Daily: go to lifestyle questions first
      // Special: go straight to analysis
      if (mode === 'daily') {
        navigate('/lifestyle')
      } else {
        navigate('/analysis')
      }
    }
  }

  const current = activeSensors[currentStep]
  if (!current) {
    navigate(mode === 'daily' ? '/lifestyle' : '/analysis')
    return null
  }

  const CurrentScreen = current.component

  return (
    <div className="w-full h-full flex flex-col" style={{ backgroundColor: '#0A0F1E' }}>
      <StepIndicator total={activeSensors.length} />
      <div className="flex-1 overflow-hidden">
        <CurrentScreen onNext={handleNext} />
      </div>
    </div>
  )
}

export default SensorFlow
