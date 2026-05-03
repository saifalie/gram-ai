export const DATASETS = {
  green: {
    temperature: 36.8,
    hr: 72,
    spo2: 98,
    ecg_normal: true,
    bp_systolic: 118,
    bp_diastolic: 76,
    height_cm: 168,
    weight_kg: 65,
    bmi: 23.0,
    eye_result: 'सामान्य',
    eye_result_en: 'Normal',
    eye_confidence: 94,
    phq9_score: 3,
    phq9_severity: 'Minimal',
    risk_level: 'GREEN',
    summary_hindi: 'आपका स्वास्थ्य बिल्कुल सामान्य है। सभी जांच परिणाम सामान्य सीमा में हैं। आप स्वस्थ हैं।',
    summary_english: 'Your health is completely normal. All readings are within normal range. You are healthy.',
    what_to_do_hindi: 'नियमित व्यायाम करें। पौष्टिक आहार लें। 30 दिन बाद दोबारा जांच कराएं।',
    what_to_do_english: 'Exercise regularly. Eat nutritious food. Get a checkup again in 30 days.',
    doctor_type: null,
    return_in_days: 30,
  },
  red: {
    temperature: 38.9,
    hr: 108,
    spo2: 91,
    ecg_normal: false,
    bp_systolic: 182,
    bp_diastolic: 112,
    height_cm: 170,
    weight_kg: 82,
    bmi: 28.4,
    eye_result: 'नेत्रश्लेष्मलाशोथ',
    eye_result_en: 'Conjunctivitis',
    eye_confidence: 87,
    phq9_score: 16,
    phq9_severity: 'Moderately Severe',
    risk_level: 'RED',
    summary_hindi: 'आपका रक्तचाप और हृदय गति बहुत अधिक है। ऑक्सीजन का स्तर कम है। तुरंत डॉक्टर से मिलें।',
    summary_english: 'Your blood pressure and heart rate are very high. Oxygen level is low. See a doctor immediately.',
    what_to_do_hindi: 'आज ही नजदीकी जिला अस्पताल जाएं। देर न करें। किसी को साथ ले जाएं।',
    what_to_do_english: 'Go to the nearest district hospital today. Do not delay. Take someone with you.',
    doctor_type: 'Cardiologist',
    return_in_days: 1,
  }
}

export const AI_QUESTIONS = {
  green: [
    {
      question: 'क्या आपको हाल ही में थकान या कमज़ोरी महसूस हुई है?',
      options: ['नहीं, बिल्कुल ठीक हूं', 'थोड़ी थकान है', 'हां, काफी थकान है', 'बहुत ज़्यादा कमज़ोरी है'],
      answer_index: 0,
    },
    {
      question: 'क्या आपको नींद ठीक से आ रही है?',
      options: ['हां, बहुत अच्छी नींद आती है', 'ठीक-ठाक है', 'कभी-कभी नहीं आती', 'बिल्कुल नहीं आती'],
      answer_index: 0,
    },
    {
      question: 'क्या आप नियमित रूप से व्यायाम करते हैं?',
      options: ['हां, रोज़ करता/करती हूं', 'हफ्ते में 2-3 बार', 'कभी-कभी', 'नहीं करता/करती'],
      answer_index: 1,
    },
  ],
  red: [
    {
      question: 'क्या आपको सीने में दर्द या भारीपन महसूस हो रहा है?',
      options: ['नहीं', 'हल्का दर्द है', 'तेज़ दर्द है', 'बहुत तेज़ दर्द और घबराहट है'],
      answer_index: 3,
    },
    {
      question: 'क्या आपको सांस लेने में तकलीफ हो रही है?',
      options: ['नहीं', 'थोड़ी तकलीफ है', 'काफी तकलीफ है', 'बहुत ज़्यादा तकलीफ है'],
      answer_index: 2,
    },
    {
      question: 'क्या आपके परिवार में हृदय रोग का इतिहास है?',
      options: ['नहीं', 'मुझे नहीं पता', 'हां, माता-पिता को था', 'हां, कई लोगों को है'],
      answer_index: 2,
    },
  ]
}

export const PHQ9_QUESTIONS = [
  'काम में रुचि या आनंद न आना',
  'उदास, निराश या हताश महसूस करना',
  'सोने में परेशानी या बहुत ज़्यादा सोना',
  'थकान या ऊर्जा की कमी',
  'कम या ज़्यादा खाना',
  'खुद को बुरा महसूस करना',
  'ध्यान केंद्रित करने में परेशानी',
  'बहुत धीरे या बहुत तेज़ बोलना/चलना',
  'खुद को नुकसान पहुंचाने के विचार',
]

export const PHQ9_OPTIONS = [
  'बिल्कुल नहीं',
  'कुछ दिन',
  'आधे से ज़्यादा दिन',
  'लगभग हर दिन',
]
