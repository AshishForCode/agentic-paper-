"use client";

import React, { useState } from "react";

interface ExamOutputProps {
  exam: string;
  topic: string;
  totalMarks: number;
  onReset: () => void;
}

export default function ExamOutput({ exam, topic, totalMarks, onReset }: ExamOutputProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(exam);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([exam], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${topic.replace(/\s+/g, "_")}_exam.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${topic} — University Exam</title>
          <style>
            body { font-family: 'Georgia', serif; max-width: 800px; margin: 40px auto; color: #111; line-height: 1.6; }
            h1 { border-bottom: 2px solid #333; padding-bottom: 8px; }
            h2 { color: #1a365d; margin-top: 32px; }
            h3 { color: #2d3748; }
            code { background: #f7f7f7; padding: 2px 6px; border-radius: 3px; font-family: monospace; }
            pre { background: #f7f7f7; padding: 16px; border-radius: 6px; overflow-x: auto; }
            pre code { background: none; padding: 0; }
            hr { border: 1px solid #e2e8f0; margin: 32px 0; }
            @media print { body { margin: 20px; } }
          </style>
        </head>
        <body>
          ${markdownToHtml(exam)}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-emerald-400 text-xs font-bold uppercase tracking-wider">Exam Approved & Finalized</span>
          </div>
          <h2 className="text-white font-bold text-lg">{topic}</h2>
          <p className="text-slate-400 text-sm">{totalMarks} marks · University Examination Paper</p>
        </div>
        <button
          onClick={onReset}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm transition-all"
        >
          ↩ New Exam
        </button>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={handleCopy}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            copied ? "bg-emerald-700 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-300"
          }`}
        >
          {copied ? "✓ Copied!" : "📋 Copy Markdown"}
        </button>
        <button
          onClick={handleDownload}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition-all"
        >
          ⬇ Download .md
        </button>
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-900 hover:bg-cyan-800 text-cyan-300 rounded-xl text-sm font-medium transition-all"
        >
          🖨 Print / PDF
        </button>
      </div>

      {/* Exam content */}
      <div className="flex-1 overflow-auto bg-slate-950 rounded-xl border border-emerald-900/40 p-6 min-h-0"
        style={{ boxShadow: "0 0 30px rgba(16,185,129,0.08)" }}>
        <ExamRenderer markdown={exam} />
      </div>
    </div>
  );
}

function markdownToHtml(md: string): string {
  return md
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^---$/gm, "<hr>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/```[\w]*\n([\s\S]*?)```/g, "<pre><code>$1</code></pre>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/^(?!<[hpuliro])(.+)$/gm, "<p>$1</p>");
}

function ExamRenderer({ markdown }: { markdown: string }) {
  const lines = markdown.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;
  let inCodeBlock = false;
  let codeLines: string[] = [];

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("```")) {
      if (inCodeBlock) {
        inCodeBlock = false;
        elements.push(
          <pre key={`code-${i}`} className="bg-slate-900 border border-slate-700/50 rounded-xl p-4 my-3 overflow-x-auto">
            <code className="text-cyan-300 text-sm font-mono leading-relaxed">{codeLines.join("\n")}</code>
          </pre>
        );
        codeLines = [];
      } else {
        inCodeBlock = true;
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
      elements.push(
        <div key={i} className="mb-6 pb-4 border-b border-slate-700">
          <h1 className="text-2xl font-bold text-white">{line.slice(2)}</h1>
        </div>
      );
    } else if (line.startsWith("## ")) {
      elements.push(<h2 key={i} className="text-xl font-bold text-cyan-300 mt-8 mb-3">{line.slice(3)}</h2>);
    } else if (line.startsWith("### ")) {
      elements.push(<h3 key={i} className="text-base font-semibold text-teal-300 mt-4 mb-2">{line.slice(4)}</h3>);
    } else if (line === "---") {
      elements.push(<hr key={i} className="border-slate-700 my-6" />);
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      elements.push(<li key={i} className="text-slate-300 text-sm ml-6 list-disc mb-1">{line.slice(2)}</li>);
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-2" />);
    } else {
      const formatted = line
        .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
        .replace(/`(.+?)`/g, '<code class="bg-slate-800 text-cyan-400 px-1.5 py-0.5 rounded text-xs font-mono">$1</code>')
        .replace(/\[(\d+\s*marks?)\]/gi, '<span class="inline-block bg-amber-900/50 text-amber-400 text-xs font-bold px-2 py-0.5 rounded border border-amber-700/50 ml-1">[$1]</span>');
      elements.push(
        <p key={i} className="text-slate-300 text-sm leading-relaxed mb-1.5" dangerouslySetInnerHTML={{ __html: formatted }} />
      );
    }
    i++;
  }

  return <div className="space-y-0.5">{elements}</div>;
}
