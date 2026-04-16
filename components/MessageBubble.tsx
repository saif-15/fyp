"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { User, Bot, Volume2, VolumeX, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Message } from "@/types";

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  isPlaying?: boolean;
  onSpeak?: (id: string, text: string) => void;
}

export function MessageBubble({
  message,
  isStreaming,
  isPlaying,
  onSpeak,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const canSpeak = !isUser && !isStreaming && !!message.content && !!onSpeak;

  return (
    <div className={cn("flex gap-3 px-4 py-2 group", isUser ? "flex-row-reverse" : "flex-row")}>
      {/* Avatar */}
      <div
        className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5",
          isUser
            ? "bg-brand-600 text-white"
            : "bg-slate-700 border border-slate-600 text-white",
        )}
      >
        {isUser ? <User size={15} /> : <Bot size={15} />}
      </div>

      {/* Bubble + audio button */}
      <div className={cn("flex flex-col gap-1 max-w-[75%]", isUser ? "items-end" : "items-start")}>
        {/* Image preview */}
        {message.imageBase64 && message.imageMediaType && (
          <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm max-w-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:${message.imageMediaType};base64,${message.imageBase64}`}
              alt="Uploaded wound image"
              className="max-h-60 object-contain bg-slate-100"
            />
          </div>
        )}

        {/* S3 key badge */}
        {message.imageKey && !message.imageBase64 && (
          <div className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded border border-slate-200">
            📎 {message.imageKey}
          </div>
        )}

        {/* Text bubble */}
        {(message.content || isStreaming) && (
          <div
            className={cn(
              "rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
              isUser
                ? "bg-brand-600 text-white rounded-tr-none"
                : "bg-white border border-slate-200 text-slate-800 rounded-tl-none",
            )}
          >
            {isUser ? (
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            ) : (
              <div className="prose prose-sm max-w-none prose-p:my-1 prose-pre:my-2">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ className, children, ...props }) {
                      const isInline = !className;
                      return isInline ? (
                        <code
                          className="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded text-xs font-mono"
                          {...props}
                        >
                          {children}
                        </code>
                      ) : (
                        <pre className="bg-slate-900 text-slate-100 rounded-lg p-3 overflow-x-auto my-2">
                          <code className="text-xs font-mono" {...props}>
                            {children}
                          </code>
                        </pre>
                      );
                    },
                  }}
                >
                  {message.content}
                </ReactMarkdown>

                {/* Streaming dots */}
                {isStreaming && (
                  <span className="inline-flex gap-0.5 ml-1 align-middle">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="typing-dot w-1.5 h-1.5 bg-slate-400 rounded-full inline-block"
                        style={{ animationDelay: `${i * 0.2}s` }}
                      />
                    ))}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Empty streaming placeholder */}
        {isStreaming && !message.content && (
          <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm">
            <span className="inline-flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="typing-dot w-2 h-2 bg-slate-300 rounded-full inline-block"
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </span>
          </div>
        )}

        {/* Audio play button — shown below assistant bubble on hover or when playing */}
        {canSpeak && (
          <button
            onClick={() => onSpeak!(message.id, message.content)}
            title={isPlaying ? "Stop audio" : "Listen to reply"}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all",
              "opacity-0 group-hover:opacity-100",       // fade in on hover
              isPlaying && "opacity-100",                // always visible when playing
              isPlaying
                ? "bg-brand-100 text-brand-700 border border-brand-300"
                : "bg-slate-100 text-slate-500 border border-slate-200 hover:bg-brand-50 hover:text-brand-600 hover:border-brand-300",
            )}
          >
            {isPlaying ? (
              <>
                <Square size={11} className="fill-brand-600 text-brand-600" />
                <span>Stop</span>
                <AudioWave />
              </>
            ) : (
              <>
                <Volume2 size={11} />
                <span>Listen</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

/** Animated sound-wave bars shown while audio is playing */
function AudioWave() {
  return (
    <span className="flex items-end gap-px h-3 ml-0.5">
      {[1, 2, 3, 2, 1].map((h, i) => (
        <span
          key={i}
          className="w-0.5 bg-brand-500 rounded-full"
          style={{
            height: `${h * 3}px`,
            animation: "blink 1s ease-in-out infinite",
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}
    </span>
  );
}
