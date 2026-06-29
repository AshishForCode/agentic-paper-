"use client";

import React from "react";

export type AgentStatus = "idle" | "active" | "done" | "error";

interface AgentCardProps {
  name: string;
  role: string;
  task: string;
  status: AgentStatus;
  progress: number;
  preview?: string;
  icon: string;
  searchQuery?: string;
}

const statusConfig: Record<AgentStatus, { label: string; color: string; bg: string; ring: string; dot: string }> = {
  idle: { label: "Idle", color: "text-slate-400", bg: "bg-slate-800", ring: "ring-slate-700", dot: "bg-slate-500" },
  active: { label: "Active", color: "text-cyan-400", bg: "bg-cyan-950", ring: "ring-cyan-500", dot: "bg-cyan-400" },
  done: { label: "Done ✓", color: "text-emerald-400", bg: "bg-emerald-950", ring: "ring-emerald-500", dot: "bg-emerald-400" },
  error: { label: "Error ✗", color: "text-red-400", bg: "bg-red-950", ring: "ring-red-500", dot: "bg-red-400" },
};

export default function AgentCard({ name, role, task, status, progress, preview, icon, searchQuery }: AgentCardProps) {
  const cfg = statusConfig[status];

  return (
    <div
      className={`relative rounded-xl border ring-1 ${cfg.ring} bg-slate-900 p-4 transition-all duration-500 overflow-hidden`}
      style={{
        boxShadow: status === "active" ? "0 0 20px rgba(6,182,212,0.25)" : status === "done" ? "0 0 16px rgba(52,211,153,0.2)" : "none",
      }}
    >
      {/* Animated glow sweep when active */}
      {status === "active" && (
        <div className="absolute inset-0 overflow-hidden rounded-xl pointer-events-none">
          <div className="absolute -inset-1 bg-gradient-to-r from-transparent via-cyan-500/10 to-transparent animate-shimmer" />
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{icon}</span>
          <div>
            <h3 className="text-white font-semibold text-sm leading-tight">{name}</h3>
            <p className="text-slate-500 text-xs">{role}</p>
          </div>
        </div>
        {/* Status badge */}
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.bg} ${cfg.color} ring-1 ${cfg.ring}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} ${status === "active" ? "animate-pulse" : ""}`} />
          {cfg.label}
          {status === "active" && <span className="ml-1 opacity-70">{progress}%</span>}
        </div>
      </div>

      {/* Task description */}
      <p className="text-slate-400 text-xs mb-3 leading-relaxed line-clamp-2">{task || "Waiting for assignment..."}</p>

      {/* Progress bar */}
      <div className="h-1.5 bg-slate-800 rounded-full mb-3 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            status === "done" ? "bg-emerald-500" : status === "error" ? "bg-red-500" : "bg-gradient-to-r from-cyan-500 to-teal-400"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Content preview */}
      {preview && (
        <div className="bg-slate-800/60 rounded-lg p-2.5 border border-slate-700/50">
          <p className="text-slate-500 text-[10px] uppercase tracking-wider mb-1.5 font-medium">Output Preview</p>
          <pre className="text-cyan-300/80 text-xs leading-relaxed whitespace-pre-wrap font-mono line-clamp-3 overflow-hidden">
            {preview}
          </pre>
        </div>
      )}

      {/* Search query tag */}
      {searchQuery && status !== "idle" && (
        <div className="mt-2 flex items-center gap-1.5">
          <span className="text-slate-600 text-[10px]">🔍</span>
          <span className="text-slate-600 text-[10px] italic truncate">{searchQuery}</span>
        </div>
      )}
    </div>
  );
}
