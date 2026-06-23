"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  cancelSpeech,
  createSpeechRecognition,
  type SpeechRecognitionLike,
} from "@/lib/speech";

interface Options {
  onResult: (transcript: string) => void;
  /** Se ejecuta justo antes de empezar a grabar (p. ej. limpiar el input). */
  onStart?: () => void;
}

/** Encapsula el reconocimiento de voz del navegador (es-ES). */
export function useSpeechRecognition({ onResult, onStart }: Options) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const callbacksRef = useRef({ onResult, onStart });
  const [isRecording, setIsRecording] = useState(false);

  // Mantener las callbacks frescas sin recrear el reconocedor de voz.
  useEffect(() => {
    callbacksRef.current = { onResult, onStart };
  });

  useEffect(() => {
    const recognition = createSpeechRecognition();
    if (!recognition) return;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      callbacksRef.current.onResult(transcript);
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);
    recognitionRef.current = recognition;
    return () => {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
    };
  }, []);

  const toggle = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      alert("Tu navegador no soporta búsqueda por voz.");
      return;
    }
    setIsRecording((recording) => {
      if (recording) {
        recognition.stop();
        return false;
      }
      cancelSpeech();
      callbacksRef.current.onStart?.();
      recognition.start();
      return true;
    });
  }, []);

  return { isRecording, toggle };
}
