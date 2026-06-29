"use client";

import React from "react";

export type WorkflowState =
  | "IDLE"
  | "RECEIVING"
  | "ROUTING"
  | "FANNING_OUT"
  | "AGGREGATING"
  | "COMPILING"
  | "CHECKPOINT"
  | "REVISING"
  | "APPROVED"
  | "DONE";

export type AgentNodeStatus = "idle" | "active" | "done" | "error";

interface WorkflowDiagramProps {
  state: WorkflowState;
  agentStatuses: { A: AgentNodeStatus; B: AgentNodeStatus; C: AgentNodeStatus; editor: AgentNodeStatus };
  agentProgress: { A: number; B: number; C: number; editor: number };
}

function NodeBox({
  label,
  sublabel,
  status,
  active,
  x,
  y,
  width = 120,
  height = 52,
}: {
  label: string;
  sublabel?: string;
  status?: AgentNodeStatus | "checkpoint" | "professor";
  active?: boolean;
  x: number;
  y: number;
  width?: number;
  height?: number;
}) {
  const colors: Record<string, { border: string; glow: string; text: string; bg: string }> = {
    idle: { border: "#334155", glow: "none", text: "#94a3b8", bg: "#0f172a" },
    active: { border: "#06b6d4", glow: "0 0 16px #06b6d466", text: "#22d3ee", bg: "#0c1a2e" },
    done: { border: "#10b981", glow: "0 0 14px #10b98144", text: "#34d399", bg: "#052e16" },
    error: { border: "#ef4444", glow: "0 0 12px #ef444444", text: "#f87171", bg: "#1c0a0a" },
    checkpoint: { border: "#f59e0b", glow: "0 0 20px #f59e0b66", text: "#fbbf24", bg: "#1c1200" },
    professor: { border: "#8b5cf6", glow: "0 0 14px #8b5cf644", text: "#a78bfa", bg: "#13001c" },
  };
  const c = colors[status || (active ? "active" : "idle")];

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={10}
        fill={c.bg}
        stroke={c.border}
        strokeWidth={1.5}
        style={{ filter: c.glow !== "none" ? `drop-shadow(${c.glow})` : undefined }}
      />
      <text x={x + width / 2} y={y + (sublabel ? height / 2 - 5 : height / 2 + 5)} textAnchor="middle" fill={c.text} fontSize={11} fontWeight="600" fontFamily="monospace">
        {label}
      </text>
      {sublabel && (
        <text x={x + width / 2} y={y + height / 2 + 10} textAnchor="middle" fill="#475569" fontSize={9} fontFamily="monospace">
          {sublabel}
        </text>
      )}
    </g>
  );
}

function AnimatedArrow({ x1, y1, x2, y2, active, label }: { x1: number; y1: number; x2: number; y2: number; active: boolean; label?: string }) {
  const mid = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  return (
    <g>
      <defs>
        <marker id={`arrow-${x1}-${y1}`} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L0,6 L8,3 z" fill={active ? "#06b6d4" : "#334155"} />
        </marker>
      </defs>
      <line
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={active ? "#06b6d4" : "#334155"}
        strokeWidth={active ? 2 : 1}
        strokeDasharray={active ? "6 3" : "0"}
        markerEnd={`url(#arrow-${x1}-${y1})`}
        className={active ? "animate-dash" : ""}
        style={active ? { animation: "dash 1.2s linear infinite" } : {}}
      />
      {label && (
        <text x={mid.x} y={mid.y - 6} textAnchor="middle" fill={active ? "#06b6d4" : "#334155"} fontSize={8} fontFamily="monospace" fontWeight="700">
          {label}
        </text>
      )}
    </g>
  );
}

