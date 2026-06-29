import { NextRequest, NextResponse } from "next/server";
import { callClaude } from "@/lib/claude";
import { tavilySearch, formatTavilyContext } from "@/lib/tavily";
import { AGENT_B_SYSTEM_PROMPT, buildAgentBPrompt } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  try {
    const { topic, task, marks } = await req.json();

    // Tavily search for code examples
    const searchQuery = `${topic} Python sklearn exam coding problems examples`;
    const searchResult = await tavilySearch(searchQuery);
    const context = formatTavilyContext(searchResult);

    // Claude generates coding tasks
    const userPrompt = buildAgentBPrompt(task, context, marks);
    const output = await callClaude(AGENT_B_SYSTEM_PROMPT, userPrompt, 2000);

    return NextResponse.json({ output, searchQuery });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Agent B failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
