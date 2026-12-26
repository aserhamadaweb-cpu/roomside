import crypto from "node:crypto";
import { cookies } from "next/headers";
import { after } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { DoctorAccountProfile } from "@/types/clinical";

export const DOCTOR_SESSION_COOKIE = "roomside_doc_session";
export const DEVICE_ID_COOKIE = "roomside_device_id";
export const ADMIN_SESSION_COOKIE = "roomside_admin_session";

/**
 * Single-device lock toggle (disabled by default so doctors can sign in across multiple devices).
 * Set ENFORCE_SINGLE_DEVICE_LOCK=true in .env.local anytime to re-enable strict 1-device locking.
 */
export const ENFORCE_SINGLE_DEVICE_LOCK =
  (process.env.ENFORCE_SINGLE_DEVICE_LOCK ?? "false").trim().toLowerCase() ===
  "true";

/**
 * Demo/judge accounts that ALWAYS bypass single-device binding even when
 * ENFORCE_SINGLE_DEVICE_LOCK=true is active for regular doctor accounts.
 */
export const MULTI_DEVICE_EXEMPT_USERNAMES = new Set(["genhacks"]);

export function isDeviceLockExempt(username?: string | null): boolean {
  return MULTI_DEVICE_EXEMPT_USERNAMES.has(
    String(username ?? "").trim().toLowerCase()
  );
}

const DOCTOR_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const LOGIN_DAY_THROTTLE_MS = 1000 * 60 * 10; // 10 minutes
const loginDayLastWrite = new Map<string, number>();

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string | undefined | null): boolean {
  return typeof id === "string" && UUID_RE.test(id.trim());
}

export function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0]?.trim().toLowerCase() === "https";
  }
  return request.url.startsWith("https://");
}

