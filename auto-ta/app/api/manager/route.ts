import { NextRequest, NextResponse } from "next/server";
import { callClaude } from "@/lib/claude";
import { MANAGER_SYSTEM_PROMPT, buildManagerPrompt } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  try {
    const { topic, totalMarks, feedback } = await req.json();

    const userPrompt = buildManagerPrompt(topic, totalMarks, feedback);
    const raw = await callClaude(MANAGER_SYSTEM_PROMPT, userPrompt, 2048);

    // Strip markdown code fences that Gemini sometimes wraps around JSON
    const stripped = raw
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    // Extract the JSON object (handles any leading/trailing text)
    const jsonMatch = stripped.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Manager returned invalid JSON: " + raw.slice(0, 300));
    }

    const routing = JSON.parse(jsonMatch[0]);

    // Validate marks sum
    const sum = (routing.marksA || 0) + (routing.marksB || 0) + (routing.marksC || 0);
    if (sum !== totalMarks) {
      // Proportionally adjust
      const ratio = totalMarks / sum;
      routing.marksA = Math.round(routing.marksA * ratio);
      routing.marksB = Math.round(routing.marksB * ratio);
      routing.marksC = totalMarks - routing.marksA - routing.marksB;
    }

    return NextResponse.json({ routing });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Manager agent failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
