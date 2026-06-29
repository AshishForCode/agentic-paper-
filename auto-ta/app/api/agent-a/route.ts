import { NextRequest, NextResponse } from "next/server";
import { callClaude } from "@/lib/claude";
import { tavilySearch, formatTavilyContext } from "@/lib/tavily";
import { AGENT_A_SYSTEM_PROMPT, buildAgentAPrompt } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  try {
    const { topic, task, marks } = await req.json();

    // Tavily search for theory content
    const searchQuery = `${topic} machine learning theory university exam questions definitions`;
    const searchResult = await tavilySearch(searchQuery);
    const context = formatTavilyContext(searchResult);

    // Claude generates theory questions
    const userPrompt = buildAgentAPrompt(task, context, marks);
    const output = await callClaude(AGENT_A_SYSTEM_PROMPT, userPrompt, 2000);

    return NextResponse.json({ output, searchQuery });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Agent A failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
