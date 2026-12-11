// Green KSA - "login" Edge Function
// Lets a user sign in with their username OR their email address.
// 1. Finds the account (the email is looked up on the server, so e-mail
//    addresses are never exposed to the browser).
// 2. If there is no such account, tells the user to register first.
// 3. Checks the password with Supabase Auth and returns the session tokens.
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

function reply(req: Request, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return reply(req, 405, { ok: false, error: "Method not allowed" });

  let identifier = "";
  let password = "";
  try {
    const body = await req.json();
    identifier = typeof body.identifier === "string" ? body.identifier.trim().toLowerCase() : "";
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return reply(req, 400, { ok: false, error: "Invalid request." });
  }
  if (!identifier || !password || identifier.length > 254 || password.length > 72) {
    return reply(req, 400, { ok: false, error: "Please enter your username or email and your password." });
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // ---- 1. Find the account ----
  let userId = "";
  let username = "";
  if (identifier.includes("@")) {
    // Email: a database function (service role only) finds the account id.
    const { data } = await admin.rpc("user_id_for_email", { p_email: identifier });
    if (typeof data === "string") userId = data;
  } else {
    const { data } = await admin.from("profiles").select("id, username").eq("username", identifier).maybeSingle();
    if (data) userId = data.id;
  }
  if (userId) {
    const { data } = await admin.from("profiles").select("username").eq("id", userId).maybeSingle();
    username = data?.username ?? "";
  }
  if (!userId || !username) {
    return reply(req, 404, { ok: false, notRegistered: true, error: "No account was found. Please register first, then sign in again." });
  }
  const { data: authUser } = await admin.auth.admin.getUserById(userId);
  const email = authUser?.user?.email;
  if (!email) return reply(req, 404, { ok: false, notRegistered: true, error: "No account was found. Please register first." });

  // ---- 2. Check the password with Supabase Auth ----
  const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: signIn, error } = await anon.auth.signInWithPassword({ email, password });
  if (error || !signIn.session) {
    return reply(req, 401, { ok: false, wrongPassword: true, error: "The password is not correct. Please try again." });
  }

  return reply(req, 200, {
    ok: true,
    username,
    access_token: signIn.session.access_token,
    refresh_token: signIn.session.refresh_token,
  });
});
