import { NextResponse } from "next/server";
import { hashPassword, isAdminAuthenticated } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Admin unauthorized." }, { status: 401 });
  }

  let body: { username?: string; password?: string };
  try {
    body = (await request.json()) as { username?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const username = (body.username ?? "").trim().toLowerCase();
  const password = (body.password ?? "").trim();

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return NextResponse.json(
      {
        error:
          "Username must be 3–32 characters (letters, numbers, dots, underscores, or hyphens).",
      },
      { status: 400 }
    );
  }
  if (password.length < 4) {
    return NextResponse.json(
      { error: "Password must be at least 4 characters." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("doctor_accounts")
    .insert({
      username,
      password_hash: hashPassword(password),
      is_active: true,
      profile_completed: false,
    })
    .select("id, username, is_active, profile_completed, created_at")
    .single();

  if (error) {
    if (/duplicate key|unique/i.test(error.message)) {
      return NextResponse.json(
        { error: `Username "${username}" already exists.` },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ doctor: data }, { status: 201 });
}
