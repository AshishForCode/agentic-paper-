import { NextRequest, NextResponse } from "next/server";
import { callClaude } from "@/lib/claude";
import { MANAGER_SYSTEM_PROMPT, buildManagerPrompt } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  try {
    const { topic, totalMarks, feedback } = await req.json();

    const userPrompt = buildManagerPrompt(topic, totalMarks, feedback);
    const raw = await callClaude(MANAGER_SYSTEM_PROMPT, userPrompt, 1000);

    // Extract JSON from the response
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Manager returned invalid JSON: " + raw);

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
