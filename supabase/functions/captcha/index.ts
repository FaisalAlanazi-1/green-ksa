// Green KSA - "captcha" Edge Function
// Creates a random 6-character CAPTCHA, stores only its hash in the database,
// and returns the challenge id plus a distorted SVG image of the code.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const DEFAULT_ORIGINS = "http://localhost:8000,http://127.0.0.1:8000,https://green-ksa.vercel.app";
const ALLOWED_ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? DEFAULT_ORIGINS).split(",").map((o) => o.trim());
// Also allow the project's Vercel production and preview domains.
const ORIGIN_PATTERN = new RegExp(Deno.env.get("ALLOWED_ORIGIN_PATTERN") ?? "^https://green-ksa(-[a-z0-9-]+)?\\.vercel\\.app$|^https://green-[a-z0-9]+-faisal3-4cb3\\.vercel\\.app$");

function isAllowedOrigin(origin: string): boolean {
  return ALLOWED_ORIGINS.includes(origin) || ORIGIN_PATTERN.test(origin);
}

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomInt(max: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

function makeSvg(code: string): string {
  const width = 210, height = 64;
  let parts = "";
  for (let i = 0; i < 5; i++) { // noise lines
    parts += `<line x1="${randomInt(width)}" y1="${randomInt(height)}" x2="${randomInt(width)}" y2="${randomInt(height)}" stroke="#7aa874" stroke-width="1.4" opacity="0.7"/>`;
  }
  code.split("").forEach((ch, i) => {
    const x = 18 + i * 31 + randomInt(6);
    const y = 42 + randomInt(10) - 5;
    const rotate = randomInt(36) - 18;
    parts += `<text x="${x}" y="${y}" transform="rotate(${rotate} ${x} ${y})" font-family="Courier New, monospace" font-size="32" font-weight="700" fill="#14532d">${ch}</text>`;
  });
  for (let i = 0; i < 25; i++) { // noise dots
    parts += `<circle cx="${randomInt(width)}" cy="${randomInt(height)}" r="1.4" fill="#14532d" opacity="0.35"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" rx="8" fill="#eef5e9"/>${parts}</svg>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...cors(req), "Content-Type": "application/json" } });
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  let code = "";
  for (let i = 0; i < 6; i++) code += CHARS[randomInt(CHARS.length)];
  const id = crypto.randomUUID();
  const answerHash = await sha256(id + ":" + code);

  const { error } = await admin.from("captcha_challenges").insert({ id, answer_hash: answerHash });
  if (error) {
    return new Response(JSON.stringify({ error: "Could not create a CAPTCHA. Please try again." }), { status: 500, headers: { ...cors(req), "Content-Type": "application/json" } });
  }
  // Housekeeping: remove challenges that expired more than a day ago.
  await admin.from("captcha_challenges").delete().lt("expires_at", new Date(Date.now() - 86400000).toISOString());

  return new Response(JSON.stringify({ id, svg: makeSvg(code) }), { headers: { ...cors(req), "Content-Type": "application/json", "Cache-Control": "no-store" } });
});
