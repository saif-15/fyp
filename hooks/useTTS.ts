"use client";

import { useState, useCallback, useRef, useEffect } from "react";

/** Strip markdown syntax so the spoken text sounds natural. */
function stripMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "code block omitted")   // fenced code blocks
    .replace(/`[^`]+`/g, "")                            // inline code
    .replace(/#{1,6}\s+/g, "")                          // headings
    .replace(/\*\*(.+?)\*\*/g, "$1")                    // bold
    .replace(/\*(.+?)\*/g, "$1")                        // italic
    .replace(/~~(.+?)~~/g, "$1")                        // strikethrough
    .replace(/!\[.*?\]\(.*?\)/g, "image")               // images
    .replace(/\[(.+?)\]\(.*?\)/g, "$1")                 // links
    .replace(/^[-*+]\s+/gm, "")                         // bullet list markers
    .replace(/^\d+\.\s+/gm, "")                         // numbered list markers
    .replace(/^>{1,}\s+/gm, "")                         // blockquotes
    .replace(/\|/g, ", ")                               // table pipes
    .replace(/\n{2,}/g, ". ")                           // blank lines → pause
    .replace(/\n/g, " ")                                // remaining newlines
    .trim();
}

export interface TTSState {
  playingId: string | null;
  autoPlay: boolean;
  supported: boolean;
}

export function useTTS() {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [autoPlay, setAutoPlay]   = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const supported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  // Cancel speech when component unmounts
  useEffect(() => {
    return () => { if (supported) window.speechSynthesis.cancel(); };
  }, [supported]);

  const stop = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setPlayingId(null);
  }, [supported]);

  const speak = useCallback(
    (id: string, text: string) => {
      if (!supported) return;

      // If already playing this message → stop
      if (playingId === id) { stop(); return; }

      // Cancel any in-progress speech
      window.speechSynthesis.cancel();

      const clean = stripMarkdown(text);
      if (!clean) return;

      const utterance = new SpeechSynthesisUtterance(clean);
      utteranceRef.current = utterance;

      // Prefer a natural English voice
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("Natural") ||
            v.name.includes("Google") ||
            v.name.includes("Samantha") ||
            v.name.includes("Karen")),
      );
      if (preferred) utterance.voice = preferred;
      utterance.rate  = 0.95;
      utterance.pitch = 1;

      utterance.onend = () => setPlayingId(null);
      utterance.onerror = () => setPlayingId(null);

      setPlayingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [supported, playingId, stop],
  );

  const toggleAutoPlay = useCallback(() => {
    setAutoPlay((v) => !v);
  }, []);

  return { speak, stop, playingId, autoPlay, toggleAutoPlay, supported };
}
