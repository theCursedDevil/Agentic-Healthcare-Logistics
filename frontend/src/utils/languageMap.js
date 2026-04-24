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

export function getLangLabel(code) {
  return LANGUAGE_MAP[code]?.nativeName ?? code;
}
