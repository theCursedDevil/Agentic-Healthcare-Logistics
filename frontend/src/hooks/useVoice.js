import { useState, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import { API } from "../context/AuthContext";

/**
 * useVoice — wraps Web Speech API for voice input.
 * Falls back to recording audio and uploading to /api/voice/transcribe (Groq/OpenAI Whisper).
 */
export function useVoice({ language = "en-IN", onResult } = {}) {
  const [listening, setListening]   = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError]           = useState(null);
  const recogRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const latestTranscriptRef = useRef("");
  const deliveredRef = useRef(false);

  const startMediaFallback = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === "undefined") {
      toast.error("Voice input is not supported in this browser.");
      setError("unsupported");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new window.MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setListening(false);
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        if (!blob.size) return;

        const formData = new FormData();
        formData.append("audio", blob, "audio.webm");
        formData.append("language_hint", language);

        try {
          const { data } = await API.post("/voice/transcribe", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          if (data?.transcript) {
            setTranscript(data.transcript);
            onResult?.(data.transcript);
          } else {
            toast.error("No speech detected.");
          }
        } catch {
          setError("transcription_failed");
          toast.error("Voice transcription unavailable.");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
      setError(null);
    } catch {
      setError("permission_denied");
      toast.error("Microphone permission denied.");
    }
  }, [language, onResult]);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      startMediaFallback();
      return;
    }

    const recognition        = new SpeechRecognition();
    recognition.lang         = language;
    recognition.continuous   = false;
    recognition.interimResults = true;
    latestTranscriptRef.current = "";
    deliveredRef.current = false;

    recognition.onstart = () => { setListening(true); setError(null); };

    recognition.onresult = (e) => {
      const text = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join("")
        .trim();
      latestTranscriptRef.current = text;
      setTranscript(text);
      if (e.results[e.results.length - 1]?.isFinal && text) {
        deliveredRef.current = true;
        onResult?.(text);
      }
    };

    recognition.onerror = (e) => {
      setListening(false);
      setError(e.error);
      if (e.error !== "no-speech") toast.error(`Voice error: ${e.error}`);
    };

    recognition.onend = () => {
      setListening(false);
      if (!deliveredRef.current && latestTranscriptRef.current) {
        deliveredRef.current = true;
        onResult?.(latestTranscriptRef.current);
      }
    };

    recogRef.current = recognition;
    try {
      recognition.start();
    } catch {
      startMediaFallback();
    }
  }, [language, onResult, startMediaFallback]);

  const stopListening = useCallback(() => {
    recogRef.current?.stop();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    setTranscript("");
    setError(null);
  }, []);

  return { listening, transcript, error, startListening, stopListening, reset };
}
