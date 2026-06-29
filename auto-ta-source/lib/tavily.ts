// Reusable Tavily search client

export interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

export interface TavilyResponse {
  answer: string;
  results: TavilyResult[];
}

export async function tavilySearch(query: string): Promise<TavilyResponse> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error("TAVILY_API_KEY is not set");

  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: "advanced",
      max_results: 5,
      include_answer: true,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Tavily API error ${response.status}: ${error}`);
  }

  const data = await response.json();
  return {
    answer: data.answer ?? "",
    results: data.results ?? [],
  };
}

export function formatTavilyContext(res: TavilyResponse): string {
  const snippets = res.results
    .map((r, i) => `[Source ${i + 1}] ${r.title}\n${r.content}`)
    .join("\n\n");
  return `SEARCH SUMMARY:\n${res.answer}\n\nSOURCE EXCERPTS:\n${snippets}`;
}
