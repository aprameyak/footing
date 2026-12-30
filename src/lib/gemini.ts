import { createLLMBalancer } from "@aprameyakannan/llm-load-balancer";

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function generateIssueDraft(input: {
  owner: string;
  name: string;
  why: string;
  urgency: number;
  critical: boolean;
}): Promise<{ title: string; body: string }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY missing");
  }

  const prompt = [
    "Return JSON only: {\"title\":\"...\",\"body\":\"...\"}",
    "title max 72 chars. body short markdown.",
    `repo ${input.owner}/${input.name}`,
    `why ${input.why}`,
    `urgency ${input.urgency}`,
    `critical ${input.critical}`,
  ].join("\n");

  const llm = createLLMBalancer({
    strategy: "failover",
    providers: [{ name: "gemini", apiKey: key, model: "gemini-3.8-flash" }],
  });

  const response = await llm.request({ prompt, temperature: 0.2 });

  const jsonMatch = response.content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Gemini returned no JSON");
  }

  const parsed = JSON.parse(jsonMatch[0]) as { title?: string; body?: string };
  const title = (parsed.title ?? "").trim().slice(0, 72);
  const body = (parsed.body ?? "").trim();
  if (!title || !body) {
    throw new Error("Gemini draft incomplete");
  }
  return { title, body };
}
