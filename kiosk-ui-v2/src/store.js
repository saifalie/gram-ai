import { create } from 'zustand'

const useStore = create((set) => ({
  // Demo dataset: 'green' or 'red'
  dataset: 'green',
  setDataset: (dataset) => set({ dataset }),

  // Language: 'hi' or 'en'
  language: 'hi',
  setLanguage: (language) => set({ language }),

  // Mode: 'daily' or 'special'
  mode: null,
  setMode: (mode) => set({ mode }),

  // Patient info
  patient: null,
  setPatient: (patient) => set({ patient }),

  // Current sensor step (0-7)
  step: 0,
  setStep: (step) => set({ step }),

  // All collected readings
  readings: {},
  setReading: (key, value) => set((s) => ({ readings: { ...s.readings, [key]: value } })),

  // Final result
  result: null,
  setResult: (result) => set({ result }),

  // Reset for next patient
  reset: () => set({
    mode: null,
    patient: null,
    step: 0,
    readings: {},
    result: null,
  }),
}))

export default useStore
