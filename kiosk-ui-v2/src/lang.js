export const T = {
  // Welcome
  welcome_title: { hi: 'नमस्ते 🙏', en: 'Welcome 🙏' },
  welcome_subtitle: { hi: 'डॉक्टर बीमारी का इलाज करते हैं। हम उसे रोकते हैं।', en: 'Doctors treat illness. We prevent it.' },
  daily_checkup: { hi: 'दैनिक जांच', en: 'Daily Checkup' },
  daily_checkup_sub: { hi: '8 जांचें • 4 मिनट', en: '8 checks • 4 minutes' },
  special_diagnosis: { hi: 'विशेष निदान', en: 'Special Diagnosis' },
  special_diagnosis_sub: { hi: 'लक्षण बताएं • AI निदान', en: 'Describe symptoms • AI diagnosis' },

  // Language
  choose_language: { hi: 'अपनी भाषा चुनें', en: 'Choose your language' },

  // Register
  register_title: { hi: 'नई जांच शुरू करें', en: 'Start New Checkup' },
  name_label: { hi: 'पूरा नाम', en: 'Full Name' },
  age_label: { hi: 'आयु', en: 'Age' },
  gender_label: { hi: 'लिंग', en: 'Gender' },
  village_label: { hi: 'गांव / शहर', en: 'Village / City' },
  male: { hi: 'पुरुष', en: 'Male' },
  female: { hi: 'महिला', en: 'Female' },
  other: { hi: 'अन्य', en: 'Other' },
  start_btn: { hi: 'जांच शुरू करें →', en: 'Start Checkup →' },

  // Steps
  step_of: { hi: 'जांच', en: 'Check' },
  of: { hi: 'में से', en: 'of' },

  // Temperature
  temp_title: { hi: 'तापमान जांच', en: 'Temperature Check' },
  temp_instruction: { hi: 'अपनी कलाई सेंसर के पास लाएं', en: 'Bring your wrist near the sensor' },
  temp_reading: { hi: 'तापमान माप रहे हैं...', en: 'Reading temperature...' },
  temp_done: { hi: 'तापमान सामान्य है ✓', en: 'Temperature normal ✓' },

  // Heart Rate
  hr_title: { hi: 'हृदय गति जांच', en: 'Heart Rate Check' },
  hr_instruction: { hi: 'उंगली सेंसर में डालें', en: 'Insert finger into sensor' },
  hr_reading: { hi: 'हृदय गति माप रहे हैं...', en: 'Reading heart rate...' },

  // ECG
  ecg_title: { hi: 'ECG जांच', en: 'ECG Check' },
  ecg_instruction: { hi: 'दोनों हथेलियां इलेक्ट्रोड पर रखें', en: 'Place both palms on electrodes' },
  ecg_reading: { hi: 'हृदय की विद्युत गतिविधि रिकॉर्ड हो रही है...', en: 'Recording heart electrical activity...' },

  // Eye
  eye_title: { hi: 'आँख की जांच', en: 'Eye Screening' },
  eye_instruction: { hi: 'हुड के अंदर आँख रखें', en: 'Place eye inside the hood' },
  eye_reading: { hi: 'आँख स्कैन हो रही है...', en: 'Scanning eye...' },

  // BP
  bp_title: { hi: 'रक्तचाप जांच', en: 'Blood Pressure Check' },
  bp_instruction: { hi: 'बाजू पर कफ बांधें और स्थिर रहें', en: 'Wrap cuff on arm and stay still' },
  bp_reading: { hi: 'रक्तचाप माप रहे हैं...', en: 'Reading blood pressure...' },

  // Height
  height_title: { hi: 'ऊंचाई जांच', en: 'Height Check' },
  height_instruction: { hi: 'सीधे खड़े रहें', en: 'Stand straight' },
  height_reading: { hi: 'ऊंचाई माप रहे हैं...', en: 'Measuring height...' },

  // Weight
  weight_title: { hi: 'वजन जांच', en: 'Weight Check' },
  weight_instruction: { hi: 'वजन मशीन पर खड़े हों', en: 'Stand on the weight scale' },
  weight_reading: { hi: 'वजन माप रहे हैं...', en: 'Measuring weight...' },
  bmi_label: { hi: 'BMI', en: 'BMI' },
  bmi_normal: { hi: 'सामान्य', en: 'Normal' },
  bmi_overweight: { hi: 'अधिक वजन', en: 'Overweight' },

  // PHQ9
  phq9_title: { hi: 'मानसिक स्वास्थ्य जांच', en: 'Mental Health Check' },
  phq9_subtitle: { hi: 'पिछले 2 हफ्तों में कितनी बार?', en: 'How often in the last 2 weeks?' },

  // Analysis
  analysis_title: { hi: 'AI विश्लेषण हो रहा है...', en: 'AI is analyzing...' },
  analysis_sub: { hi: 'आपकी सभी जानकारी का विश्लेषण हो रहा है', en: 'Analyzing all your information' },
  ai_question_label: { hi: 'AI Doctor का सवाल', en: 'AI Doctor Question' },

  // Result
  result_green: { hi: 'स्वस्थ', en: 'Healthy' },
  result_yellow: { hi: 'सावधानी', en: 'Caution' },
  result_red: { hi: 'तुरंत ध्यान दें', en: 'Seek Immediate Care' },
  what_to_do: { hi: 'अगला कदम', en: 'What to do next' },
  doctor_type: { hi: 'डॉक्टर', en: 'Doctor' },
  printing: { hi: 'रसीद प्रिंट हो रही है...', en: 'Printing receipt...' },
  continue_btn: { hi: 'आगे बढ़ें →', en: 'Continue →' },

  // Thank You
  thankyou_title: { hi: 'धन्यवाद!', en: 'Thank You!' },
  thankyou_sub: { hi: 'आपकी जांच पूरी हुई। रसीद लें।', en: 'Your checkup is complete. Please collect your receipt.' },
  new_patient: { hi: 'नई जांच शुरू करें', en: 'Start New Checkup' },
}

export function t(key, lang = 'hi') {
  return T[key]?.[lang] || T[key]?.hi || key
}
