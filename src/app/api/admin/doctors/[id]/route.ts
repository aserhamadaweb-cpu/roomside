import { NextResponse } from "next/server";
import { hashPassword, isAdminAuthenticated, isValidUuid } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Admin unauthorized." }, { status: 401 });
  }
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid doctor ID." }, { status: 400 });
  }
  let body: {
    action?: "reset_device" | "toggle_active" | "reset_password";
    is_active?: boolean;
    new_password?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  let updates: Record<string, unknown> = {};

  if (body.action === "reset_device") {
    updates = {
      bound_device_id: null,
      bound_device_label: "",
      bound_at: null,
    };
  } else if (body.action === "toggle_active") {
    updates = { is_active: Boolean(body.is_active) };
  } else if (body.action === "reset_password") {
    const pw = (body.new_password ?? "").trim();
    if (pw.length < 4) {
      return NextResponse.json(
        { error: "New password must be at least 4 characters." },
        { status: 400 }
      );
    }
    updates = { password_hash: hashPassword(pw) };
  } else {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("doctor_accounts")
    .update(updates)
    .eq("id", id)
    .select("id, username, is_active, bound_device_id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ doctor: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Admin unauthorized." }, { status: 401 });
  }
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid doctor ID." }, { status: 400 });
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("doctor_accounts")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
