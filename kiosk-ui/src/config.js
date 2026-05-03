const config = {
  API_BASE: '',
  WS_URL: `wss://${window.location.hostname}/ws`,
  SIMULATION_DATASETS: {
    GREEN: {
      hr: 72, spo2: 98, temperature: 36.8,
      bp_systolic: 118, bp_diastolic: 76,
      height_cm: 168, weight_kg: 65,
      eye_result: 'normal', eye_confidence: 94,
      phq9_score: 3
    },
    YELLOW: {
      hr: 88, spo2: 96, temperature: 37.1,
      bp_systolic: 148, bp_diastolic: 94,
      height_cm: 162, weight_kg: 78,
      eye_result: 'normal', eye_confidence: 91,
      phq9_score: 8
    },
    RED: {
      hr: 108, spo2: 91, temperature: 38.9,
      bp_systolic: 182, bp_diastolic: 112,
      height_cm: 170, weight_kg: 82,
      eye_result: 'glaucoma', eye_confidence: 87,
      phq9_score: 16
    }
  }
}
export default config
