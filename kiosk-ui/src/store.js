import { create } from 'zustand'
const useStore = create((set) => ({
  // Patient
  patient: null,
  setPatient: (patient) => set({ patient }),
  // Session
  sessionId: null,
  setSessionId: (sessionId) => set({ sessionId }),
  // Mode: 'daily' or 'special'
  mode: null,
  setMode: (mode) => set({ mode }),
  // Current step (0-7 for 8 steps)
  currentStep: 0,
  setCurrentStep: (currentStep) => set({ currentStep }),
  // For special diagnosis: which sensors AI selected (array of sensor keys)
  // e.g. ['temperature', 'heartrate', 'bp']
  selectedSensors: [],
  setSelectedSensors: (selectedSensors) => set({ selectedSensors }),
  // Patient's spoken symptoms text
  symptomsText: '',
  setSymptomsText: (symptomsText) => set({ symptomsText }),
  // All sensor readings collected so far
  readings: {},
  setReading: (key, value) => set((state) => ({
    readings: { ...state.readings, [key]: value }
  })),
  // Connectivity: 'groq' or 'ollama'
  connectivity: 'groq',
  setConnectivity: (connectivity) => set({ connectivity }),
  // Connectivity banner visibility
  showConnectivityBanner: false,
  setShowConnectivityBanner: (showConnectivityBanner) => set({ showConnectivityBanner }),
  // Language
  language: localStorage.getItem('gramai_language') || 'en',
  setLanguage: (language) => { localStorage.setItem('gramai_language', language); set({ language }); },
  // Watchdog alerts for returning patients
  watchdogAlerts: [],
  setWatchdogAlerts: (watchdogAlerts) => set({ watchdogAlerts }),
  // Global WebSocket instance (set by KioskLayout)
  ws: null,
  setWs: (ws) => set({ ws }),
  // Final diagnosis result
  diagnosisResult: null,
  setDiagnosisResult: (diagnosisResult) => set({ diagnosisResult }),
  // Reset everything for next patient
  resetSession: () => set({
    patient: null,
    sessionId: null,
    mode: null,
    currentStep: 0,
    readings: {},
    watchdogAlerts: [],
    diagnosisResult: null,
    selectedSensors: [],
    symptomsText: '',
  }),
}))
export default useStore
