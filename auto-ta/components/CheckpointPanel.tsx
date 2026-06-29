"use client";

import React, { useState } from "react";

interface CheckpointPanelProps {
  draft: string;
  iteration: number;
  maxIterations?: number;
  onApprove: () => void;
  onReject: (feedback: string) => void;
  isLoading?: boolean;
}

export default function CheckpointPanel({
  draft,
  iteration,
  maxIterations = 5,
  onApprove,
  onReject,
  isLoading = false,
}: CheckpointPanelProps) {
  const [feedback, setFeedback] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);

  const handleReject = () => {
    if (!feedback.trim()) return;
    onReject(feedback.trim());
    setFeedback("");
    setShowRejectForm(false);
  };

  return (
    <div className="flex flex-col h-full">
      {/* HITL Header */}
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-3 h-3 rounded-full bg-amber-500 animate-pulse" />
            <div className="absolute inset-0 w-3 h-3 rounded-full bg-amber-500 animate-ping opacity-40" />
          </div>
          <div>
            <h2 className="text-amber-400 font-bold text-sm uppercase tracking-wider">
              ⏸ System Paused — HITL Review Required
            </h2>
            <p className="text-slate-500 text-xs mt-0.5">
              Draft {iteration} of {maxIterations} · Human-in-the-Loop Checkpoint
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: maxIterations }).map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-all ${
                i < iteration ? "bg-amber-500" : "bg-slate-700"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Exam Preview */}
      <div className="flex-1 overflow-auto bg-slate-950 rounded-xl border border-slate-800 p-5 mb-4 min-h-0">
        <div className="prose prose-invert prose-sm max-w-none">
          <ExamMarkdownPreview markdown={draft} />
        </div>
      </div>

      {/* Action Buttons */}
      {!showRejectForm ? (
        <div className="flex gap-3">
          <button
            onClick={onApprove}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-xl transition-all duration-200 shadow-lg shadow-emerald-900/50 hover:shadow-emerald-700/50"
          >
            <span>✅</span>
            <span>Approve Exam</span>
          </button>
          <button
            onClick={() => setShowRejectForm(true)}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white font-bold rounded-xl transition-all duration-200 shadow-lg shadow-red-900/50"
          >
            <span>❌</span>
            <span>Reject & Revise</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3 animate-in slide-in-from-bottom-2 duration-200">
          <label className="block">
            <span className="text-red-400 text-sm font-medium mb-1.5 block">
              📝 Revision Feedback
            </span>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder='e.g., "The math section is too easy, make it advanced level. Add more MCQs in section A."'
              rows={4}
              className="w-full bg-slate-900 border border-red-800/60 text-slate-200 text-sm rounded-xl p-3 resize-none focus:outline-none focus:ring-1 focus:ring-red-500 placeholder-slate-600"
            />
          </label>
          <div className="flex gap-2">
            <button
              onClick={handleReject}
              disabled={!feedback.trim() || isLoading}
              className="flex-1 px-4 py-2.5 bg-red-700 hover:bg-red-600 disabled:opacity-40 text-white font-semibold rounded-xl transition-all text-sm"
            >
              Send Feedback & Regenerate
            </button>
            <button
              onClick={() => { setShowRejectForm(false); setFeedback(""); }}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Simple markdown renderer without external deps
function ExamMarkdownPreview({ markdown }: { markdown: string }) {
  const lines = markdown.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let codeLang = "";

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("```")) {
      if (inCodeBlock) {
        inCodeBlock = false;
        elements.push(
          <pre key={i} className="bg-slate-900 border border-slate-700 rounded-lg p-3 my-2 overflow-x-auto">
            <code className="text-cyan-300 text-xs font-mono">{codeLines.join("\n")}</code>
          </pre>
        );
        codeLines = [];
        codeLang = "";
      } else {
        inCodeBlock = true;
        codeLang = line.slice(3).trim();
      }
      i++;
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      i++;
      continue;
    }

    if (line.startsWith("# ")) {
      elements.push(<h1 key={i} className="text-2xl font-bold text-white mb-3 mt-2 border-b border-slate-700 pb-2">{line.slice(2)}</h1>);
    } else if (line.startsWith("## ")) {
      elements.push(<h2 key={i} className="text-lg font-bold text-cyan-300 mb-2 mt-5">{line.slice(3)}</h2>);
    } else if (line.startsWith("### ")) {
      elements.push(<h3 key={i} className="text-base font-semibold text-teal-300 mb-1.5 mt-3">{line.slice(4)}</h3>);
    } else if (line.startsWith("---")) {
      elements.push(<hr key={i} className="border-slate-700 my-4" />);
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      elements.push(<li key={i} className="text-slate-300 text-sm ml-4 list-disc mb-0.5">{line.slice(2)}</li>);
    } else if (/^\d+\./.test(line)) {
      elements.push(<p key={i} className="text-slate-300 text-sm mb-1 font-medium">{line}</p>);
    } else if (line.startsWith("**") && line.endsWith("**")) {
      elements.push(<p key={i} className="text-white font-bold text-sm mb-1">{line.slice(2, -2)}</p>);
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-2" />);
    } else {
      // Inline formatting
      const formatted = line
        .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
        .replace(/`(.+?)`/g, '<code class="bg-slate-800 text-cyan-400 px-1 rounded text-xs font-mono">$1</code>')
        .replace(/\[(\d+ marks?)\]/gi, '<span class="text-amber-400 font-semibold">[$1]</span>');
      elements.push(<p key={i} className="text-slate-300 text-sm mb-1 leading-relaxed" dangerouslySetInnerHTML={{ __html: formatted }} />);
    }
    i++;
  }

  return <>{elements}</>;
}
