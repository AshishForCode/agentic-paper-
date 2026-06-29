import { NextRequest, NextResponse } from "next/server";
import { callClaude } from "@/lib/claude";
import { tavilySearch, formatTavilyContext } from "@/lib/tavily";
import { AGENT_C_SYSTEM_PROMPT, buildAgentCPrompt } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  try {
    const { topic, task, marks } = await req.json();

    // Tavily search for mathematical content
    const searchQuery = `${topic} Gini impurity entropy mathematical problems formulas derivation`;
    const searchResult = await tavilySearch(searchQuery);
    const context = formatTavilyContext(searchResult);

    // Claude generates math problems
    const userPrompt = buildAgentCPrompt(task, context, marks);
    const output = await callClaude(AGENT_C_SYSTEM_PROMPT, userPrompt, 2000);

    return NextResponse.json({ output, searchQuery });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Agent C failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
