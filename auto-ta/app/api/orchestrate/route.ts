import { NextRequest, NextResponse } from "next/server";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

export interface AgentStatus {
  status: "idle" | "active" | "done" | "error";
  progress: number;
  preview: string;
  task: string;
  searchQuery?: string;
}

export interface OrchestrationResult {
  routing: {
    topic: string;
    totalMarks: number;
    taskForA: string;
    taskForB: string;
    taskForC: string;
    marksA: number;
    marksB: number;
    marksC: number;
  };
  agentOutputs: {
    A: string;
    B: string;
    C: string;
  };
  compiledExam: string;
  iteration: number;
}

export async function POST(req: NextRequest) {
  try {
    const { topic, totalMarks, feedback, iteration = 1 } = await req.json();

    // ── STEP 1: Manager Agent ──
    const managerRes = await fetch(`${BASE_URL}/api/manager`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, totalMarks, feedback }),
    });
    if (!managerRes.ok) throw new Error("Manager failed: " + await managerRes.text());
    const { routing } = await managerRes.json();

    // ── STEP 2: FAN-OUT — 3 parallel agents ──
    const [agentARes, agentBRes, agentCRes] = await Promise.all([
      fetch(`${BASE_URL}/api/agent-a`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: routing.topic, task: routing.taskForA, marks: routing.marksA }),
      }),
      fetch(`${BASE_URL}/api/agent-b`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: routing.topic, task: routing.taskForB, marks: routing.marksB }),
      }),
      fetch(`${BASE_URL}/api/agent-c`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: routing.topic, task: routing.taskForC, marks: routing.marksC }),
      }),
    ]);

    const [dataA, dataB, dataC] = await Promise.all([
      agentARes.json(),
      agentBRes.json(),
      agentCRes.json(),
    ]);

    if (dataA.error) throw new Error("Agent A error: " + dataA.error);
    if (dataB.error) throw new Error("Agent B error: " + dataB.error);
    if (dataC.error) throw new Error("Agent C error: " + dataC.error);

    const agentOutputs = {
      A: dataA.output,
      B: dataB.output,
      C: dataC.output,
    };

    // ── STEP 3: FAN-IN — Editor Agent ──
    const editorRes = await fetch(`${BASE_URL}/api/editor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sectionA: agentOutputs.A,
        sectionB: agentOutputs.B,
        sectionC: agentOutputs.C,
        topic: routing.topic,
        totalMarks,
      }),
    });
    if (!editorRes.ok) throw new Error("Editor failed: " + await editorRes.text());
    const { output: compiledExam } = await editorRes.json();

    const result: OrchestrationResult = {
      routing,
      agentOutputs,
      compiledExam,
      iteration,
    };

    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Orchestration failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
