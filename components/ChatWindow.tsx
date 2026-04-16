"use client";

import { useEffect, useRef } from "react";
import {
  Activity,
  ImagePlus,
  Microscope,
  ShieldCheck,
  Stethoscope,
  Plus,
  AlertTriangle,
  Volume2,
  VolumeX,
} from "lucide-react";
import { MessageBubble } from "./MessageBubble";
import { MessageInput } from "./MessageInput";
import { cn } from "@/lib/utils";
import type { ChatSession, Message } from "@/types";

interface ChatWindowProps {
  session: ChatSession | null;
  isLoading: boolean;
  onSend: (
    content: string,
    imageKey?: string,
    imageBase64?: string,
    imageMediaType?: Message["imageMediaType"],
  ) => void;
  onNewChat: () => void;
  sessionId?: string | null;
  playingId?: string | null;
  autoPlay?: boolean;
  ttsSupported?: boolean;
  onSpeak?: (id: string, text: string) => void;
  onToggleAutoPlay?: () => void;
}

const SUGGESTIONS = [
  "What is the severity of this wound?",
  "What are the main causes and risk factors?",
  "Describe the wound characteristics",
  "What treatment options are recommended?",
];

export function ChatWindow({ session, isLoading, onSend, onNewChat, sessionId, playingId, autoPlay, ttsSupported, onSpeak, onToggleAutoPlay }: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session?.messages]);

  /* ── Welcome / empty state ─────────────────────────────── */
  if (!session) {
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <TopBanner />
        <WelcomeScreen onNew={onNewChat} onSuggest={(q) => onSend(q)} />
      </div>
    );
  }

  const messages = session.messages;
  const isLastAssistantStreaming =
    isLoading && messages[messages.length - 1]?.role === "assistant";

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50">
      <TopBanner />

      {/* Session header */}
      <div className="shrink-0 h-12 flex items-center px-5 border-b border-slate-200 bg-white gap-3">
        <Activity size={15} className="text-brand-600 shrink-0" />
        <h1 className="font-semibold text-slate-700 text-sm truncate flex-1">
          {session.title}
        </h1>
        <span className="text-[11px] text-slate-400 shrink-0">
          {messages.length} message{messages.length !== 1 ? "s" : ""}
        </span>
        {ttsSupported && onToggleAutoPlay && (
          <button
            onClick={onToggleAutoPlay}
            title={autoPlay ? "Auto-play on — click to disable" : "Auto-play off — click to enable"}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all border",
              autoPlay
                ? "bg-brand-100 text-brand-700 border-brand-300"
                : "bg-slate-100 text-slate-400 border-slate-200 hover:text-brand-600 hover:border-brand-300 hover:bg-brand-50",
            )}
          >
            {autoPlay ? <Volume2 size={12} /> : <VolumeX size={12} />}
            <span className="hidden sm:inline">{autoPlay ? "Auto-play on" : "Auto-play"}</span>
          </button>
        )}
      </div>

      {/* Disclaimer ribbon */}
      <div className="shrink-0 flex items-center gap-2 bg-amber-50 border-b border-amber-200 px-5 py-1.5">
        <AlertTriangle size={12} className="text-amber-500 shrink-0" />
        <p className="text-[11px] text-amber-700">
          For clinical reference only — AI output must be verified by a licensed clinician.
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16">
            <Stethoscope size={32} className="text-brand-300 mb-3" />
            <p className="text-slate-400 text-sm">
              Upload an image or type your question to begin analysis
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isStreaming={idx === messages.length - 1 && isLastAssistantStreaming}
              isPlaying={playingId === msg.id}
              onSpeak={onSpeak}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <MessageInput onSend={onSend} isLoading={isLoading} disabled={false} sessionId={sessionId ?? undefined} />
    </div>
  );
}

