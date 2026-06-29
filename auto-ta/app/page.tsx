"use client";

import React, { useState, useReducer, useCallback } from "react";
import WorkflowDiagram, { WorkflowState } from "@/components/WorkflowDiagram";
import AgentCard, { AgentStatus } from "@/components/AgentCard";
import CheckpointPanel from "@/components/CheckpointPanel";
import ExamOutput from "@/components/ExamOutput";

// ─── State Machine Types ──────────────────────────────────────────────
type AgentStatuses = { A: AgentStatus; B: AgentStatus; C: AgentStatus; editor: AgentStatus };
type AgentProgress = { A: number; B: number; C: number; editor: number };
type AgentPreviews = { A: string; B: string; C: string };
type AgentTasks = { A: string; B: string; C: string };
type AgentSearchQueries = { A?: string; B?: string; C?: string };

interface AppState {
  workflowState: WorkflowState;
  agentStatuses: AgentStatuses;
  agentProgress: AgentProgress;
  agentPreviews: AgentPreviews;
  agentTasks: AgentTasks;
  agentSearchQueries: AgentSearchQueries;
  draftExam: string;
  finalExam: string;
  iteration: number;
  error: string | null;
  routing: Record<string, unknown> | null;
  agentOutputs: { A: string; B: string; C: string } | null;
}

type Action =
  | { type: "START_RECEIVING" }
  | { type: "START_ROUTING" }
  | { type: "SET_ROUTING"; payload: { routing: Record<string, unknown>; tasks: AgentTasks } }
  | { type: "START_FANNING_OUT" }
  | { type: "UPDATE_AGENT_PROGRESS"; agent: "A" | "B" | "C"; progress: number }
  | { type: "AGENT_DONE"; agent: "A" | "B" | "C"; output: string; searchQuery?: string }
  | { type: "START_AGGREGATING" }
  | { type: "START_COMPILING" }
  | { type: "EDITOR_DONE"; draft: string }
  | { type: "CHECKPOINT" }
  | { type: "APPROVE" }
  | { type: "REVISE"; iteration: number }
  | { type: "DONE"; finalExam: string }
  | { type: "ERROR"; message: string }
  | { type: "RESET" };

const initialState: AppState = {
  workflowState: "IDLE",
  agentStatuses: { A: "idle", B: "idle", C: "idle", editor: "idle" },
  agentProgress: { A: 0, B: 0, C: 0, editor: 0 },
  agentPreviews: { A: "", B: "", C: "" },
  agentTasks: { A: "Waiting...", B: "Waiting...", C: "Waiting..." },
  agentSearchQueries: {},
  draftExam: "",
  finalExam: "",
  iteration: 0,
  error: null,
  routing: null,
  agentOutputs: null,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "START_RECEIVING":
      return { ...state, workflowState: "RECEIVING", error: null };
    case "START_ROUTING":
      return { ...state, workflowState: "ROUTING" };
    case "SET_ROUTING":
      return { ...state, routing: action.payload.routing, agentTasks: action.payload.tasks };
    case "START_FANNING_OUT":
      return {
        ...state,
        workflowState: "FANNING_OUT",
        agentStatuses: { A: "active", B: "active", C: "active", editor: "idle" },
        agentProgress: { A: 5, B: 5, C: 5, editor: 0 },
      };
    case "UPDATE_AGENT_PROGRESS":
      return {
        ...state,
        agentProgress: { ...state.agentProgress, [action.agent]: action.progress },
      };
    case "AGENT_DONE":
      return {
        ...state,
        agentStatuses: { ...state.agentStatuses, [action.agent]: "done" },
        agentProgress: { ...state.agentProgress, [action.agent]: 100 },
        agentPreviews: { ...state.agentPreviews, [action.agent]: action.output.slice(0, 200) },
        agentSearchQueries: { ...state.agentSearchQueries, [action.agent]: action.searchQuery },
        agentOutputs: {
          ...(state.agentOutputs || { A: "", B: "", C: "" }),
          [action.agent]: action.output,
        },
      };
    case "START_AGGREGATING":
      return { ...state, workflowState: "AGGREGATING" };
    case "START_COMPILING":
      return { ...state, workflowState: "COMPILING", agentStatuses: { ...state.agentStatuses, editor: "active" }, agentProgress: { ...state.agentProgress, editor: 50 } };
    case "EDITOR_DONE":
      return {
        ...state,
        draftExam: action.draft,
        agentStatuses: { ...state.agentStatuses, editor: "done" },
        agentProgress: { ...state.agentProgress, editor: 100 },
      };
    case "CHECKPOINT":
      return { ...state, workflowState: "CHECKPOINT" };
    case "APPROVE":
      return { ...state, workflowState: "APPROVED", finalExam: state.draftExam };
    case "REVISE":
      return {
        ...state,
        workflowState: "REVISING",
        iteration: action.iteration,
        agentStatuses: { A: "idle", B: "idle", C: "idle", editor: "idle" },
        agentProgress: { A: 0, B: 0, C: 0, editor: 0 },
        agentPreviews: { A: "", B: "", C: "" },
      };
    case "DONE":
      return { ...state, workflowState: "DONE", finalExam: action.finalExam };
    case "ERROR":
      return {
        ...state,
        workflowState: "IDLE",
        error: action.message,
        agentStatuses: { A: "error", B: "error", C: "error", editor: "error" },
      };
    case "RESET":
      return { ...initialState };
    default:
      return state;
  }
}

