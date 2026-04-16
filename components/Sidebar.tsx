"use client";

import { useState } from "react";
import {
  MessageSquarePlus,
  Trash2,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Activity,
  Shield,
} from "lucide-react";
import { cn, formatTime, truncate } from "@/lib/utils";
import type { ChatSession } from "@/types";

interface SidebarProps {
  sessions: ChatSession[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

export function Sidebar({ sessions, activeId, onSelect, onNew, onDelete }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <aside
      className={cn(
        "flex flex-col bg-slate-900 border-r border-slate-800 transition-all duration-300 shrink-0",
        collapsed ? "w-14" : "w-64",
      )}
    >
      {/* Brand header */}
      <div className="flex items-center gap-2.5 px-3 border-b border-slate-800 h-16 shrink-0">
        {/* Logo mark */}
        <div className="shrink-0 w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center shadow">
          <Activity size={16} className="text-white" strokeWidth={2.5} />
        </div>

        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="text-white font-bold text-sm leading-tight tracking-wide">DFU Agent</p>
            <p className="text-brand-400 text-[10px] leading-tight font-medium tracking-widest uppercase">
              Foot Ulcer AI
            </p>
          </div>
        )}

        {/* <button
          onClick={() => setCollapsed((v) => !v)}
          className="shrink-0 p-1.5 rounded-md text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
          title={collapsed ? "Expand" : "Collapse"}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button> */}
      </div>

      {/* New chat button */}
      <div className={cn("px-2 py-3", collapsed && "flex justify-center")}>
        <button
          onClick={onNew}
          className={cn(
            "flex items-center gap-2 rounded-lg transition-colors text-sm font-medium",
            "bg-brand-600 hover:bg-brand-500 text-white shadow-sm",
            collapsed
              ? "w-10 h-10 justify-center"
              : "w-full px-3 py-2",
          )}
          title="New analysis"
        >
          <MessageSquarePlus size={16} />
          {!collapsed && <span>New Analysis</span>}
        </button>
      </div>

      {/* Session list */}
      <nav className="flex-1 overflow-y-auto px-2 space-y-0.5 pb-2">
        {sessions.length === 0 && !collapsed && (
          <p className="text-slate-500 text-xs text-center py-8 px-3 leading-relaxed">
            No sessions yet.<br />Start a new analysis above.
          </p>
        )}

        {sessions.map((session) => {
          const isActive = activeId === session.id;
          return (
            <div
              key={session.id}
              onClick={() => onSelect(session.id)}
              onMouseEnter={() => setHoveredId(session.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={cn(
                "group relative flex items-center rounded-lg cursor-pointer transition-colors",
                isActive
                  ? "bg-brand-900/60 border border-brand-700/50 text-brand-300"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent",
              )}
            >
              {collapsed ? (
                <div className="flex items-center justify-center w-full py-2.5">
                  <MessageSquare size={17} />
                </div>
              ) : (
                <div className="flex items-center gap-2 w-full px-3 py-2.5 min-w-0">
                  <MessageSquare
                    size={14}
                    className={cn("shrink-0", isActive ? "text-brand-400" : "opacity-60")}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate leading-tight">
                      {truncate(session.title, 26)}
                    </p>
                    <p className="text-[10px] opacity-40 mt-0.5 font-mono">
                      {formatTime(session.updatedAt)}
                    </p>
                  </div>
                  {hoveredId === session.id && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onDelete(session.id); }}
                      className="shrink-0 p-1 rounded text-slate-600 hover:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer disclaimer */}
      {!collapsed && (
        <div className="p-3 border-t border-slate-800">
          <div className="flex items-center gap-1.5 mb-1">
            <Shield size={11} className="text-brand-500 shrink-0" />
            <p className="text-brand-500 text-[10px] font-semibold uppercase tracking-widest">
              Clinical Use Only
            </p>
          </div>
          <p className="text-slate-600 text-[10px] leading-relaxed">
            AI assessment must be reviewed by a qualified healthcare professional before clinical decisions.
          </p>
        </div>
      )}
    </aside>
  );
}
