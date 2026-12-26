import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createDoctorSessionToken,
  DEVICE_ID_COOKIE,
  DOCTOR_SESSION_COOKIE,
  ENFORCE_SINGLE_DEVICE_LOCK,
  isDeviceLockExempt,
  isHttpsRequest,
  parseDeviceLabel,
  verifyPassword,
} from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(request: Request) {
  try {
    let body: { username?: string; password?: string };
    try {
      body = (await request.json()) as { username?: string; password?: string };
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const username = (body.username ?? "").trim().toLowerCase();
    const password = (body.password ?? "").trim();
    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: doc, error } = await supabase
      .from("doctor_accounts")
      .select("*")
      .eq("username", username)
      .single();

    if (error || !doc || !verifyPassword(password, doc.password_hash)) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      );
    }

    if (!doc.is_active) {
      return NextResponse.json(
        {
          error:
            "This doctor account has been suspended by the administrator. Please contact ASER HAMADA.",
        },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    const existingDeviceId = cookieStore.get(DEVICE_ID_COOKIE)?.value?.trim();
    const nowIso = new Date().toISOString();
    const deviceLabel = parseDeviceLabel(request.headers.get("user-agent"));

    let activeDeviceId = doc.bound_device_id as string | null;
    const bypassSingleDeviceLock =
      !ENFORCE_SINGLE_DEVICE_LOCK || isDeviceLockExempt(doc.username);

    if (bypassSingleDeviceLock) {
      // Multi-device access enabled (or exempt demo/judge account like @genhacks):
      // allow simultaneous sign-in from multiple devices without atomic bound_device_id lock.
      activeDeviceId = existingDeviceId || crypto.randomUUID();
      await supabase
        .from("doctor_accounts")
        .update({
          bound_device_label: deviceLabel,
          last_login_at: nowIso,
        })
        .eq("id", doc.id);
    } else if (!activeDeviceId) {
      // FIRST LOGIN EVER (strict lock mode): atomically bind this account to this exact device
      activeDeviceId = existingDeviceId || crypto.randomUUID();
      const { data: boundRow, error: bindErr } = await supabase
        .from("doctor_accounts")
        .update({
          bound_device_id: activeDeviceId,
          bound_device_label: deviceLabel,
          bound_at: nowIso,
          last_login_at: nowIso,
        })
        .eq("id", doc.id)
        .is("bound_device_id", null)
        .select("id")
        .maybeSingle();
      if (bindErr) {
        return NextResponse.json(
          { error: "Failed to bind device to account." },
          { status: 500 }
        );
      }
      if (!boundRow) {
        return NextResponse.json(
          {
            error:
              "This account was just locked to another device and cannot be used here. Contact ASER HAMADA if you need a device reset.",
          },
          { status: 403 }
        );
      }
    } else {
      // ALREADY BOUND (strict lock mode): strictly require matching device cookie!
      if (!existingDeviceId || existingDeviceId !== activeDeviceId) {
        return NextResponse.json(
          {
            error:
              "This account is already locked to another device and cannot be used here. Contact ASER HAMADA if you need a device reset.",
          },
          { status: 403 }
        );
      }
      await supabase
        .from("doctor_accounts")
        .update({ last_login_at: nowIso })
        .eq("id", doc.id);
    }

    // Track active calendar day in doctor_login_days
    const today = nowIso.slice(0, 10);
    await supabase.from("doctor_login_days").upsert(
      {
        doctor_id: doc.id,
        login_date: today,
        last_seen_at: nowIso,
      },
      { onConflict: "doctor_id,login_date" }
    );

    const sessionToken = createDoctorSessionToken(doc.id, activeDeviceId);
    const isSecure = isHttpsRequest(request);

    const response = NextResponse.json({
      doctor: {
        id: doc.id,
        username: doc.username,
        is_active: doc.is_active,
        profile_completed: doc.profile_completed,
        full_name_en: doc.full_name_en,
        full_name_ar: doc.full_name_ar,
        specialty_en: doc.specialty_en,
        specialty_ar: doc.specialty_ar,
        clinic_name: doc.clinic_name,
        photo_data_url: doc.photo_data_url,
        bound_device_id: activeDeviceId,
        bound_device_label: doc.bound_device_label || deviceLabel,
        bound_at: doc.bound_at || nowIso,
        last_login_at: nowIso,
        created_at: doc.created_at,
      },
    });

    response.cookies.set(DEVICE_ID_COOKIE, activeDeviceId, {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecure,
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 2, // 2 years
    });

    response.cookies.set(DOCTOR_SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecure,
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  } catch (err) {
    console.error("[/api/auth/login] Error:", err);
    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
