/** BCP-47 language codes supported by the platform. */
export const LANGUAGES = [
  { code: "en-IN", label: "English",   flag: "🇮🇳", nativeName: "English" },
  { code: "hi-IN", label: "Hindi",     flag: "🇮🇳", nativeName: "हिन्दी" },
  { code: "mr-IN", label: "Marathi",   flag: "🇮🇳", nativeName: "मराठी" },
  { code: "ta-IN", label: "Tamil",     flag: "🇮🇳", nativeName: "தமிழ்" },
  { code: "te-IN", label: "Telugu",    flag: "🇮🇳", nativeName: "తెలుగు" },
  { code: "gu-IN", label: "Gujarati",  flag: "🇮🇳", nativeName: "ગુજરાતી" },
];

export const LANGUAGE_MAP = Object.fromEntries(
  LANGUAGES.map((l) => [l.code, l])
);

/** Greetings in each language for the voice prompt. */
export const VOICE_PROMPTS = {
  "en-IN": "Say your destination hospital and appointment date",
  "hi-IN": "अपना अस्पताल और अपॉइंटमेंट की तारीख बोलें",
  "mr-IN": "तुमचे रुग्णालय आणि अपॉइंटमेंटची तारीख सांगा",
  "ta-IN": "உங்கள் மருத்துவமனை மற்றும் சந்திப்பு தேதியைச் சொல்லுங்கள்",
};

export const PLANNER_COPY = {
  "en-IN": {
    eyebrow: "Care Coordinator",
    title: "Plan a Journey",
    subtitle: "Book verified travel, a nearby stay, and a hospital entry pass in minutes.",
    whereHeading: "Where are you travelling?",
    voiceTitle: "Tap microphone to speak",
    voiceListening: "Listening… speak now",
    voiceExample: 'Example: "I need to visit AIIMS Mumbai next Monday"',
    fromLabel: "Starting Village / City *",
    toLabel: "Destination Hospital *",
    dateLabel: "Appointment Date *",
    findRoutes: "Find Routes",
  },
  "hi-IN": {
    eyebrow: "केयर कोऑर्डिनेटर",
    title: "यात्रा की योजना बनाएं",
    subtitle: "कुछ ही मिनटों में सुरक्षित यात्रा, ठहरने की जगह और अस्पताल फास्ट पास बुक करें।",
    whereHeading: "आप कहाँ यात्रा कर रहे हैं?",
    voiceTitle: "बोलने के लिए माइक दबाएं",
    voiceListening: "सुन रहे हैं… अभी बोलें",
    voiceExample: 'उदाहरण: "मुझे AIIMS Mumbai जाना है"',
    fromLabel: "शुरुआती गाँव / शहर *",
    toLabel: "अस्पताल का नाम *",
    dateLabel: "अपॉइंटमेंट की तारीख *",
    findRoutes: "रूट खोजें",
  },
  "mr-IN": {
    eyebrow: "केअर कोऑर्डिनेटर",
    title: "प्रवासाचे नियोजन करा",
    subtitle: "काही मिनिटांत सुरक्षित प्रवास, निवासाची सोय आणि हॉस्पिटल फास्ट पास मिळवा.",
    whereHeading: "तुम्ही कुठे प्रवास करत आहात?",
    voiceTitle: "बोलण्यासाठी माइक दाबा",
    voiceListening: "ऐकत आहे… आता बोला",
    voiceExample: 'उदाहरण: "मला AIIMS Mumbai ला जायचे आहे"',
    fromLabel: "सुरुवातीचे गाव / शहर *",
    toLabel: "रुग्णालयाचे नाव *",
    dateLabel: "अपॉइंटमेंटची तारीख *",
    findRoutes: "मार्ग शोधा",
  },
  "ta-IN": {
    eyebrow: "பராமரிப்பு ஒருங்கிணைப்பாளர்",
    title: "பயணத்தைத் திட்டமிடுங்கள்",
    subtitle: "சில நிமிடங்களில் பாதுகாப்பான பயணம், தங்குமிடம் மற்றும் மருத்துவமனை நுழைவுப் பாஸ் பெறுங்கள்.",
    whereHeading: "நீங்கள் எங்கு பயணிக்கிறீர்கள்?",
    voiceTitle: "பேச மைக்ரோஃபோனைத் தட்டவும்",
    voiceListening: "கேட்கிறது… இப்போது பேசுங்கள்",
    voiceExample: 'எடுத்துக்காட்டு: "நான் AIIMS Mumbai செல்ல வேண்டும்"',
    fromLabel: "புறப்படும் ஊர் / நகரம் *",
    toLabel: "மருத்துவமனை *",
    dateLabel: "மருத்துவ சந்திப்பு தேதி *",
    findRoutes: "வழிகளைக் காண்க",
  },
};

export function getPlannerCopy(code) {
  return PLANNER_COPY[code] || PLANNER_COPY["en-IN"];
}

export function getLangLabel(code) {
  return LANGUAGE_MAP[code]?.nativeName ?? code;
}
