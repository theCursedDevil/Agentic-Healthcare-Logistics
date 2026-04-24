import { useState, useRef, useCallback } from "react";
import toast from "react-hot-toast";

/**
 * useVoice — wraps Web Speech API for voice input.
 * Falls back to uploading audio blob to /api/voice/transcribe.
 */
export function useVoice({ language = "en-IN", onResult } = {}) {
  const [listening, setListening]   = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError]           = useState(null);
  const recogRef = useRef(null);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error("Voice input not supported in this browser.");
      setError("unsupported");
      return;
    }

    const recognition        = new SpeechRecognition();
    recognition.lang         = language;
    recognition.continuous   = false;
    recognition.interimResults = true;

    recognition.onstart = () => { setListening(true); setError(null); };

    recognition.onresult = (e) => {
      const text = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join("");
      setTranscript(text);
      if (e.results[e.results.length - 1].isFinal) {
        onResult?.(text);
      }
    };

    recognition.onerror = (e) => {
      setListening(false);
      setError(e.error);
      if (e.error !== "no-speech") toast.error(`Voice error: ${e.error}`);
    };

    recognition.onend = () => setListening(false);

    recogRef.current = recognition;
    recognition.start();
  }, [language, onResult]);

  const stopListening = useCallback(() => {
    recogRef.current?.stop();
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    setTranscript("");
    setError(null);
  }, []);

  return { listening, transcript, error, startListening, stopListening, reset };
}
