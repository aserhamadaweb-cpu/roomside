import { NextResponse } from "next/server";
import { DOCTOR_SESSION_COOKIE } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  // Clear only the session cookie; keep roomside_device_id so this same device stays recognized!
  response.cookies.set(DOCTOR_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