// ─── Subjects ────────────────────────────────────────────────────────
const SUBJECTS = [
  "Machine Learning", "Data Structures", "Algorithms", "Computer Networks",
  "Operating Systems", "Database Systems", "Deep Learning", "Statistics",
  "Linear Algebra", "Software Engineering", "Computer Vision", "NLP",
];

// ─── Main Page ────────────────────────────────────────────────────────
export default function AutoTAPage() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [topic, setTopic] = useState("Random Forests");
  const [totalMarks, setTotalMarks] = useState(50);
  const [subject, setSubject] = useState("Machine Learning");
  const [isLoading, setIsLoading] = useState(false);
  const [professorFeedback, setProfessorFeedback] = useState("");

  // Simulate agent progress animation
  const animateProgress = useCallback((agent: "A" | "B" | "C", targetProgress: number, startProgress = 5) => {
    let current = startProgress;
    const interval = setInterval(() => {
      current = Math.min(current + Math.random() * 15, targetProgress - 5);
      dispatch({ type: "UPDATE_AGENT_PROGRESS", agent, progress: Math.round(current) });
      if (current >= targetProgress - 5) clearInterval(interval);
    }, 600);
    return () => clearInterval(interval);
  }, []);

  const runPipeline = useCallback(async (feedback?: string) => {
    setIsLoading(true);
    const currentIteration = state.iteration + 1;

    try {
      dispatch({ type: "START_RECEIVING" });
      await delay(500);

      dispatch({ type: "START_ROUTING" });

      // ── Call Orchestrate Endpoint ──
      // We split calls so we can update UI state in between
      // Step 1: Manager
      const managerRes = await fetch("/api/manager", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, totalMarks, feedback }),
      });
      const managerData = await managerRes.json();
      if (managerData.error) throw new Error(managerData.error);

      const { routing } = managerData;
      dispatch({
        type: "SET_ROUTING",
        payload: {
          routing,
          tasks: {
            A: routing.taskForA,
            B: routing.taskForB,
            C: routing.taskForC,
          },
        },
      });

      // Step 2: Fan-out
      dispatch({ type: "START_FANNING_OUT" });

      // Start progress animations
      const stopA = animateProgress("A", 90);
      const stopB = animateProgress("B", 90);
      const stopC = animateProgress("C", 90);

      const [agentARes, agentBRes, agentCRes] = await Promise.all([
        fetch("/api/agent-a", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: routing.topic, task: routing.taskForA, marks: routing.marksA }),
        }),
        fetch("/api/agent-b", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: routing.topic, task: routing.taskForB, marks: routing.marksB }),
        }),
        fetch("/api/agent-c", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: routing.topic, task: routing.taskForC, marks: routing.marksC }),
        }),
      ]);

      stopA(); stopB(); stopC();

      const [dataA, dataB, dataC] = await Promise.all([
        agentARes.json(),
        agentBRes.json(),
        agentCRes.json(),
      ]);

      if (dataA.error) throw new Error("Agent A: " + dataA.error);
      if (dataB.error) throw new Error("Agent B: " + dataB.error);
      if (dataC.error) throw new Error("Agent C: " + dataC.error);

      dispatch({ type: "AGENT_DONE", agent: "A", output: dataA.output, searchQuery: dataA.searchQuery });
      dispatch({ type: "AGENT_DONE", agent: "B", output: dataB.output, searchQuery: dataB.searchQuery });
      dispatch({ type: "AGENT_DONE", agent: "C", output: dataC.output, searchQuery: dataC.searchQuery });

      // Step 3: Fan-in / Aggregating
      dispatch({ type: "START_AGGREGATING" });
      await delay(400);

      // Step 4: Compiling
      dispatch({ type: "START_COMPILING" });

      const editorRes = await fetch("/api/editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sectionA: dataA.output,
          sectionB: dataB.output,
          sectionC: dataC.output,
          topic: routing.topic,
          totalMarks,
        }),
      });
      const editorData = await editorRes.json();
      if (editorData.error) throw new Error("Editor: " + editorData.error);

      dispatch({ type: "EDITOR_DONE", draft: editorData.output });
      await delay(400);

      // Step 5: Checkpoint
      dispatch({ type: "CHECKPOINT" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Pipeline failed";
      dispatch({ type: "ERROR", message: msg });
    } finally {
      setIsLoading(false);
    }
  }, [topic, totalMarks, state.iteration, animateProgress]);

  const handleGenerate = () => {
    dispatch({ type: "RESET" });
    setTimeout(() => runPipeline(), 100);
  };

  const handleApprove = () => {
    dispatch({ type: "APPROVE" });
  };

  const handleReject = (feedback: string) => {
    setProfessorFeedback(feedback);
    dispatch({ type: "REVISE", iteration: state.iteration + 1 });
    setTimeout(() => runPipeline(feedback), 200);
  };

  const handleReset = () => {
    dispatch({ type: "RESET" });
    setProfessorFeedback("");
  };

  const isDone = state.workflowState === "APPROVED" || state.workflowState === "DONE";
  const isCheckpoint = state.workflowState === "CHECKPOINT";
  const isRunning = isLoading || ["RECEIVING", "ROUTING", "FANNING_OUT", "AGGREGATING", "COMPILING", "REVISING"].includes(state.workflowState);

  return (
    <div className="min-h-screen bg-[#020817] text-white" style={{ background: "radial-gradient(ellipse at 50% 0%, #0a1628 0%, #020817 60%)" }}>
      {/* ── Header ── */}
      <header className="border-b border-slate-800/60 backdrop-blur-sm sticky top-0 z-50" style={{ background: "rgba(2,8,23,0.9)" }}>
        <div className="max-w-screen-2xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-teal-400 flex items-center justify-center text-base shadow-lg shadow-cyan-900/50">
              🎓
            </div>
            <div>
              <h1 className="text-white font-bold text-base tracking-tight">Auto-TA</h1>
              <p className="text-slate-500 text-[10px] leading-none">Interactive Architecture Simulator</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 bg-slate-900 px-3 py-1.5 rounded-full border border-slate-800">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
              Multi-Agent Pipeline · claude-sonnet-4-6 · Tavily Search
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* ── Workflow Title ── */}
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-cyan-400 to-teal-300 bg-clip-text text-transparent">
            Multi-Agent Workflow Architecture
          </h2>
          <p className="text-slate-500 text-sm mt-1">Fan-out parallel execution · Human-in-the-Loop checkpoint · Iterative refinement</p>
        </div>

        {/* ── Workflow Diagram ── */}
        <div className="bg-slate-900/50 border border-slate-800/60 rounded-2xl p-4 backdrop-blur-sm">
          <WorkflowDiagram
            state={state.workflowState}
            agentStatuses={state.agentStatuses}
            agentProgress={state.agentProgress}
          />
        </div>

        {/* ── Main 3-Column Layout ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

          {/* LEFT: Professor Input Panel */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-slate-900/70 border border-slate-800/60 rounded-2xl p-5 backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-purple-400">👨‍🏫</span>
                <h3 className="text-white font-semibold text-sm">Professor Input</h3>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-slate-400 text-xs font-medium mb-1.5 block">Exam Topic</label>
                  <textarea
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    rows={3}
                    placeholder="e.g., Random Forests, Neural Networks, Sorting Algorithms..."
                    className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-xl p-3 resize-none focus:outline-none focus:ring-1 focus:ring-cyan-500 placeholder-slate-600"
                    disabled={isRunning}
                  />
                </div>

                <div>
                  <label className="text-slate-400 text-xs font-medium mb-1.5 block">Total Marks</label>
                  <input
                    type="number"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(Number(e.target.value))}
                    min={10}
                    max={200}
                    step={5}
                    className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    disabled={isRunning}
                  />
                </div>

                <div>
                  <label className="text-slate-400 text-xs font-medium mb-1.5 block">Subject (Optional)</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    disabled={isRunning}
                  >
                    {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={isRunning || !topic.trim()}
                  className="w-full py-3 rounded-xl font-bold text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: isRunning ? "#1e293b" : "linear-gradient(135deg, #0891b2, #0d9488)",
                    boxShadow: isRunning ? "none" : "0 0 20px rgba(8,145,178,0.3)",
                    color: "white",
                  }}
                >
                  {isRunning ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Generating...
                    </span>
                  ) : (
                    "🚀 Generate Exam"
                  )}
                </button>
              </div>

              {/* Error display */}
              {state.error && (
                <div className="mt-3 bg-red-950/50 border border-red-800/50 rounded-xl p-3">
                  <p className="text-red-400 text-xs font-medium">⚠ Pipeline Error</p>
                  <p className="text-red-300 text-xs mt-1 leading-relaxed">{state.error}</p>
                </div>
              )}
            </div>

            {/* Manager routing info */}
            {state.routing && (
              <div className="bg-slate-900/70 border border-slate-800/60 rounded-2xl p-4 backdrop-blur-sm">
                <p className="text-slate-500 text-[10px] uppercase tracking-wider mb-2 font-medium">Manager Routing</p>
                <div className="space-y-1.5">
                  {[
                    { label: "Agent A", marks: (state.routing as Record<string, number>).marksA, color: "text-cyan-400" },
                    { label: "Agent B", marks: (state.routing as Record<string, number>).marksB, color: "text-teal-400" },
                    { label: "Agent C", marks: (state.routing as Record<string, number>).marksC, color: "text-blue-400" },
                  ].map(({ label, marks, color }) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-slate-400 text-xs">{label}</span>
                      <span className={`text-xs font-bold ${color}`}>{marks} marks</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CENTER: Agent Cards */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-slate-400 text-xs font-medium uppercase tracking-wider px-1">Specialist Agents</h3>
            <AgentCard
              name="Agent A — Concept Writer"
              role="Theory, SAQs & MCQs"
              task={state.agentTasks.A}
              status={state.agentStatuses.A}
              progress={state.agentProgress.A}
              preview={state.agentPreviews.A}
              icon="✏️"
              searchQuery={state.agentSearchQueries.A}
            />
            <AgentCard
              name="Agent B — The Programmer"
              role="Python Coding Tasks"
              task={state.agentTasks.B}
              status={state.agentStatuses.B}
              progress={state.agentProgress.B}
              preview={state.agentPreviews.B}
              icon="💻"
              searchQuery={state.agentSearchQueries.B}
            />
            <AgentCard
              name="Agent C — The Mathematician"
              role="Numerical & Derivation Problems"
              task={state.agentTasks.C}
              status={state.agentStatuses.C}
              progress={state.agentProgress.C}
              preview={state.agentPreviews.C}
              icon="📐"
              searchQuery={state.agentSearchQueries.C}
            />
            <div className="pt-1">
              <AgentCard
                name="The Editor (Compiler)"
                role="FAN-IN · Format & Compile"
                task="Aggregates all agent outputs into a cohesive exam paper"
                status={state.agentStatuses.editor}
                progress={state.agentProgress.editor}
                preview={state.draftExam ? state.draftExam.slice(0, 200) : ""}
                icon="📝"
              />
            </div>
          </div>

          {/* RIGHT: Checkpoint / Output */}
          <div className="lg:col-span-4">
            {isDone ? (
              <div className="h-full min-h-[500px] flex flex-col">
                <ExamOutput
                  exam={state.finalExam}
                  topic={topic}
                  totalMarks={totalMarks}
                  onReset={handleReset}
                />
              </div>
            ) : isCheckpoint ? (
              <div className="h-full min-h-[500px] flex flex-col bg-slate-900/70 border border-amber-900/30 rounded-2xl p-4 backdrop-blur-sm" style={{ boxShadow: "0 0 30px rgba(245,158,11,0.08)" }}>
                <CheckpointPanel
                  draft={state.draftExam}
                  iteration={state.iteration + 1}
                  maxIterations={5}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  isLoading={isLoading}
                />
              </div>
            ) : (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-slate-900/40 border border-slate-800/40 rounded-2xl p-6">
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-3xl mx-auto">
                    {state.workflowState === "IDLE" ? "⏸" : "⚡"}
                  </div>
                  <div>
                    <p className="text-slate-400 font-medium text-sm">
                      {state.workflowState === "IDLE"
                        ? "Ready to generate"
                        : `Pipeline running — ${state.workflowState.replace("_", " ")}`}
                    </p>
                    <p className="text-slate-600 text-xs mt-1">
                      {state.workflowState === "IDLE"
                        ? "Enter a topic and click Generate Exam"
                        : "Exam will appear here after the Editor compiles it"}
                    </p>
                  </div>
                  {isRunning && (
                    <div className="flex justify-center gap-1.5">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function delay(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}
