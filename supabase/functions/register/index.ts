// Green KSA - "register" Edge Function
// Server-side copy of the Sign-up validation (Assignment 1 & 2 rules) plus the
// CAPTCHA check. Only after everything passes is the account created in
// Supabase Auth and the profile row saved.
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
const LEVELS = ["Freshman", "Sophomore", "Junior", "Senior"];
const GENDERS = ["Male", "Female"];
const INTERESTS = ["Recycling", "Renewable Energy", "Wildlife", "Water Conservation"];

function reply(req: Request, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
}

async function sha256(text: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return reply(req, 405, { ok: false, error: "Method not allowed" });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply(req, 400, { ok: false, error: "Invalid request." });
  }

  const fullName = str(body.fullName);
  const dob = str(body.dob);
  const gender = str(body.gender);
  const level = str(body.level);
  const college = str(body.college);
  const city = str(body.city);
  const username = str(body.username).toLowerCase();
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";
  const interests = Array.isArray(body.interests) ? body.interests.filter((i) => typeof i === "string") as string[] : [];
  const captchaId = str(body.captchaId);
  const captchaAnswer = str(body.captchaAnswer).toUpperCase();

  // ---- 1. Required fields and the same rules as the browser ----
  const errors: Record<string, string> = {};
  if (fullName.length < 3 || fullName.length > 100) errors.name = "Name must be 3-100 characters.";
  const dobDate = new Date(dob);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || isNaN(dobDate.getTime()) || dobDate >= new Date()) errors.dob = "Enter a valid date of birth in the past.";
  if (!GENDERS.includes(gender)) errors.gender = "Please select your gender.";
  if (!LEVELS.includes(level)) errors.level = "Please choose your academic level.";
  if (college.length < 2 || college.length > 120) errors.college = "Please enter your college.";
  if (city.length < 2 || city.length > 60) errors.city = "Please enter your home city.";
  if (interests.length < 1 || interests.some((i) => !INTERESTS.includes(i))) errors.interests = "Choose at least one environmental interest.";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = "Please enter a valid email address, for example name@example.com.";
  if (!/^[a-z0-9_.]{3,20}$/.test(username)) errors.username = "Username: 3-20 letters, numbers, dots or underscores.";
  if (password.length < 8 || password.length > 72) errors.password = "Password must be 8-72 characters.";
  else if (!/[0-9]/.test(password)) errors.password = "Password must contain at least one number.";
  else if (!/[A-Z]/.test(password)) errors.password = "Password must contain at least one uppercase letter.";
  if (password !== confirmPassword) errors.confirmPassword = "Passwords do not match.";
  if (!captchaId || !/^[A-Z0-9]{6}$/.test(captchaAnswer)) errors.captchaInput = "Please type the CAPTCHA code.";

  if (Object.keys(errors).length > 0) {
    return reply(req, 400, { ok: false, error: "Please fix the highlighted fields.", fields: errors });
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // ---- 2. CAPTCHA: one attempt per challenge, must not be expired ----
  const { data: challenge } = await admin
    .from("captcha_challenges")
    .select("id, answer_hash, expires_at, used")
    .eq("id", captchaId)
    .maybeSingle();
  if (challenge) {
    await admin.from("captcha_challenges").update({ used: true }).eq("id", captchaId);
  }
  const captchaOk = challenge && !challenge.used && new Date(challenge.expires_at) > new Date() &&
    challenge.answer_hash === await sha256(captchaId + ":" + captchaAnswer);
  if (!captchaOk) {
    return reply(req, 400, { ok: false, error: "The CAPTCHA code is incorrect or expired. A new code has been created.", fields: { captchaInput: "The CAPTCHA code is incorrect. Please type the new code." }, newCaptcha: true });
  }

  // ---- 3. Username must be free ----
  const { data: existing } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
  if (existing) {
    return reply(req, 409, { ok: false, error: "This username is already taken.", fields: { username: "This username is already taken. Please choose another one." }, newCaptcha: true });
  }

  // ---- 4. Create the Auth user, then the profile ----
  // A one-time ticket tells the database trigger this sign-up passed our checks.
  // The email is not verified (email_confirm: true), as agreed for this project.
  await admin.from("registration_tickets").upsert({ email, created_at: new Date().toISOString() });
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { registered_via: "register-function" },
    user_metadata: { username },
  });
  if (createError || !created?.user) {
    await admin.from("registration_tickets").delete().eq("email", email);
    // The username was checked above, so "already registered" here means the email is in use.
    const taken = (createError?.message || "").toLowerCase().includes("already");
    return reply(req, taken ? 409 : 500, {
      ok: false,
      error: taken ? "An account with this email already exists." : "We could not create your account. Please try again.",
      fields: taken ? { email: "This email is already registered. Sign in instead, or use another email." } : {},
      newCaptcha: true,
    });
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    username,
    full_name: fullName,
    date_of_birth: dob,
    gender,
    academic_level: level,
    college,
    home_city: city,
    interests,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id); // keep Auth and profiles consistent
    return reply(req, 500, { ok: false, error: "We could not save your profile. Please try again.", newCaptcha: true });
  }

  return reply(req, 200, { ok: true, username });
});
