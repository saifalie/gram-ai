import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import KioskLayout from './components/KioskLayout'
import WelcomeScreen from './screens/WelcomeScreen'
import LanguageScreen from './screens/LanguageScreen'
import RegisterScreen from './screens/RegisterScreen'
import LoginScreen from './screens/LoginScreen'
import SensorFlow from './screens/SensorFlow'
import LifestyleScreen from './screens/LifestyleScreen'
import AIAnalysisScreen from './screens/AIAnalysisScreen'
import ResultsScreen from './screens/ResultsScreen'
import ThankYouScreen from './screens/ThankYouScreen'
import SpecialDiagnosisScreen from './screens/SpecialDiagnosisScreen'
import SpecialChatScreen from './screens/SpecialChatScreen'

function App() {
  return (
    <BrowserRouter>
      <KioskLayout>
        <Routes>
          <Route path="/" element={<WelcomeScreen />} />
          <Route path="/language" element={<LanguageScreen />} />
          <Route path="/register" element={<RegisterScreen />} />
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/sensors" element={<SensorFlow />} />
          <Route path="/lifestyle" element={<LifestyleScreen />} />
          <Route path="/analysis" element={<AIAnalysisScreen />} />
          <Route path="/results" element={<ResultsScreen />} />
          <Route path="/thankyou" element={<ThankYouScreen />} />
          <Route path="/special" element={<SpecialDiagnosisScreen />} />
          <Route path="/special-chat" element={<SpecialChatScreen />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </KioskLayout>
    </BrowserRouter>
  )
}

export default App
