"use client";

import { useState, useRef, useCallback, KeyboardEvent } from "react";
import { Send, Paperclip, X, Loader2, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Message } from "@/types";

interface MessageInputProps {
  onSend: (
    content: string,
    imageKey?: string,
    imageBase64?: string,
    imageMediaType?: Message["imageMediaType"],
  ) => void;
  isLoading: boolean;
  disabled?: boolean;
  sessionId?: string;
}

interface ImageAttachment {
  key: string;
  base64: string;
  mediaType: Message["imageMediaType"];
  previewUrl: string;
  filename: string;
}

export function MessageInput({ onSend, isLoading, disabled, sessionId }: MessageInputProps) {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<ImageAttachment | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setUploadError(null);
      setUploading(true);

      try {
        // Read as base64 for local display and Claude
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            // Strip data URL prefix to get raw base64
            resolve(result.split(",")[1]);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const previewUrl = URL.createObjectURL(file);

        // Upload to S3
        const formData = new FormData();
        formData.append("file", file);
        if (sessionId) formData.append("sessionId", sessionId);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error ?? "Upload failed");
        }

        const { key } = await res.json();

        setAttachment({
          key,
          base64,
          mediaType: file.type as Message["imageMediaType"],
          previewUrl,
          filename: file.name,
        });
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : "Upload failed",
        );
      } finally {
        setUploading(false);
        // Reset file input
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [],
  );

  const removeAttachment = useCallback(() => {
    if (attachment?.previewUrl) {
      URL.revokeObjectURL(attachment.previewUrl);
    }
    setAttachment(null);
    setUploadError(null);
  }, [attachment]);

  const handleSend = useCallback(() => {
    if (isLoading || uploading || disabled) return;
    if (!text.trim()) return;

    onSend(
      text,
      attachment?.key,
      attachment?.base64,
      attachment?.mediaType,
    );

    setText("");
    removeAttachment();

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [text, attachment, isLoading, uploading, disabled, onSend, removeAttachment]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    // Auto-resize
    const ta = e.target;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 200) + "px";
  };

  const canSend = !!text.trim() && !isLoading && !uploading && !disabled;

  return (
    <div className="border-t border-slate-200 bg-white px-4 py-3">
      {/* Image attachment preview */}
      {(attachment || uploading) && (
        <div className="mb-2 flex items-start gap-2">
          <div className="relative inline-flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 max-w-xs">
            {uploading ? (
              <>
                <Loader2 size={16} className="text-slate-500 animate-spin shrink-0" />
                <span className="text-xs text-slate-500">Uploading…</span>
              </>
            ) : attachment ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={attachment.previewUrl}
                  alt="attachment preview"
                  className="w-10 h-10 object-cover rounded"
                />
                <div className="min-w-0">
                  <p className="text-xs text-slate-700 font-medium truncate max-w-[140px]">
                    {attachment.filename}
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono truncate max-w-[140px]">
                    {attachment.key}
                  </p>
                </div>
                <button
                  onClick={removeAttachment}
                  className="ml-1 p-0.5 rounded-full bg-slate-300 hover:bg-slate-400 text-slate-600 transition-colors"
                >
                  <X size={11} />
                </button>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* Upload error */}
      {uploadError && (
        <p className="text-xs text-red-500 mb-2">{uploadError}</p>
      )}

      {/* Input row */}
      <div className="flex items-end gap-2">
        {/* File upload button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading || uploading || disabled}
          title="Attach image"
          className={cn(
            "flex-shrink-0 p-2 rounded-xl border border-slate-200 transition-colors",
            "text-slate-500 hover:text-brand-600 hover:border-brand-300 hover:bg-brand-50",
            (isLoading || uploading || disabled) && "opacity-40 cursor-not-allowed",
          )}
        >
          <ImageIcon size={18} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Textarea */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask about severity, causes, treatment… (Shift+Enter for new line)"
            disabled={isLoading || disabled}
            rows={1}
            className={cn(
              "w-full resize-none rounded-xl border border-slate-200 px-4 py-2.5 pr-12",
              "text-sm text-slate-800 placeholder-slate-400",
              "focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent",
              "transition-all duration-150 max-h-[200px] overflow-y-auto",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          />
        </div>

        {/* Send button */}
        <button
          onClick={handleSend}
          disabled={!canSend}
          title="Send (Enter)"
          className={cn(
            "flex-shrink-0 p-2.5 rounded-xl transition-all duration-150",
            canSend
              ? "bg-brand-600 text-white hover:bg-brand-700 shadow-sm"
              : "bg-slate-100 text-slate-300 cursor-not-allowed",
          )}
        >
          {isLoading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Send size={18} />
          )}
        </button>
      </div>

      <p className="text-[10px] text-slate-400 mt-1.5 text-center">
        AI output is for clinical support only — always verify with a qualified clinician.
      </p>
    </div>
  );
}