export default function WorkflowDiagram({ state, agentStatuses, agentProgress }: WorkflowDiagramProps) {
  const isActive = (reqState: WorkflowState | WorkflowState[]) => {
    if (Array.isArray(reqState)) return reqState.includes(state);
    return state === reqState;
  };

  const inputActive = isActive(["RECEIVING", "ROUTING", "FANNING_OUT", "AGGREGATING", "COMPILING", "CHECKPOINT", "REVISING", "APPROVED", "DONE"]);
  const managerActive = isActive(["ROUTING", "FANNING_OUT"]);
  const fanOutActive = isActive("FANNING_OUT");
  const fanInActive = isActive(["AGGREGATING", "COMPILING"]);
  const editorActive = isActive("COMPILING");
  const checkpointActive = isActive("CHECKPOINT");
  const professorActive = isActive(["CHECKPOINT", "REVISING", "APPROVED"]);
  const arrowToManager = isActive(["ROUTING", "FANNING_OUT", "AGGREGATING", "COMPILING", "CHECKPOINT", "DONE"]);
  const arrowManagerToAgents = isActive(["FANNING_OUT", "AGGREGATING", "COMPILING", "CHECKPOINT", "DONE"]);
  const arrowAgentsToEditor = isActive(["AGGREGATING", "COMPILING", "CHECKPOINT", "DONE"]);
  const arrowEditorToCheckpoint = isActive(["CHECKPOINT", "REVISING", "APPROVED", "DONE"]);
  const arrowCheckpointToProfessor = isActive(["CHECKPOINT", "APPROVED", "DONE"]);
  const arrowFeedbackToManager = isActive("REVISING");

  return (
    <div className="w-full overflow-x-auto">
      <style>{`
        @keyframes dash { to { stroke-dashoffset: -18; } }
        @keyframes pulse-glow { 0%,100% { opacity:0.6; } 50% { opacity:1; } }
      `}</style>
      <svg viewBox="0 0 860 320" className="w-full min-w-[700px]" xmlns="http://www.w3.org/2000/svg">
        {/* Background grid */}
        <defs>
          <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1e293b" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="860" height="320" fill="url(#grid)" rx="16" />

        {/* ── Professor Input ── */}
        <NodeBox label="Professor" sublabel="Input" status="professor" active={inputActive} x={10} y={134} width={100} height={52} />

        {/* Arrow: Input → Manager */}
        <AnimatedArrow x1={110} y1={160} x2={190} y2={160} active={arrowToManager} />

        {/* ── Manager Agent ── */}
        <NodeBox label="Manager" sublabel="Router Agent" status={managerActive ? "active" : isActive(["AGGREGATING","COMPILING","CHECKPOINT","DONE"]) ? "done" : "idle"} x={190} y={134} width={110} height={52} />

        {/* FAN-OUT labels */}
        <text x={330} y={80} textAnchor="middle" fill="#06b6d4" fontSize={9} fontWeight="700" fontFamily="monospace">FAN-OUT</text>
        <text x={330} y={92} textAnchor="middle" fill="#0891b2" fontSize={8} fontFamily="monospace">(Parallel Execution)</text>

        {/* Arrow: Manager → Agent A */}
        <AnimatedArrow x1={300} y1={155} x2={360} y2={90} active={arrowManagerToAgents} label="" />
        {/* Arrow: Manager → Agent B */}
        <AnimatedArrow x1={300} y1={160} x2={360} y2={160} active={arrowManagerToAgents} />
        {/* Arrow: Manager → Agent C */}
        <AnimatedArrow x1={300} y1={165} x2={360} y2={230} active={arrowManagerToAgents} label="" />

        {/* ── Agent A ── */}
        <NodeBox label="Agent A" sublabel="Concept Writer" status={agentStatuses.A} x={360} y={64} width={120} height={52} />
        <text x={420} y={60} textAnchor="middle" fill={agentStatuses.A === "active" ? "#06b6d4" : "#334155"} fontSize={9} fontFamily="monospace">
          {agentProgress.A > 0 ? `${agentProgress.A}%` : ""}
        </text>

        {/* ── Agent B ── */}
        <NodeBox label="Agent B" sublabel="Programmer" status={agentStatuses.B} x={360} y={134} width={120} height={52} />

        {/* ── Agent C ── */}
        <NodeBox label="Agent C" sublabel="Mathematician" status={agentStatuses.C} x={360} y={204} width={120} height={52} />

        {/* FAN-IN label */}
        <text x={545} y={80} textAnchor="middle" fill="#06b6d4" fontSize={9} fontWeight="700" fontFamily="monospace">FAN-IN</text>
        <text x={545} y={92} textAnchor="middle" fill="#0891b2" fontSize={8} fontFamily="monospace">(Aggregation)</text>

        {/* Arrow: Agent A → Editor */}
        <AnimatedArrow x1={480} y1={90} x2={560} y2={150} active={arrowAgentsToEditor} label="" />
        {/* Arrow: Agent B → Editor */}
        <AnimatedArrow x1={480} y1={160} x2={560} y2={160} active={arrowAgentsToEditor} />
        {/* Arrow: Agent C → Editor */}
        <AnimatedArrow x1={480} y1={230} x2={560} y2={170} active={arrowAgentsToEditor} label="" />

        {/* ── Editor Agent ── */}
        <NodeBox label="The Editor" sublabel="Compiler Agent" status={agentStatuses.editor} x={560} y={134} width={120} height={52} />

        {/* Arrow: Editor → Checkpoint */}
        <AnimatedArrow x1={680} y1={160} x2={720} y2={160} active={arrowEditorToCheckpoint} />

        {/* ── Checkpoint ── */}
        <NodeBox label="Checkpoint" sublabel="HITL Review" status="checkpoint" active={checkpointActive} x={720} y={134} width={110} height={52} />

        {/* Arrow: Checkpoint → Prof Feedback */}
        <AnimatedArrow x1={775} y1={134} x2={775} y2={100} active={arrowCheckpointToProfessor} />
        <AnimatedArrow x1={775} y1={100} x2={830} y2={100} active={arrowCheckpointToProfessor} />

        {/* ── Professor Feedback UI ── */}
        <NodeBox label="Prof. Feedback" sublabel="Approve / Revise" status="professor" active={professorActive} x={755} y={70} width={100} height={42} />

        {/* Feedback loop back to manager */}
        {arrowFeedbackToManager && (
          <>
            <path d="M 805 70 Q 805 30 245 30 Q 245 134 245 134" fill="none" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="5 3" markerEnd="url(#arrow-fb)" style={{ animation: "dash 1.2s linear infinite" }} />
            <text x={500} y={24} textAnchor="middle" fill="#f59e0b" fontSize={8} fontFamily="monospace" fontWeight="700">Iterative Feedback Loop</text>
            <defs>
              <marker id="arrow-fb" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="#f59e0b" />
              </marker>
            </defs>
          </>
        )}

        {/* State label at bottom */}
        <rect x={10} y={284} width={840} height={22} rx={6} fill="#0f172a" stroke="#1e293b" strokeWidth={1} />
        <text x={420} y={299} textAnchor="middle" fill="#06b6d4" fontSize={10} fontFamily="monospace" fontWeight="700">
          STATE: {state}
        </text>
      </svg>
    </div>
  );
}
