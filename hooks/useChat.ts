"use client";

import { useState, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import type { Message } from "@/types";

interface UseChatOptions {
  sessionId: string;
  onAddMessage: (sessionId: string, msg: Message) => void;
  onUpdateLastAssistant: (sessionId: string, content: string) => void;
  onAssistantDone?: (id: string, content: string) => void;
}

export function useChat({
  sessionId,
  onAddMessage,
  onUpdateLastAssistant,
  onAssistantDone,
}: UseChatOptions) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(
    async (
      content: string,
      imageKey?: string,
      imageBase64?: string,
      imageMediaType?: Message["imageMediaType"],
    ) => {
      if (!content.trim() && !imageBase64) return;
      setError(null);

      // Add user message to local state
      const userMsg: Message = {
        id: uuidv4(),
        role: "user",
        content: content.trim(),
        imageKey,
        imageBase64,
        imageMediaType,
        createdAt: new Date().toISOString(),
      };
      onAddMessage(sessionId, userMsg);

      // Add placeholder assistant message
      const assistantMsg: Message = {
        id: uuidv4(),
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      };
      onAddMessage(sessionId, assistantMsg);

      setIsLoading(true);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userPrompt: content.trim(),
            sessionId,
            imgKey: imageKey ?? "",
          }),
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({}));
          throw new Error((err as { error?: string }).error ?? "Request failed");
        }

        const text = await response.text();
        const finalText = text || "_No response received._";
        onUpdateLastAssistant(sessionId, finalText);
        onAssistantDone?.(assistantMsg.id, finalText);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        setError(msg);
        onUpdateLastAssistant(sessionId, `_Error: ${msg}_`);
      } finally {
        setIsLoading(false);
      }
    },
    [sessionId, onAddMessage, onUpdateLastAssistant],
  );

  return { sendMessage, isLoading, error };
}
