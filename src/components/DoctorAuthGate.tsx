"use client";

import { useState } from "react";
import {
  Lock,
  UserRound,
  Camera,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Stethoscope,
  LogOut,
} from "lucide-react";
import { RoomsideLogo } from "@/components/RoomsideLogo";
import type { DoctorAccountProfile, LanguageMode } from "@/types/clinical";

interface DoctorAuthGateProps {
  lang: LanguageMode;
  doctor: DoctorAccountProfile | null;
  onAuthenticated: (doctor: DoctorAccountProfile) => void;
  onLogout: () => void;
}

async function compressAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const size = 220;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable."));
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function DoctorAuthGate({
  lang,
  doctor,
  onAuthenticated,
  onLogout,
}: DoctorAuthGateProps) {
  const isAr = lang === "ar";

  // Login State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // First-Time Profile Setup State
  const [fullNameEn, setFullNameEn] = useState(doctor?.full_name_en || "");
  const [fullNameAr, setFullNameAr] = useState(doctor?.full_name_ar || "");
  const [specialtyEn, setSpecialtyEn] = useState(
    doctor?.specialty_en || "Gastroenterology & Hepatology"
  );
  const [specialtyAr, setSpecialtyAr] = useState(
    doctor?.specialty_ar || "استشاري الجهاز الهضمي والكبد"
  );
  const [clinicName, setClinicName] = useState(doctor?.clinic_name || "");
  const [photoDataUrl, setPhotoDataUrl] = useState(
    doctor?.photo_data_url || ""
  );
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const submitCredentials = async (u: string, p: string) => {
    setLoginError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: u.trim().toLowerCase(),
          password: p,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid username or password.");
        return;
      }
      onAuthenticated(data.doctor as DoctorAccountProfile);
    } catch {
      setLoginError(
        isAr
          ? "تعذر الاتصال بالخادم، حاول مرة أخرى."
          : "Connection error. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCredentials(username, password);
  };

  const handleJudgeDemoLogin = async () => {
    setUsername("genhacks");
    setPassword("genhacks");
    await submitCredentials("genhacks", "genhacks");
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileError(null);
    try {
      const compressed = await compressAvatarToDataUrl(file);
      setPhotoDataUrl(compressed);
    } catch {
      setProfileError(
        isAr
          ? "تعذر قراءة الصورة، اختر ملف JPG أو PNG."
          : "Could not process image. Please pick a JPG or PNG photo."
      );
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    if (!fullNameEn.trim()) {
      setProfileError(
        isAr ? "يرجى إدخال اسم الطبيب." : "Please enter your doctor name."
      );
      return;
    }
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name_en: fullNameEn.trim(),
          full_name_ar: fullNameAr.trim() || fullNameEn.trim(),
          specialty_en: specialtyEn.trim(),
          specialty_ar: specialtyAr.trim() || specialtyEn.trim(),
          clinic_name: clinicName.trim(),
          photo_data_url: photoDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error || "Could not save profile.");
        return;
      }
      onAuthenticated(data.doctor as DoctorAccountProfile);
    } catch {
      setProfileError("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  // CASE 1: NOT LOGGED IN -> Closed Access Login (Username + Password only)
  if (!doctor) {
    return (
      <section className="mx-auto w-full max-w-md py-6">
        <div className="rounded-3xl border border-border-hairline bg-surface p-7 shadow-[0_24px_60px_-28px_rgba(10,51,48,0.2)] sm:p-9">
          <div className="flex flex-col items-center text-center">
            <RoomsideLogo size="lg" className="shadow-md" />
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink">
              {isAr ? "تسجيل دخول الأطباء — Roomside" : "Roomside Doctor Sign-In"}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              {isAr
                ? "أدخل اسم المستخدم وكلمة المرور المخصصة لك للدخول إلى حساب عيادتك."
                : "Enter your assigned username and password to sign in to your clinic workspace."}
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {loginError && (
              <div className="flex items-start gap-2 rounded-xl border border-alert-border bg-alert-bg p-3 text-xs font-medium text-alert-ink">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {isAr ? "اسم المستخدم (Username)" : "Username"}
              </label>
              <input
                type="text"
                required
                dir="ltr"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="dr.name"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {isAr ? "كلمة المرور (Password)" : "Password"}
              </label>
              <input
                type="password"
                required
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-clinical-700 to-clinical-900 px-4 py-3 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(10,51,48,0.5)] transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              {isAr ? "دخول العيادة" : "Sign In to Clinic"}
            </button>

            {/* Clear Demo Access Box for GenHacks Judges */}
            <div
              dir="ltr"
              className="rounded-2xl border-2 border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-teal-50/70 to-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                  For GenHacks Judges
                </span>
                <span className="text-[11px] font-semibold text-emerald-900">
                  5 English Demo Patients
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5">
                  <span className="block text-[10px] font-semibold text-ink-muted uppercase">
                    Username
                  </span>
                  <span className="font-mono text-sm font-bold text-clinical-900">
                    genhacks
                  </span>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5">
                  <span className="block text-[10px] font-semibold text-ink-muted uppercase">
                    Password
                  </span>
                  <span className="font-mono text-sm font-bold text-clinical-900">
                    genhacks
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleJudgeDemoLogin}
                className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Stethoscope className="h-3.5 w-3.5" />
                )}
                1-Click Sign In as GenHacks Judge
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 rounded-xl border border-clinical-200/70 bg-clinical-50/50 px-3 py-2 text-[11px] text-clinical-800">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-clinical-700" />
              <span>
                {isAr
                  ? "الدخول مصرح به فقط للأطباء المسجلين لدى إدارة ASER HAMADA"
                  : "Private clinic access issued exclusively by ASER HAMADA"}
              </span>
            </div>
          </form>
        </div>
      </section>
    );
  }

  // CASE 2: FIRST-TIME LOGIN -> Doctor Profile Onboarding (Name, Specialty, Clinic, Photo)
  return (
    <section className="mx-auto w-full max-w-xl py-4">
      <div className="rounded-3xl border border-border-hairline bg-surface p-7 shadow-[0_24px_60px_-28px_rgba(10,51,48,0.2)] sm:p-9">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-900">
              <Stethoscope className="h-3.5 w-3.5" />
              {isAr ? "إعداد ملف الطبيب لأول مرة" : "First-Time Doctor Setup"}
            </span>
            <h1 className="mt-2.5 text-xl font-bold text-ink sm:text-2xl">
              {isAr
                ? "أكمل بياناتك الطبية وصورتك الشخصية"
                : "Set Up Your Doctor Profile"}
            </h1>
            <p className="mt-1 text-xs text-ink-secondary">
              {isAr
                ? "ستظهر هذه البيانات وصورتك تلقائياً في واجهة العيادة الخاصة بك."
                : "Your name, specialty, and photo will personalize your private Roomside clinic desk."}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title={isAr ? "تسجيل الخروج" : "Sign out"}
            className="cursor-pointer rounded-xl border border-border-hairline bg-canvas p-2 text-ink-muted hover:bg-alert-bg hover:text-alert-ink"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
          {profileError && (
            <div className="flex items-start gap-2 rounded-xl border border-alert-border bg-alert-bg p-3 text-xs font-medium text-alert-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          {/* Doctor Photo Upload */}
          <div className="flex items-center gap-4 rounded-2xl border border-border-hairline bg-canvas/70 p-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-clinical-100 ring-2 ring-clinical-200">
              {photoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoDataUrl}
                  alt="Doctor avatar preview"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <UserRound className="h-8 w-8 text-clinical-700" />
              )}
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-ink">
                {isAr ? "صورة الطبيب (اختياري)" : "Doctor Photo (Optional)"}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {isAr
                  ? "ارفع صورتك لتظهر في الشريط العلوي للعيادة."
                  : "Upload your portrait to display on your clinic workspace."}
              </p>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-clinical-200 bg-surface px-3 py-1.5 text-xs font-semibold text-clinical-800 transition hover:bg-clinical-50">
                <Camera className="h-3.5 w-3.5" />
                <span>{isAr ? "اختيار صورة" : "Upload Photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {isAr ? "اسم الطبيب بالإنجليزية *" : "Doctor Name (English) *"}
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={fullNameEn}
                onChange={(e) => setFullNameEn(e.target.value)}
                placeholder="Dr. Ahmed Mansour"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {isAr ? "اسم الطبيب بالعربية" : "Doctor Name (Arabic)"}
              </label>
              <input
                type="text"
                dir="rtl"
                value={fullNameAr}
                onChange={(e) => setFullNameAr(e.target.value)}
                placeholder="د. أحمد منصور"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {isAr ? "التخصص (English)" : "Specialty (English)"}
              </label>
              <input
                type="text"
                dir="ltr"
                value={specialtyEn}
                onChange={(e) => setSpecialtyEn(e.target.value)}
                placeholder="Gastroenterology & Hepatology"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {isAr ? "التخصص بالعربية" : "Specialty (Arabic)"}
              </label>
              <input
                type="text"
                dir="rtl"
                value={specialtyAr}
                onChange={(e) => setSpecialtyAr(e.target.value)}
                placeholder="استشاري الجهاز الهضمي والكبد"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {isAr ? "اسم العيادة أو المستشفى (اختياري)" : "Clinic / Hospital Name (Optional)"}
            </label>
            <input
              type="text"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              placeholder={isAr ? "عيادة المعادي التخصصية" : "Cairo GI Clinic"}
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-clinical-700 to-clinical-900 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50"
          >
            {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
            {isAr ? "حفظ البيانات والدخول للعيادة" : "Save Profile & Enter Clinic"}
          </button>
        </form>
      </div>
    </section>
  );
}
