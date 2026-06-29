import { NextRequest, NextResponse } from "next/server";
import { callClaude } from "@/lib/claude";
import { EDITOR_SYSTEM_PROMPT, buildEditorPrompt } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  try {
    const { sectionA, sectionB, sectionC, topic, totalMarks } = await req.json();

    const userPrompt = buildEditorPrompt(sectionA, sectionB, sectionC, topic, totalMarks);
    const output = await callClaude(EDITOR_SYSTEM_PROMPT, userPrompt, 4000);

    return NextResponse.json({ output });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Editor agent failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
