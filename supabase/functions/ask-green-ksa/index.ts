// Green KSA - "ask-green-ksa" Edge Function (the website chatbot)
// 1. Checks the input (length, override attempts, scope).
// 2. Retrieves passages from the curated knowledge base.
// 3. Answers with Claude when ANTHROPIC_API_KEY is set, otherwise in
//    retrieval-only mode from the passages themselves.
// 4. Validates the answer and attaches source links from the knowledge base.
// It has no database access, no web browsing and cannot change anything.
import {
  buildPrompt, extractiveAnswer, MAX_QUESTION_LENGTH, NOT_FOUND, plan, sourcesFor, validateModelOutput,
} from "./chat-logic.ts";

const DEFAULT_ORIGINS = "http://localhost:8000,http://127.0.0.1:8000,https://green-ksa.vercel.app";
const ALLOWED_ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? DEFAULT_ORIGINS).split(",").map((o) => o.trim());
const MODEL = Deno.env.get("ANTHROPIC_MODEL") ?? "claude-haiku-5-5";

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function reply(req: Request, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
}

async function askClaude(apiKey: string, system: string, user: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: 300, temperature: 0, system, messages: [{ role: "user", content: user }] }),
    });
    if (!res.ok) throw new Error("AI provider returned " + res.status);
    const data = await res.json();
    return (data.content ?? []).map((c: { text?: string }) => c.text ?? "").join("");
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return reply(req, 405, { error: "Method not allowed" });

  let message = "";
  try {
    const body = await req.json();
    message = typeof body.message === "string" ? body.message.trim() : "";
  } catch {
    return reply(req, 400, { error: "Invalid request." });
  }
  if (!message) return reply(req, 400, { error: "Please type a question." });
  if (message.length > MAX_QUESTION_LENGTH) {
    return reply(req, 400, { error: `Please keep your question under ${MAX_QUESTION_LENGTH} characters.` });
  }

  // Scope is decided here, before any AI call.
  const decision = plan(message);
  if (decision.kind !== "answer") {
    return reply(req, 200, { answer: decision.reply, sources: [], type: decision.kind });
  }

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  let result: { answer: string; sourceIds: string[] } | null;
  let mode = "retrieval";

  if (apiKey) {
    mode = "ai";
    const { system, user } = buildPrompt(decision.question, decision.passages);
    try {
      const raw = await askClaude(apiKey, system, user);
      result = validateModelOutput(raw, decision.passages);
    } catch (_err) {
      return reply(req, 503, { error: "Ask Green KSA is unavailable right now. Please try again later." });
    }
  } else {
    result = extractiveAnswer(decision.passages);
  }

  if (!result) return reply(req, 200, { answer: NOT_FOUND, sources: [], type: "not_found" });

  const sources = sourcesFor(result.sourceIds, decision.passages);
  if (sources.length === 0) return reply(req, 200, { answer: NOT_FOUND, sources: [], type: "not_found" });

  let answer = result.answer;
  if (decision.skippedPart) answer += " (I only answered the part of your message about Green KSA.)";
  return reply(req, 200, { answer, sources, type: "answer", mode });
});
