"use client";

import { useCallback, useEffect } from "react";
import { Sidebar } from "@/components/Sidebar";
import { ChatWindow } from "@/components/ChatWindow";
import { useSessionStore } from "@/hooks/useSessionStore";
import { useChat } from "@/hooks/useChat";
import { useTTS } from "@/hooks/useTTS";
import type { Message } from "@/types";

export default function HomePage() {
  const {
    sessions,
    activeSession,
    activeId,
    hydrated,
    setActiveId,
    createSession,
    deleteSession,
    addMessage,
    updateLastAssistantMessage,
  } = useSessionStore();

  // Create a default session on first load
  useEffect(() => {
    if (hydrated && sessions.length === 0) {
      createSession();
    }
  }, [hydrated, sessions.length, createSession]);

  const { speak, stop: _stop, playingId, autoPlay, toggleAutoPlay, supported: ttsSupported } = useTTS();

  const handleAssistantDone = useCallback(
    (id: string, text: string) => {
      if (autoPlay) speak(id, text);
    },
    [autoPlay, speak],
  );

  const { sendMessage, isLoading } = useChat({
    sessionId: activeId ?? "",
    onAddMessage: addMessage,
    onUpdateLastAssistant: updateLastAssistantMessage,
    onAssistantDone: handleAssistantDone,
  });

  const handleSend = useCallback(
    (
      content: string,
      imageKey?: string,
      imageBase64?: string,
      imageMediaType?: Message["imageMediaType"],
    ) => {
      if (!activeId) {
        const session = createSession();
        // Send in next tick after session is created
        setTimeout(
          () => sendMessage(content, imageKey, imageBase64, imageMediaType),
          0,
        );
        return;
      }
      sendMessage(content, imageKey, imageBase64, imageMediaType);
    },
    [activeId, createSession, sendMessage],
  );

  const handleNewChat = useCallback(() => {
    createSession();
  }, [createSession]);

  const handleDeleteSession = useCallback(
    (id: string) => {
      deleteSession(id);
    },
    [deleteSession],
  );

  if (!hydrated) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-50">
        <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-full overflow-hidden">
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        onSelect={setActiveId}
        onNew={handleNewChat}
        onDelete={handleDeleteSession}
      />
      <ChatWindow
        session={activeSession}
        isLoading={isLoading}
        onSend={handleSend}
        onNewChat={handleNewChat}
        sessionId={activeId}
        playingId={playingId}
        autoPlay={autoPlay}
        ttsSupported={ttsSupported}
        onSpeak={speak}
        onToggleAutoPlay={toggleAutoPlay}
      />
    </div>
  );
}
