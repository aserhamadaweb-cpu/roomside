"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Lock,
  UserPlus,
  RefreshCw,
  Copy,
  Check,
  Smartphone,
  Unlock,
  Power,
  Trash2,
  Activity,
  Cpu,
  Users,
  Calendar,
  ArrowLeft,
  LogOut,
  Loader2,
  AlertCircle,
  Sparkles,
  Search,
  ChevronDown,
  ChevronUp,
  Clock,
  Building2,
  KeyRound,
  Stethoscope,
  DollarSign,
  TrendingUp,
  Trophy,
  BarChart3,
} from "lucide-react";
import { RoomsideLogo } from "@/components/RoomsideLogo";

interface RecentAiLogItem {
  endpoint: string;
  model_used: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  created_at: string;
}

interface LoginDayDetail {
  login_date: string;
  first_seen_at: string;
  last_seen_at: string;
}

interface PeriodBucket {
  requests: number;
  tokens: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

interface DailyUsageRow {
  date: string;
  requests: number;
  tokens: number;
  costUsd: number;
}

interface DoctorAdminRow {
  id: string;
  username: string;
  is_active: boolean;
  profile_completed: boolean;
  full_name_en: string;
  full_name_ar: string;
  specialty_en: string;
  specialty_ar: string;
  clinic_name: string;
  photo_data_url: string;
  isDeviceLocked: boolean;
  bound_device_label: string;
  bound_at: string | null;
  last_login_at: string | null;
  created_at: string;
  stats: {
    totalRequests: number;
    todayRequests: number;
    liveRequests: number;
    analyzeRequests: number;
    askRequests: number;
    translateRequests: number;
    liveTokens: number;
    analyzeTokens: number;
    askTokens: number;
    translateTokens: number;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    todayTokens: number;
    today: PeriodBucket;
    week: PeriodBucket;
    month: PeriodBucket;
    allTime: PeriodBucket;
    topFeature: string;
    shareOfTotalTokensPct: number;
    avgTokensPerRequest: number;
    estimatedCostUsd: number;
    lastActivityAt: string | null;
    modelsUsed: string[];
    recentLogs: RecentAiLogItem[];
    dailyBreakdown: DailyUsageRow[];
    loginDates: string[];
    loginDayDetails: LoginDayDetail[];
    patientsCount: number;
    visitsCount: number;
  };
}

interface AdminSummary {
  totalDoctors: number;
  activeDoctors: number;
  deviceLockedDoctors: number;
  totalRequests: number;
  totalTokens: number;
  todayRequests: number;
  todayTokens: number;
  periods: {
    today: PeriodBucket;
    week: PeriodBucket;
    month: PeriodBucket;
    allTime: PeriodBucket;
  };
  features: {
    live: { requests: number; tokens: number };
    analyze: { requests: number; tokens: number };
    ask: { requests: number; tokens: number };
    translate: { requests: number; tokens: number };
  };
  dailySeries: DailyUsageRow[];
  totalPatients: number;
  totalVisits: number;
}

function generateStrongPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function formatNum(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

const EGP_PER_USD = 50;

function formatUsd(usd: number): string {
  if (usd <= 0) return "$0.00";
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(2)}`;
}

function formatEgp(usd: number): string {
  const egp = usd * EGP_PER_USD;
  if (egp <= 0) return "0 EGP";
  if (egp < 1) return `${egp.toFixed(2)} EGP`;
  return `${egp.toFixed(1)} EGP`;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

function formatClockTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function getInitials(name: string, username: string): string {
  const clean = (name || username || "DR").replace(/^dr\.?\s*/i, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export default function AdminDashboardPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submittingLogin, setSubmittingLogin] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [doctors, setDoctors] = useState<DoctorAdminRow[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);

  // Create Doctor Account Form
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{
    username: string;
    password: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Doctor search, expanded details panel & password reset state
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedDoctorId, setExpandedDoctorId] = useState<string | null>(null);
  const [resettingPwDocId, setResettingPwDocId] = useState<string | null>(null);
  const [resetPwValue, setResetPwValue] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      (d) =>
        d.username.toLowerCase().includes(q) ||
        (d.full_name_en ?? "").toLowerCase().includes(q) ||
        (d.full_name_ar ?? "").toLowerCase().includes(q) ||
        (d.specialty_en ?? "").toLowerCase().includes(q) ||
        (d.clinic_name ?? "").toLowerCase().includes(q) ||
        (d.bound_device_label ?? "").toLowerCase().includes(q)
    );
  }, [doctors, searchQuery]);

  const topDoctorsLeaderboard = useMemo(
    () =>
      [...doctors]
        .sort((a, b) => b.stats.totalTokens - a.stats.totalTokens)
        .slice(0, 6),
    [doctors]
  );

  const maxDailyTokens = useMemo(() => {
    const series = summary?.dailySeries ?? [];
    return Math.max(1, ...series.map((d) => d.tokens));
  }, [summary]);

  const loadOverview = useCallback(async () => {
    setLoadingData(true);
    setActionError(null);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load dashboard.");
      setSummary(data.summary);
      setDoctors(data.doctors ?? []);
      setNewPassword((prev) => prev || generateStrongPassword());
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Load failed.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated) {
          setAuthed(true);
          void loadOverview();
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [loadOverview]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setSubmittingLogin(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Incorrect password.");
        return;
      }
      setAuthed(true);
      setAdminPassword("");
      await loadOverview();
    } catch {
      setLoginError("Could not verify password.");
    } finally {
      setSubmittingLogin(false);
    }
  };

  const handleAdminLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthed(false);
    setSummary(null);
    setDoctors([]);
  };

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/admin/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: newUsername.trim().toLowerCase(),
          password: newPassword.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create account.");
      setCreatedCreds({
        username: newUsername.trim().toLowerCase(),
        password: newPassword.trim(),
      });
      setCopiedCreds(false);
      setNewUsername("");
      setNewPassword(generateStrongPassword());
      await loadOverview();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Create failed.");
    } finally {
      setCreating(false);
    }
  };

  const handleResetDevice = async (doc: DoctorAdminRow) => {
    if (
      !window.confirm(
        `Reset single-device lock for "${doc.username}"? They will be able to bind a new device on their next login.`
      )
    ) {
      return;
    }
    await fetch(`/api/admin/doctors/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_device" }),
    });
    await loadOverview();
  };

  const handleToggleActive = async (doc: DoctorAdminRow) => {
    await fetch(`/api/admin/doctors/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_active",
        is_active: !doc.is_active,
      }),
    });
    await loadOverview();
  };

  const handleDeleteDoctor = async (doc: DoctorAdminRow) => {
    if (
      !window.confirm(
        `Permanently delete doctor account "${doc.username}" and all their patients, visits, and logs?`
      )
    ) {
      return;
    }
    await fetch(`/api/admin/doctors/${doc.id}`, { method: "DELETE" });
    if (expandedDoctorId === doc.id) setExpandedDoctorId(null);
    await loadOverview();
  };

  const handleSaveNewPassword = async (doc: DoctorAdminRow) => {
    const pw = resetPwValue.trim();
    if (pw.length < 4) {
      setActionError("New password must be at least 4 characters.");
      return;
    }
    setSavingPw(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/doctors/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_password", new_password: pw }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Password reset failed.");
      setCreatedCreds({ username: doc.username, password: pw });
      setCopiedCreds(false);
      setResettingPwDocId(null);
      setResetPwValue("");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Password reset failed."
      );
    } finally {
      setSavingPw(false);
    }
  };

  const copyCredentials = async () => {
    if (!createdCreds) return;
    const text = `Roomside Clinic Access\nUsername: ${createdCreds.username}\nPassword: ${createdCreds.password}\n(Note: This account locks permanently to the first device you sign in on.)`;
    await navigator.clipboard.writeText(text);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2500);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border-hairline bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <RoomsideLogo size="sm" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-ink">
                  Room<span className="text-clinical-700">side</span>
                </span>
                <span className="rounded-full border border-clinical-200 bg-clinical-50 px-2 py-0.5 font-mono text-[10px] font-bold text-clinical-800 uppercase">
                  Admin Control · ASER HAMADA
                </span>
              </div>
              <p className="text-[11px] text-ink-muted">
                Doctor Accounts, Single-Device Locks & Live AI Token Telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink-secondary transition hover:border-clinical-300 hover:text-clinical-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Clinic App
            </Link>
            {authed && (
              <button
                type="button"
                onClick={handleAdminLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-alert-border bg-alert-bg px-3 py-1.5 text-xs font-semibold text-alert-ink transition hover:brightness-95"
              >
                <LogOut className="h-3.5 w-3.5" />
                Lock Admin
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
        {checkingAuth ? (
          <div className="flex flex-1 items-center justify-center text-sm text-ink-muted">
            <Loader2 className="me-2 h-5 w-5 animate-spin text-clinical-700" />
            Checking admin session...
          </div>
        ) : !authed ? (
          /* Admin Password Gate */
          <div className="mx-auto my-auto w-full max-w-sm rounded-3xl border border-border-hairline bg-surface p-8 shadow-[0_20px_50px_-24px_rgba(10,51,48,0.2)]">
            <div className="flex flex-col items-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-clinical-900 text-white shadow-sm">
                <Lock className="h-5 w-5" />
              </span>
              <h1 className="mt-4 text-xl font-bold text-ink">
                ASER HAMADA Admin
              </h1>
              <p className="mt-1 text-xs text-ink-muted">
                Enter your private admin password to manage doctor accounts & AI usage.
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
              {loginError && (
                <div className="flex items-center gap-2 rounded-xl border border-alert-border bg-alert-bg p-3 text-xs font-medium text-alert-ink">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Admin Password
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                />
              </div>
              <button
                type="submit"
                disabled={submittingLogin}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-clinical-700 to-clinical-900 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50"
              >
                {submittingLogin && <Loader2 className="h-4 w-4 animate-spin" />}
                Unlock Admin Dashboard
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {actionError && (
              <div className="flex items-center gap-2 rounded-2xl border border-alert-border bg-alert-bg p-4 text-xs font-medium text-alert-ink">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {/* Top Summary Metric Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-border-hairline bg-surface p-5 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
                  <span>Doctor Accounts</span>
                  <Users className="h-4 w-4 text-clinical-700" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-ink">
                  {summary?.totalDoctors ?? 0}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  {summary?.activeDoctors ?? 0} active ·{" "}
                  {summary?.deviceLockedDoctors ?? 0} device-locked
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-surface to-emerald-50/40 p-5 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
                  <span>Today&apos;s AI Spend</span>
                  <TrendingUp className="h-4 w-4 text-emerald-700" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-emerald-950">
                  {formatNum(summary?.periods?.today?.tokens ?? 0)}
                  <span className="ms-1 text-xs font-medium text-emerald-800">
                    tok
                  </span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-emerald-900">
                  {summary?.periods?.today?.requests ?? 0} req ·{" "}
                  {formatUsd(summary?.periods?.today?.costUsd ?? 0)} (
                  {formatEgp(summary?.periods?.today?.costUsd ?? 0)})
                </p>
              </div>

              <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-surface to-sky-50/40 p-5 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-semibold text-sky-900">
                  <span>This Week (7d)</span>
                  <Cpu className="h-4 w-4 text-sky-700" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-sky-950">
                  {formatNum(summary?.periods?.week?.tokens ?? 0)}
                  <span className="ms-1 text-xs font-medium text-sky-800">
                    tok
                  </span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-sky-900">
                  {summary?.periods?.week?.requests ?? 0} req ·{" "}
                  {formatUsd(summary?.periods?.week?.costUsd ?? 0)} (
                  {formatEgp(summary?.periods?.week?.costUsd ?? 0)})
                </p>
              </div>

              <div className="rounded-2xl border border-clinical-200/80 bg-gradient-to-br from-surface to-clinical-50/50 p-5 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-semibold text-clinical-900">
                  <span>This Month (30d)</span>
                  <DollarSign className="h-4 w-4 text-clinical-700" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-clinical-950">
                  {formatNum(summary?.periods?.month?.tokens ?? 0)}
                  <span className="ms-1 text-xs font-medium text-clinical-800">
                    tok
                  </span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-clinical-900">
                  {summary?.periods?.month?.requests ?? 0} req ·{" "}
                  {formatUsd(summary?.periods?.month?.costUsd ?? 0)} (
                  {formatEgp(summary?.periods?.month?.costUsd ?? 0)})
                </p>
              </div>
            </div>

            {/* Executive Insights Row: Leaderboard + Feature Usage + 14-Day Chart */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* 1. Who Uses AI Most (Leaderboard) */}
              <div className="rounded-3xl border border-border-hairline bg-surface p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
                    <Trophy className="h-4 w-4 text-amber-500" />
                    Top AI Consumers
                  </h2>
                  <span className="font-mono text-[10px] font-semibold text-ink-muted">
                    All-time: {formatNum(summary?.totalTokens ?? 0)} tok
                  </span>
                </div>
                {topDoctorsLeaderboard.length === 0 ? (
                  <p className="mt-4 text-xs text-ink-muted">
                    No doctor usage yet.
                  </p>
                ) : (
                  <div className="mt-3.5 space-y-3">
                    {topDoctorsLeaderboard.map((doc, idx) => (
                      <div key={doc.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-clinical-50 font-mono text-[10px] font-bold text-clinical-900 ring-1 ring-clinical-200">
                              #{idx + 1}
                            </span>
                            <span className="truncate font-bold text-ink">
                              {doc.full_name_en || `@${doc.username}`}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] font-bold text-clinical-900">
                            {formatNum(doc.stats.totalTokens)} ({doc.stats.shareOfTotalTokensPct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-clinical-600 to-emerald-500"
                            style={{
                              width: `${Math.max(
                                doc.stats.totalTokens > 0 ? 4 : 0,
                                doc.stats.shareOfTotalTokensPct
                              )}%`,
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-ink-muted">
                          <span>Top part: {doc.stats.topFeature}</span>
                          <span className="font-mono">
                            {doc.stats.totalRequests} req ·{" "}
                            {formatUsd(doc.stats.estimatedCostUsd)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Which Part of AI Is Used Most */}
              <div className="rounded-3xl border border-border-hairline bg-surface p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
                    <Activity className="h-4 w-4 text-clinical-700" />
                    Usage by AI Part
                  </h2>
                  <span className="font-mono text-[10px] font-semibold text-ink-muted">
                    {formatNum(summary?.totalRequests ?? 0)} total req
                  </span>
                </div>
                <div className="mt-4 space-y-3.5">
                  {[
                    {
                      label: "Stop & Analyze (Deep AI)",
                      data: summary?.features?.analyze ?? {
                        requests: 0,
                        tokens: 0,
                      },
                      color: "bg-clinical-700",
                    },
                    {
                      label: "Type & Analyze / Ask AI",
                      data: summary?.features?.ask ?? {
                        requests: 0,
                        tokens: 0,
                      },
                      color: "bg-sky-600",
                    },
                    {
                      label: "Live Audio Listener",
                      data: summary?.features?.live ?? {
                        requests: 0,
                        tokens: 0,
                      },
                      color: "bg-emerald-600",
                    },
                    {
                      label: "Arabic Translation",
                      data: summary?.features?.translate ?? {
                        requests: 0,
                        tokens: 0,
                      },
                      color: "bg-amber-500",
                    },
                  ].map((feat) => {
                    const pct =
                      (summary?.totalTokens ?? 0) > 0
                        ? Math.round(
                            (feat.data.tokens / (summary?.totalTokens || 1)) *
                              100
                          )
                        : 0;
                    return (
                      <div key={feat.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-ink">
                            {feat.label}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-ink-secondary">
                            {formatNum(feat.data.tokens)} tok ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
                          <div
                            className={`h-full rounded-full ${feat.color}`}
                            style={{
                              width: `${Math.max(
                                feat.data.tokens > 0 ? 3 : 0,
                                pct
                              )}%`,
                            }}
                          />
                        </div>
                        <p className="font-mono text-[10px] text-ink-muted">
                          {formatNum(feat.data.requests)} requests
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. Last 14 Days Daily Token & Cost Chart */}
              <div className="flex flex-col justify-between rounded-3xl border border-border-hairline bg-surface p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
                    <BarChart3 className="h-4 w-4 text-clinical-700" />
                    Last 14 Days Activity
                  </h2>
                  <span className="font-mono text-[10px] text-ink-muted">
                    {summary?.totalPatients ?? 0} pts · {summary?.totalVisits ?? 0} visits
                  </span>
                </div>

                <div className="mt-4 flex h-36 items-end gap-1.5 pt-2">
                  {(summary?.dailySeries ?? []).map((day) => {
                    const heightPct =
                      day.tokens > 0
                        ? Math.max(8, Math.round((day.tokens / maxDailyTokens) * 100))
                        : 4;
                    return (
                      <div
                        key={day.date}
                        title={`${day.date}: ${formatNum(day.tokens)} tokens · ${day.requests} req · ${formatUsd(day.costUsd)} (${formatEgp(day.costUsd)})`}
                        className="group relative flex h-full flex-1 flex-col items-center justify-end"
                      >
                        <div
                          className={`w-full rounded-t-md transition ${
                            day.tokens > 0
                              ? "bg-clinical-700 group-hover:bg-emerald-600"
                              : "bg-border-hairline/70"
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="mt-1 font-mono text-[9px] text-ink-muted">
                          {day.date.slice(8, 10)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-3 text-[10px] text-ink-muted">
                  Hover any day bar for exact tokens, requests & cost (paid-tier reference: $0.10/1M in, $0.40/1M out · 1 USD ≈ {EGP_PER_USD} EGP).
                </p>
              </div>
            </div>

            {/* Generate New Doctor Account Card */}
            <div className="rounded-3xl border border-clinical-200 bg-surface p-6 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="inline-flex items-center gap-2 text-base font-bold text-ink">
                    <UserPlus className="h-4.5 w-4.5 text-clinical-700" />
                    Generate New Doctor Account (Single-Device Locked)
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Create a username & password for a doctor. On their first login, their account locks permanently to their device and asks them to enter their Name, Specialty & Photo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadOverview()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:border-clinical-300 hover:text-clinical-900"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
                  />
                  Refresh Stats
                </button>
              </div>

              <form
                onSubmit={handleCreateDoctor}
                className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="e.g., dr.mohamed"
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 font-mono text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-semibold text-ink">
                    <span>Password</span>
                    <button
                      type="button"
                      onClick={() => setNewPassword(generateStrongPassword())}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-clinical-700 hover:underline"
                    >
                      <Sparkles className="h-3 w-3" />
                      Auto-generate
                    </button>
                  </label>
                  <input
                    type="text"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 font-mono text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={creating}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-clinical-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-clinical-900 disabled:opacity-50"
                  >
                    {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                    Create Doctor Account
                  </button>
                </div>
              </form>

              {createdCreds && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-950">
                  <div className="space-y-0.5 font-mono">
                    <p className="font-sans font-bold text-emerald-900">
                      Account Ready — Send to Doctor:
                    </p>
                    <p>
                      Username: <strong>{createdCreds.username}</strong> ·
                      Password: <strong>{createdCreds.password}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyCredentials()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    {copiedCreds ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Credentials
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Per-Doctor Usage & Control Table */}
            <div className="overflow-hidden rounded-3xl border border-border-hairline bg-surface shadow-2xs">
              <div className="flex flex-col justify-between gap-3 border-b border-border-hairline bg-canvas/50 px-6 py-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-sm font-bold text-ink">
                    All Doctor Accounts & Live AI Telemetry ({filteredDoctors.length}
                    {filteredDoctors.length !== doctors.length
                      ? ` of ${doctors.length}`
                      : ""}
                    )
                  </h2>
                  <p className="text-[11px] text-ink-muted">
                    Click <strong className="text-ink">Details</strong> on any doctor to inspect full profile, clinic hours, models used, cost estimate, recent AI logs & password reset.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search doctor, @user, clinic..."
                    className="w-full rounded-xl border border-border-strong bg-surface py-1.5 pl-8 pr-3 text-xs text-ink outline-none focus:border-clinical-600"
                  />
                </div>
              </div>

              {filteredDoctors.length === 0 ? (
                <div className="p-12 text-center text-xs text-ink-muted">
                  {doctors.length === 0
                    ? "No doctor accounts generated yet. Create your first doctor account above!"
                    : "No doctor accounts match your search."}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-hairline bg-canvas/70 text-[11px] font-semibold text-ink-muted uppercase">
                        <th className="px-5 py-3">Doctor & Clinic</th>
                        <th className="px-4 py-3">Status & Device</th>
                        <th className="px-4 py-3">AI Tokens</th>
                        <th className="px-4 py-3">AI Requests</th>
                        <th className="px-4 py-3">Active Days & Last Seen</th>
                        <th className="px-4 py-3">Patients / Visits</th>
                        <th className="px-5 py-3 text-right">Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-hairline/80">
                      {filteredDoctors.map((doc) => {
                        const isExpanded = expandedDoctorId === doc.id;
                        const lastSeenIso =
                          doc.stats.lastActivityAt || doc.last_login_at;
                        return (
                          <Fragment key={doc.id}>
                            <tr
                              className={`transition hover:bg-clinical-50/30 ${
                                !doc.is_active ? "opacity-65" : ""
                              } ${isExpanded ? "bg-clinical-50/40" : ""}`}
                            >
                              <td className="px-5 py-3.5 align-top">
                                <div className="flex items-start gap-2.5">
                                  {doc.photo_data_url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={doc.photo_data_url}
                                      alt={doc.full_name_en || doc.username}
                                      className="h-9 w-9 shrink-0 rounded-full border border-clinical-200 object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-clinical-200 bg-clinical-50 text-[11px] font-bold text-clinical-800">
                                      {getInitials(
                                        doc.full_name_en,
                                        doc.username
                                      )}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <p className="font-bold text-ink">
                                      {doc.full_name_en || (
                                        <span className="italic text-ink-muted">
                                          Pending first login profile
                                        </span>
                                      )}
                                    </p>
                                    {doc.full_name_ar &&
                                      doc.full_name_ar !== doc.full_name_en && (
                                        <p
                                          dir="rtl"
                                          className="text-[11px] font-medium text-ink-secondary"
                                        >
                                          {doc.full_name_ar}
                                        </p>
                                      )}
                                    <p className="mt-0.5 font-mono text-[11px] text-clinical-800">
                                      @{doc.username}
                                    </p>
                                    {(doc.specialty_en || doc.clinic_name) && (
                                      <p className="text-[11px] text-ink-muted">
                                        {[doc.specialty_en, doc.clinic_name]
                                          .filter(Boolean)
                                          .join(" · ")}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-3.5 align-top">
                                <div className="flex flex-col items-start gap-1">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      doc.is_active
                                        ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                                        : "border border-red-200 bg-red-50 text-red-800"
                                    }`}
                                  >
                                    {doc.is_active ? "Active" : "Suspended"}
                                  </span>
                                  {doc.isDeviceLocked ? (
                                    <div>
                                      <span className="inline-flex items-center gap-1 rounded-full border border-clinical-200 bg-clinical-50 px-2 py-0.5 text-[10px] font-semibold text-clinical-900">
                                        <Smartphone className="h-3 w-3" />
                                        Locked to 1 Device
                                      </span>
                                      <p className="mt-0.5 text-[11px] text-ink-muted">
                                        {doc.bound_device_label ||
                                          "Bound Device"}
                                      </p>
                                    </div>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                                      Not yet logged in
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="px-4 py-3.5 align-top font-mono">
                                <p className="font-bold text-clinical-900">
                                  {formatNum(doc.stats.totalTokens)}
                                </p>
                                <p className="text-[10px] text-ink-muted">
                                  In: {formatNum(doc.stats.inputTokens)} · Out:{" "}
                                  {formatNum(doc.stats.outputTokens)}
                                </p>
                                {doc.stats.todayTokens > 0 && (
                                  <p className="mt-0.5 text-[10px] font-semibold text-emerald-800">
                                    Today: {formatNum(doc.stats.todayTokens)}
                                  </p>
                                )}
                              </td>

                              <td className="px-4 py-3.5 align-top font-mono">
                                <p className="font-bold text-ink">
                                  {formatNum(doc.stats.totalRequests)} total
                                </p>
                                <p className="text-[10px] text-ink-muted">
                                  L:{doc.stats.liveRequests} · A:
                                  {doc.stats.analyzeRequests} · Ask:
                                  {doc.stats.askRequests} · Tr:
                                  {doc.stats.translateRequests}
                                </p>
                                {doc.stats.todayRequests > 0 && (
                                  <p className="mt-0.5 text-[10px] font-semibold text-emerald-800">
                                    Today: {doc.stats.todayRequests} req
                                  </p>
                                )}
                              </td>

                              <td className="px-4 py-3.5 align-top">
                                <p className="inline-flex items-center gap-1 font-semibold text-ink">
                                  <Calendar className="h-3 w-3 text-clinical-700" />
                                  {doc.stats.loginDates.length} day(s)
                                </p>
                                <p className="mt-0.5 text-[10px] text-ink-muted">
                                  Last: {formatDateTime(lastSeenIso)}
                                </p>
                                {doc.stats.loginDates.length > 0 && (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {doc.stats.loginDates
                                      .slice(0, 3)
                                      .map((dt) => (
                                        <span
                                          key={dt}
                                          className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary ring-1 ring-border-hairline"
                                        >
                                          {dt}
                                        </span>
                                      ))}
                                    {doc.stats.loginDates.length > 3 && (
                                      <span className="text-[10px] text-ink-muted">
                                        +{doc.stats.loginDates.length - 3} more
                                      </span>
                                    )}
                                  </div>
                                )}
                              </td>

                              <td className="px-4 py-3.5 align-top font-mono text-ink">
                                <p className="font-bold">
                                  {doc.stats.patientsCount} /{" "}
                                  {doc.stats.visitsCount}
                                </p>
                                <p className="text-[10px] font-sans text-ink-muted">
                                  Est. ${doc.stats.estimatedCostUsd.toFixed(4)}
                                </p>
                              </td>

                              <td className="px-5 py-3.5 text-right align-middle">
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedDoctorId(
                                        isExpanded ? null : doc.id
                                      )
                                    }
                                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                      isExpanded
                                        ? "border-clinical-700 bg-clinical-800 text-white"
                                        : "border-clinical-200 bg-clinical-50 text-clinical-900 hover:bg-clinical-100"
                                    }`}
                                  >
                                    {isExpanded ? (
                                      <ChevronUp className="h-3 w-3" />
                                    ) : (
                                      <ChevronDown className="h-3 w-3" />
                                    )}
                                    Details
                                  </button>
                                  {doc.isDeviceLocked && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleResetDevice(doc)
                                      }
                                      title="Reset single-device lock"
                                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] font-semibold text-amber-950 hover:bg-amber-100"
                                    >
                                      <Unlock className="h-3 w-3" />
                                      Reset Device
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleActive(doc)}
                                    title={
                                      doc.is_active
                                        ? "Suspend account"
                                        : "Activate account"
                                    }
                                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
                                      doc.is_active
                                        ? "border-border-hairline bg-canvas text-ink-secondary hover:bg-alert-bg hover:text-alert-ink"
                                        : "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                                    }`}
                                  >
                                    <Power className="h-3 w-3" />
                                    {doc.is_active ? "Suspend" : "Activate"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteDoctor(doc)}
                                    title="Delete account"
                                    className="inline-flex cursor-pointer items-center rounded-lg border border-border-hairline bg-canvas p-1.5 text-ink-muted hover:border-alert-border hover:bg-alert-bg hover:text-alert-ink"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr className="bg-canvas/70">
                                <td colSpan={7} className="px-6 py-5">
                                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                                    {/* Card 1: Full Profile, Device & Password Reset */}
                                    <div className="space-y-3 rounded-2xl border border-border-hairline bg-surface p-4">
                                      <h3 className="flex items-center gap-1.5 text-xs font-bold text-ink">
                                        <Stethoscope className="h-3.5 w-3.5 text-clinical-700" />
                                        Doctor Profile & Security
                                      </h3>
                                      <dl className="space-y-1.5 text-[11px]">
                                        <div className="flex justify-between gap-2">
                                          <dt className="text-ink-muted">Name (EN):</dt>
                                          <dd className="font-semibold text-ink">
                                            {doc.full_name_en || "Not set yet"}
                                          </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                          <dt className="text-ink-muted">Name (AR):</dt>
                                          <dd dir="rtl" className="font-semibold text-ink">
                                            {doc.full_name_ar || "—"}
                                          </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                          <dt className="text-ink-muted">Specialty:</dt>
                                          <dd className="text-right font-medium text-ink">
                                            {doc.specialty_en || "—"}
                                            {doc.specialty_ar &&
                                            doc.specialty_ar !== doc.specialty_en
                                              ? ` (${doc.specialty_ar})`
                                              : ""}
                                          </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                          <dt className="flex items-center gap-1 text-ink-muted">
                                            <Building2 className="h-3 w-3" />
                                            Clinic:
                                          </dt>
                                          <dd className="font-medium text-ink">
                                            {doc.clinic_name || "—"}
                                          </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                          <dt className="text-ink-muted">Account Created:</dt>
                                          <dd className="font-mono text-ink-secondary">
                                            {formatDateTime(doc.created_at)}
                                          </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                          <dt className="text-ink-muted">Device Bound:</dt>
                                          <dd className="text-right font-mono text-ink-secondary">
                                            {doc.isDeviceLocked
                                              ? `${doc.bound_device_label || "Device"} (${formatDateTime(doc.bound_at)})`
                                              : "Waiting for first login"}
                                          </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                          <dt className="text-ink-muted">Last Login:</dt>
                                          <dd className="font-mono text-ink-secondary">
                                            {formatDateTime(doc.last_login_at)}
                                          </dd>
                                        </div>
                                      </dl>

                                      {/* Quick Password Reset */}
                                      <div className="border-t border-border-hairline pt-3">
                                        {resettingPwDocId === doc.id ? (
                                          <div className="space-y-2">
                                            <div className="flex items-center gap-1.5">
                                              <input
                                                type="text"
                                                value={resetPwValue}
                                                onChange={(e) =>
                                                  setResetPwValue(e.target.value)
                                                }
                                                placeholder="New password"
                                                className="w-full rounded-lg border border-border-strong bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink outline-none focus:border-clinical-600"
                                              />
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setResetPwValue(
                                                    generateStrongPassword()
                                                  )
                                                }
                                                className="shrink-0 cursor-pointer rounded-lg border border-border-hairline bg-canvas px-2 py-1.5 text-[11px] font-semibold text-clinical-800 hover:bg-clinical-50"
                                              >
                                                Auto
                                              </button>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                              <button
                                                type="button"
                                                disabled={savingPw}
                                                onClick={() =>
                                                  void handleSaveNewPassword(doc)
                                                }
                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-clinical-800 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-clinical-900 disabled:opacity-50"
                                              >
                                                {savingPw && (
                                                  <Loader2 className="h-3 w-3 animate-spin" />
                                                )}
                                                Save Password
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setResettingPwDocId(null);
                                                  setResetPwValue("");
                                                }}
                                                className="cursor-pointer rounded-lg border border-border-hairline px-2.5 py-1.5 text-[11px] font-semibold text-ink-secondary"
                                              >
                                                Cancel
                                              </button>
                                            </div>
                                          </div>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setResettingPwDocId(doc.id);
                                              setResetPwValue(
                                                generateStrongPassword()
                                              );
                                            }}
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border-hairline bg-canvas px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-clinical-300 hover:text-clinical-900"
                                          >
                                            <KeyRound className="h-3.5 w-3.5 text-clinical-700" />
                                            Reset Doctor Password
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {/* Card 2: Daily / Weekly / Monthly Spend & Feature Tokens */}
                                    <div className="space-y-3 rounded-2xl border border-border-hairline bg-surface p-4">
                                      <div className="flex items-center justify-between">
                                        <h3 className="flex items-center gap-1.5 text-xs font-bold text-ink">
                                          <Cpu className="h-3.5 w-3.5 text-clinical-700" />
                                          Daily / Weekly / Monthly Spend
                                        </h3>
                                        <span className="rounded-full bg-clinical-50 px-2 py-0.5 font-mono text-[10px] font-bold text-clinical-900">
                                          {doc.stats.shareOfTotalTokensPct}% share
                                        </span>
                                      </div>

                                      <div className="grid grid-cols-2 gap-2">
                                        {[
                                          { label: "Today", b: doc.stats.today, accent: "text-emerald-900" },
                                          { label: "7 Days", b: doc.stats.week, accent: "text-sky-900" },
                                          { label: "30 Days", b: doc.stats.month, accent: "text-clinical-900" },
                                          { label: "All-Time", b: doc.stats.allTime, accent: "text-ink" },
                                        ].map((p) => (
                                          <div
                                            key={p.label}
                                            className="rounded-xl border border-border-hairline bg-canvas/70 p-2.5"
                                          >
                                            <p className="text-[10px] font-semibold text-ink-muted uppercase">
                                              {p.label}
                                            </p>
                                            <p className={`mt-0.5 font-mono text-xs font-bold ${p.accent}`}>
                                              {formatNum(p.b?.tokens ?? 0)} tok
                                            </p>
                                            <p className="font-mono text-[10px] text-ink-secondary">
                                              {p.b?.requests ?? 0} req · {formatUsd(p.b?.costUsd ?? 0)} ({formatEgp(p.b?.costUsd ?? 0)})
                                            </p>
                                          </div>
                                        ))}
                                      </div>

                                      {/* Endpoint proportion bars (by tokens + requests) */}
                                      <div className="space-y-1.5 text-[11px]">
                                        <p className="text-[10px] font-semibold text-ink-muted uppercase">
                                          Most Used Part: <strong className="text-ink">{doc.stats.topFeature}</strong>
                                        </p>
                                        {[
                                          {
                                            label: "Stop & Analyze",
                                            count: doc.stats.analyzeRequests,
                                            tokens: doc.stats.analyzeTokens,
                                            color: "bg-clinical-700",
                                          },
                                          {
                                            label: "Type & Ask AI",
                                            count: doc.stats.askRequests,
                                            tokens: doc.stats.askTokens,
                                            color: "bg-sky-600",
                                          },
                                          {
                                            label: "Live Listener",
                                            count: doc.stats.liveRequests,
                                            tokens: doc.stats.liveTokens,
                                            color: "bg-emerald-600",
                                          },
                                          {
                                            label: "Arabic Translation",
                                            count: doc.stats.translateRequests,
                                            tokens: doc.stats.translateTokens,
                                            color: "bg-amber-500",
                                          },
                                        ].map((item) => {
                                          const tokSafe = Math.max(1, doc.stats.totalTokens);
                                          return (
                                            <div key={item.label}>
                                              <div className="flex justify-between text-[10px]">
                                                <span className="font-medium text-ink-secondary">
                                                  {item.label}
                                                </span>
                                                <span className="font-mono font-bold text-ink">
                                                  {item.count} req · {formatNum(item.tokens)} tok
                                                </span>
                                              </div>
                                              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-canvas">
                                                <div
                                                  className={`h-full rounded-full ${item.color}`}
                                                  style={{
                                                    width: `${Math.min(
                                                      100,
                                                      Math.round((item.tokens / tokSafe) * 100)
                                                    )}%`,
                                                  }}
                                                />
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>

                                      {doc.stats.modelsUsed.length > 0 && (
                                        <div className="pt-1">
                                          <p className="mb-1 text-[10px] font-semibold text-ink-muted uppercase">
                                            Models Used (Avg {formatNum(doc.stats.avgTokensPerRequest)} tok/req)
                                          </p>
                                          <div className="flex flex-wrap gap-1">
                                            {doc.stats.modelsUsed.map((m) => (
                                              <span
                                                key={m}
                                                className="rounded-md bg-clinical-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-clinical-900 ring-1 ring-clinical-200"
                                              >
                                                {m}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>

                                    {/* Card 3: Day-by-Day Usage + Attendance + Recent AI Logs */}
                                    <div className="space-y-3 rounded-2xl border border-border-hairline bg-surface p-4">
                                      <h3 className="flex items-center gap-1.5 text-xs font-bold text-ink">
                                        <Clock className="h-3.5 w-3.5 text-clinical-700" />
                                        Day-by-Day Usage & Recent Calls
                                      </h3>

                                      <div>
                                        <p className="mb-1.5 text-[10px] font-semibold text-ink-muted uppercase">
                                          Daily Tokens & Cost ({doc.stats.dailyBreakdown.length} active days)
                                        </p>
                                        {doc.stats.dailyBreakdown.length === 0 ? (
                                          <p className="text-[11px] italic text-ink-muted">
                                            No daily AI usage recorded yet.
                                          </p>
                                        ) : (
                                          <div className="max-h-28 space-y-1 overflow-y-auto pr-1">
                                            {doc.stats.dailyBreakdown.map((d) => (
                                              <div
                                                key={d.date}
                                                className="flex items-center justify-between rounded-lg bg-canvas px-2.5 py-1 font-mono text-[10px]"
                                              >
                                                <span className="font-bold text-ink">
                                                  {d.date}
                                                </span>
                                                <span className="text-ink-secondary">
                                                  {d.requests} req · {formatNum(d.tokens)} tok · {formatUsd(d.costUsd)}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>

                                      <div className="border-t border-border-hairline pt-2">
                                        <p className="mb-1 text-[10px] font-semibold text-ink-muted uppercase">
                                          Clinic Login Hours ({doc.stats.loginDayDetails.length} days)
                                        </p>
                                        {doc.stats.loginDayDetails.length === 0 ? (
                                          <p className="text-[11px] italic text-ink-muted">
                                            No login days recorded yet.
                                          </p>
                                        ) : (
                                          <div className="max-h-20 space-y-1 overflow-y-auto pr-1">
                                            {doc.stats.loginDayDetails.map((d) => (
                                              <div
                                                key={d.login_date}
                                                className="flex items-center justify-between rounded-lg bg-canvas px-2.5 py-1 font-mono text-[10px]"
                                              >
                                                <span className="font-bold text-ink">
                                                  {d.login_date}
                                                </span>
                                                <span className="text-ink-muted">
                                                  {formatClockTime(d.first_seen_at)}{" "}
                                                  →{" "}
                                                  {formatClockTime(d.last_seen_at)}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>

                                      <div className="border-t border-border-hairline pt-2">
                                        <p className="mb-1 text-[10px] font-semibold text-ink-muted uppercase">
                                          Last {doc.stats.recentLogs.length} AI Requests
                                        </p>
                                        {doc.stats.recentLogs.length === 0 ? (
                                          <p className="text-[11px] italic text-ink-muted">
                                            No AI requests made yet.
                                          </p>
                                        ) : (
                                          <div className="max-h-28 space-y-1 overflow-y-auto pr-1">
                                            {doc.stats.recentLogs.map((lg, idx) => (
                                              <div
                                                key={`${lg.created_at}-${idx}`}
                                                className="flex items-center justify-between gap-2 rounded-lg bg-canvas px-2.5 py-1 text-[10px]"
                                              >
                                                <div className="flex items-center gap-1.5">
                                                  <span className="rounded bg-clinical-100 px-1.5 py-0.5 font-mono font-bold text-clinical-900 uppercase">
                                                    {lg.endpoint}
                                                  </span>
                                                  <span className="font-mono text-ink-muted">
                                                    {formatClockTime(lg.created_at)}
                                                  </span>
                                                </div>
                                                <span className="font-mono font-semibold text-ink">
                                                  {formatNum(lg.total_tokens)} tok
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
