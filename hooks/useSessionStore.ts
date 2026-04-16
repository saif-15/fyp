"use client";

import { useState, useEffect, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import type { ChatSession, Message } from "@/types";

const STORAGE_KEY = "chat-dfu-sessions";

function loadSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveSessions(sessions: ChatSession[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // quota exceeded — silently ignore in prod
  }
}

export function useSessionStore() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const stored = loadSessions();
    setSessions(stored);
    if (stored.length > 0) setActiveId(stored[0].id);
    setHydrated(true);
  }, []);

  // Persist whenever sessions change (after hydration)
  useEffect(() => {
    if (hydrated) saveSessions(sessions);
  }, [sessions, hydrated]);

  const activeSession = sessions.find((s) => s.id === activeId) ?? null;

  const createSession = useCallback((): ChatSession => {
    const session: ChatSession = {
      id: uuidv4(),
      title: "New Chat",
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setSessions((prev) => [session, ...prev]);
    setActiveId(session.id);
    return session;
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== id);
        if (activeId === id) {
          setActiveId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeId],
  );

  const addMessage = useCallback(
    (sessionId: string, message: Message) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          const messages = [...s.messages, message];
          // Auto-title from first user message
          const title =
            s.title === "New Chat" && message.role === "user"
              ? message.content.slice(0, 40) || "New Chat"
              : s.title;
          return {
            ...s,
            messages,
            title,
            updatedAt: new Date().toISOString(),
          };
        }),
      );
    },
    [],
  );

  const updateLastAssistantMessage = useCallback(
    (sessionId: string, content: string) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          const messages = [...s.messages];
          const lastIdx = messages.length - 1;
          if (lastIdx >= 0 && messages[lastIdx].role === "assistant") {
            messages[lastIdx] = { ...messages[lastIdx], content };
          }
          return { ...s, messages, updatedAt: new Date().toISOString() };
        }),
      );
    },
    [],
  );

  const clearSession = useCallback((sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? { ...s, messages: [], title: "New Chat", updatedAt: new Date().toISOString() }
          : s,
      ),
    );
  }, []);

  return {
    sessions,
    activeSession,
    activeId,
    hydrated,
    setActiveId,
    createSession,
    deleteSession,
    addMessage,
    updateLastAssistantMessage,
    clearSession,
  };
}
