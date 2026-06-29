// Universal AI client — supports Google Gemini, Anthropic Claude, and Antigravity proxy.
// Priority order: GEMINI_API_KEY → ANTIGRAVITY_API_KEY → ANTHROPIC_API_KEY

const ANTHROPIC_BASE_URL = "https://api.anthropic.com/v1/messages";
const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

// ─── Google Gemini 2.5 ────────────────────────────────────────────────────────
async function callGemini(
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY!;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const response = await fetch(
    `${GEMINI_BASE_URL}/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          { role: "user", parts: [{ text: userPrompt }] },
        ],
        generationConfig: {
          maxOutputTokens: maxTokens,
          temperature: 0.7,
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${error}`);
  }

  const data = await response.json();

  // Handle safety blocks or empty responses
  if (!data.candidates || data.candidates.length === 0) {
    throw new Error("Gemini returned no candidates. Prompt may have been blocked.");
  }

  return data.candidates[0].content.parts[0].text as string;
}

// ─── Anthropic / Antigravity ──────────────────────────────────────────────────
async function callAnthropic(
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number
): Promise<string> {
  const apiKey =
    process.env.ANTIGRAVITY_API_KEY || process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error(
      "No API key found. Set GEMINI_API_KEY, ANTIGRAVITY_API_KEY, or ANTHROPIC_API_KEY in .env.local"
    );
  }

  const isAntigravity = !!process.env.ANTIGRAVITY_API_KEY;
  const baseUrl = process.env.ANTIGRAVITY_BASE_URL || ANTHROPIC_BASE_URL;

  const response = await fetch(baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      ...(isAntigravity ? { "x-antigravity-client": "auto-ta" } : {}),
    },
    body: JSON.stringify({
      model: process.env.CLAUDE_MODEL || "claude-sonnet-4-6",
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(
      `${isAntigravity ? "Antigravity" : "Claude"} API error ${response.status}: ${error}`
    );
  }

  const data = await response.json();
  return data.content[0].text as string;
}

// ─── Public entry point ───────────────────────────────────────────────────────
export async function callClaude(
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number = 2000
): Promise<string> {
  if (process.env.GEMINI_API_KEY) {
    return callGemini(systemPrompt, userPrompt, maxTokens);
  }
  return callAnthropic(systemPrompt, userPrompt, maxTokens);
}