function runInBackground(fn: () => Promise<unknown>): void {
  try {
    after(async () => {
      try {
        await fn();
      } catch (err) {
        console.warn("[Roomside background task]", err);
      }
    });
  } catch {
    void fn().catch(() => {});
  }
}

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SECRET_KEY ||
    "roomside-dev-fallback-secret"
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signPayload(payloadObj: Record<string, unknown>): string {
  const json = JSON.stringify(payloadObj);
  const b64 = Buffer.from(json, "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(b64)
    .digest("base64url");
  return `${b64}.${sig}`;
}

function verifySignedPayload<T>(token: string | undefined): T | null {
  if (!token || !token.includes(".")) return null;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(b64)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    return JSON.parse(Buffer.from(b64, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function createDoctorSessionToken(doctorId: string, deviceId: string) {
  return signPayload({
    kind: "doctor",
    doctorId,
    deviceId,
    iat: Date.now(),
  });
}

export function createAdminSessionToken() {
  return signPayload({
    kind: "admin",
    iat: Date.now(),
  });
}

export function verifyAdminPassword(password: string): boolean {
  const expected = (process.env.ADMIN_PASSWORD || "").trim();
  if (!expected) return false;
  const a = Buffer.from(password.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  const parsed = verifySignedPayload<{ kind?: string; iat?: number }>(raw);
  if (!parsed || parsed.kind !== "admin") return false;
  if (typeof parsed.iat === "number" && Date.now() - parsed.iat > ADMIN_SESSION_TTL_MS) {
    return false;
  }
  return true;
}

export const DOCTOR_PROFILE_LIGHT_COLUMNS =
  "id, username, is_active, profile_completed, full_name_en, full_name_ar, specialty_en, specialty_ar, clinic_name, bound_device_id, bound_device_label, bound_at, last_login_at, created_at";

export const DOCTOR_PROFILE_FULL_COLUMNS = `${DOCTOR_PROFILE_LIGHT_COLUMNS}, photo_data_url`;

export interface VerifiedDoctorCookieSession {
  doctorId: string;
  deviceId: string;
}

/**
 * Verifies the HMAC-SHA256 signed doctor session cookie purely in CPU memory (~0.05ms)
 * so multi-query endpoints can parallelize auth + data fetches in a single DB round-trip.
 */
export async function readVerifiedDoctorSession(): Promise<VerifiedDoctorCookieSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(DOCTOR_SESSION_COOKIE)?.value;
  const session = verifySignedPayload<{
    kind?: string;
    doctorId?: string;
    deviceId?: string;
    iat?: number;
  }>(raw);

  if (
    !session ||
    session.kind !== "doctor" ||
    !session.doctorId ||
    !session.deviceId ||
    !isValidUuid(session.doctorId)
  ) {
    return null;
  }
  if (
    typeof session.iat === "number" &&
    Date.now() - session.iat > DOCTOR_SESSION_TTL_MS
  ) {
    return null;
  }
  return { doctorId: session.doctorId, deviceId: session.deviceId };
}

/**
 * Validates active status + strict single-device lock against a fetched doctor_accounts row,
 * and schedules throttled background login-day tracking.
 */
export function verifyDoctorRowAndTrackLogin(
  data: Record<string, unknown> | null | undefined,
  expectedDeviceId: string
): DoctorAccountProfile | null {
  if (!data) return null;
  if (!data.is_active) return null;
  const exempt = isDeviceLockExempt(String(data.username ?? ""));
  if (
    ENFORCE_SINGLE_DEVICE_LOCK &&
    !exempt &&
    (!data.bound_device_id || data.bound_device_id !== expectedDeviceId)
  ) {
    return null;
  }

  const doctorId = String(data.id);
  const today = new Date().toISOString().slice(0, 10);
  const throttleKey = `${doctorId}:${today}`;
  const nowMs = Date.now();
  const lastWritten = loginDayLastWrite.get(throttleKey) ?? 0;
  if (nowMs - lastWritten >= LOGIN_DAY_THROTTLE_MS) {
    loginDayLastWrite.set(throttleKey, nowMs);
    if (loginDayLastWrite.size > 500) loginDayLastWrite.clear();
    const supabase = getSupabaseAdmin();
    runInBackground(async () => {
      await supabase.from("doctor_login_days").upsert(
        {
          doctor_id: doctorId,
          login_date: today,
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "doctor_id,login_date" }
      );
    });
  }

  return {
    ...(data as unknown as DoctorAccountProfile),
    photo_data_url:
      typeof data.photo_data_url === "string" ? data.photo_data_url : "",
  };
}

export async function getAuthenticatedDoctor(options?: {
  includePhoto?: boolean;
}): Promise<DoctorAccountProfile | null> {
  const session = await readVerifiedDoctorSession();
  if (!session) return null;

  const supabase = getSupabaseAdmin();
  const columns = options?.includePhoto
    ? DOCTOR_PROFILE_FULL_COLUMNS
    : DOCTOR_PROFILE_LIGHT_COLUMNS;
  const { data, error } = await supabase
    .from("doctor_accounts")
    .select(columns)
    .eq("id", session.doctorId)
    .single();

  if (error || !data) return null;
  return verifyDoctorRowAndTrackLogin(
    data as unknown as Record<string, unknown>,
    session.deviceId
  );
}

export function logAiUsage(
  doctorId: string,
  endpoint: "live" | "analyze" | "ask" | "translate",
  modelUsed: string,
  usage?: { inputTokens: number; outputTokens: number; totalTokens: number }
): void {
  const supabase = getSupabaseAdmin();
  const inputTokens = Math.max(0, Math.round(usage?.inputTokens ?? 0));
  const outputTokens = Math.max(0, Math.round(usage?.outputTokens ?? 0));
  const totalTokens = Math.max(
    inputTokens + outputTokens,
    Math.round(usage?.totalTokens ?? 0)
  );

  // Uses Next.js after() so telemetry adds 0ms to doctor AI response AND never drops on Vercel!
  runInBackground(async () => {
    await supabase.from("ai_usage_logs").insert({
      doctor_id: doctorId,
      endpoint,
      model_used: modelUsed || "",
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      total_tokens: totalTokens,
    });
  });
}

export function parseDeviceLabel(userAgent: string | null): string {
  const ua = userAgent || "";
  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /Chrome\//i.test(ua)
      ? "Chrome"
      : /Safari\//i.test(ua) && !/Chrome/i.test(ua)
        ? "Safari"
        : /Firefox\//i.test(ua)
          ? "Firefox"
          : "Browser";
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Macintosh|Mac OS/i.test(ua)
      ? "macOS"
      : /iPhone|iPad/i.test(ua)
        ? "iOS"
        : /Android/i.test(ua)
          ? "Android"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Device";
  return `${browser} on ${os}`;
}