/* ── Top banner ─────────────────────────────────────────── */
function TopBanner() {
  return (
    <div className="dfu-banner shrink-0 px-5 py-3 flex items-center gap-3 shadow-md">
      {/* Logo */}
      <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 shadow-inner">
        <Activity size={20} className="text-white" strokeWidth={2.5} />
      </div>

      {/* Title block */}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <h1 className="text-white font-bold text-lg leading-tight tracking-tight">
            DFU Agent
          </h1>
          <span className="hidden sm:inline-block text-teal-200 text-xs font-medium border border-teal-300/40 rounded px-1.5 py-0.5 bg-white/10">
            Beta
          </span>
        </div>
        <p className="text-teal-100 text-xs font-medium tracking-wide">
          Diabetic Foot Ulcer — Detection &amp; Severity Assessment
        </p>
      </div>

      {/* Capability pills */}
      <div className="hidden md:flex items-center gap-2 shrink-0">
        {[
          { icon: Microscope,  label: "Wound Analysis" },
          { icon: ShieldCheck, label: "Severity Grading" },
          { icon: ImagePlus,   label: "Image Upload" },
        ].map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex items-center gap-1.5 bg-white/10 hover:bg-white/15 rounded-full px-3 py-1 transition-colors"
          >
            <Icon size={12} className="text-teal-200" />
            <span className="text-teal-100 text-[11px] font-medium whitespace-nowrap">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Welcome screen ─────────────────────────────────────── */
function WelcomeScreen({
  onNew,
  onSuggest,
}: {
  onNew: () => void;
  onSuggest: (q: string) => void;
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 px-6 py-12 overflow-y-auto">
      {/* Hero */}
      <div className="w-20 h-20 rounded-3xl bg-brand-600 flex items-center justify-center shadow-lg mb-6">
        <Activity size={38} className="text-white" strokeWidth={1.8} />
      </div>

      <h2 className="text-2xl font-bold text-slate-800 mb-2 text-center">
        Welcome to DFU Agent
      </h2>
      <p className="text-slate-500 text-sm text-center max-w-md mb-8 leading-relaxed">
        AI-powered diabetic foot ulcer analysis. Upload a wound image and ask about
        severity, causes, treatment options, or wound characteristics.
      </p>

      {/* Feature cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8 w-full max-w-2xl">
        {[
          {
            icon: Microscope,
            title: "Wound Analysis",
            desc: "Detailed tissue, exudate & margin assessment",
          },
          {
            icon: ShieldCheck,
            title: "Severity Grading",
            desc: "Wagner & PEDIS scale classification",
          },
          {
            icon: Stethoscope,
            title: "Clinical Guidance",
            desc: "Evidence-based treatment recommendations",
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="flex flex-col items-center gap-2 bg-white border border-slate-200 rounded-xl p-4 text-center shadow-sm"
          >
            <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center">
              <Icon size={20} className="text-brand-600" />
            </div>
            <p className="font-semibold text-slate-700 text-sm">{title}</p>
            <p className="text-slate-400 text-xs leading-snug">{desc}</p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={onNew}
        className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-6 py-2.5 rounded-xl font-semibold text-sm shadow transition-colors mb-8"
      >
        <Plus size={16} />
        Start New Analysis
      </button>

      {/* Suggested prompts */}
      <div className="w-full max-w-2xl">
        <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-3 text-center">
          Suggested Questions
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SUGGESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => { onNew(); setTimeout(() => onSuggest(q), 50); }}
              className="text-left text-sm text-slate-600 bg-white border border-slate-200 rounded-xl px-4 py-2.5 hover:border-brand-400 hover:text-brand-700 hover:bg-brand-50 transition-colors shadow-sm"
            >
              &ldquo;{q}&rdquo;
            </button>
          ))}
        </div>
      </div>

      {/* Disclaimer */}
      <div className="mt-8 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 max-w-2xl w-full">
        <AlertTriangle size={15} className="text-amber-500 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700 leading-relaxed">
          <strong>Clinical Disclaimer:</strong> DFU Agent provides AI-assisted analysis for
          educational and decision-support purposes only. All outputs must be reviewed and
          validated by a licensed healthcare professional before any clinical decision.
        </p>
      </div>
    </div>
  );
}
