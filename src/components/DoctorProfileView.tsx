"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  Loader2,
  Save,
  SlidersHorizontal,
  UserRound,
  Smartphone,
  LogOut,
  AlertCircle,
  Trash2,
  Globe,
  Type,
  Sparkles,
  Clock,
} from "lucide-react";
import type {
  DoctorAccountProfile,
  DoctorAppPreferences,
  LanguageMode,
} from "@/types/clinical";

interface DoctorProfileViewProps {
  lang: LanguageMode;
  doctor: DoctorAccountProfile;
  prefs: DoctorAppPreferences;
  onBack: () => void;
  onDoctorUpdated: (updated: DoctorAccountProfile) => void;
  onPrefsChanged: (next: DoctorAppPreferences) => void;
  onLogout: () => void;
}

function resizePhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 220;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export function DoctorProfileView({
  lang,
  doctor,
  prefs,
  onBack,
  onDoctorUpdated,
  onPrefsChanged,
  onLogout,
}: DoctorProfileViewProps) {
  const isAr = lang === "ar";

  const [fullNameEn, setFullNameEn] = useState(doctor.full_name_en || "");
  const [fullNameAr, setFullNameAr] = useState(doctor.full_name_ar || "");
  const [specialtyEn, setSpecialtyEn] = useState(doctor.specialty_en || "");
  const [specialtyAr, setSpecialtyAr] = useState(doctor.specialty_ar || "");
  const [clinicName, setClinicName] = useState(doctor.clinic_name || "");
  const [photoDataUrl, setPhotoDataUrl] = useState(doctor.photo_data_url || "");

  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [prefsSavedOk, setPrefsSavedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const resized = await resizePhotoToDataUrl(file);
      setPhotoDataUrl(resized);
    } catch {
      setErrorMsg(
        isAr
          ? "تعذر قراءة الصورة — اختر ملف JPG أو PNG."
          : "Could not read photo — please select a valid JPG or PNG."
      );
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullNameEn.trim()) {
      setErrorMsg(
        isAr ? "الاسم بالإنجليزية مطلوب." : "Doctor name (English) is required."
      );
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    setSavedOk(false);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name_en: fullNameEn.trim(),
          full_name_ar: fullNameAr.trim() || fullNameEn.trim(),
          specialty_en: specialtyEn.trim() || "Medical Clinic",
          specialty_ar: specialtyAr.trim() || specialtyEn.trim(),
          clinic_name: clinicName.trim(),
          photo_data_url: photoDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save profile.");
      onDoctorUpdated(data.doctor as DoctorAccountProfile);
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 3000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const updatePref = <K extends keyof DoctorAppPreferences>(
    key: K,
    value: DoctorAppPreferences[K]
  ) => {
    const next = { ...prefs, [key]: value };
    onPrefsChanged(next);
    setPrefsSavedOk(true);
    setTimeout(() => setPrefsSavedOk(false), 2000);
  };

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6">
      {/* Header Card */}
      <div className="relative overflow-hidden rounded-3xl border border-clinical-200/70 bg-gradient-to-br from-surface via-surface to-clinical-50/60 p-6 shadow-[0_18px_48px_-26px_rgba(10,51,48,0.18)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink-secondary transition hover:border-clinical-300 hover:text-clinical-900"
          >
            <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? "rotate-180" : ""}`} />
            {isAr ? "العودة لقائمة المرضى" : "Back to Patients"}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink-secondary transition hover:border-alert-border hover:bg-alert-bg hover:text-alert-ink"
          >
            <LogOut className="h-3.5 w-3.5" />
            {isAr ? "تسجيل الخروج" : "Sign Out"}
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          {photoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoDataUrl}
              alt={doctor.full_name_en || doctor.username}
              className="h-16 w-16 rounded-2xl border-2 border-clinical-200 object-cover shadow-sm"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-clinical-200 bg-clinical-50 text-clinical-800">
              <UserRound className="h-8 w-8" />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              {isAr ? "ملفي الشخصي وإعدادات التطبيق" : "My Profile & App Settings"}
            </h1>
            <p className="mt-0.5 text-xs text-ink-secondary">
              @{doctor.username}
              {doctor.bound_device_label ? ` · ${doctor.bound_device_label}` : ""}
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-alert-border bg-alert-bg px-4 py-3 text-xs font-medium text-alert-ink">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Doctor Personal & Clinic Profile */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-3xl border border-border-hairline bg-surface p-6 shadow-2xs lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-border-hairline pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <UserRound className="h-4 w-4 text-clinical-700" />
                {isAr ? "بيانات الطبيب والعيادة" : "Doctor & Clinic Profile"}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isAr
                  ? "تظهر هذه البيانات في أعلى التطبيق وتقاريرك."
                  : "Shown in your clinic header and account profile."}
              </p>
            </div>
            {savedOk && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
                <Check className="h-3.5 w-3.5" />
                {isAr ? "تم الحفظ" : "Saved"}
              </span>
            )}
          </div>

          {/* Photo Uploader */}
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border-hairline bg-canvas/60 p-4">
            {photoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoDataUrl}
                alt="Doctor avatar"
                className="h-14 w-14 rounded-full border border-clinical-200 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-clinical-200 bg-clinical-50 text-clinical-700">
                <UserRound className="h-6 w-6" />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-clinical-200 bg-surface px-3.5 py-2 text-xs font-semibold text-clinical-900 transition hover:bg-clinical-50">
                <Camera className="h-3.5 w-3.5 text-clinical-700" />
                <span>{isAr ? "تغيير الصورة" : "Change Photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl("")}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink-muted hover:border-alert-border hover:text-alert-ink"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {isAr ? "إزالة" : "Remove"}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {isAr ? "الاسم بالإنجليزية *" : "Full Name (English) *"}
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={fullNameEn}
                onChange={(e) => setFullNameEn(e.target.value)}
                placeholder="Dr. Ahmed Hassan"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {isAr ? "الاسم بالعربية" : "Full Name (Arabic)"}
              </label>
              <input
                type="text"
                dir="rtl"
                value={fullNameAr}
                onChange={(e) => setFullNameAr(e.target.value)}
                placeholder="د. أحمد حسن"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {isAr ? "التخصص بالإنجليزية" : "Specialty (English)"}
              </label>
              <input
                type="text"
                dir="ltr"
                value={specialtyEn}
                onChange={(e) => setSpecialtyEn(e.target.value)}
                placeholder="Gastroenterology & Hepatology"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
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
                placeholder="أمراض الجهاز الهضمي والكبد"
                className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {isAr ? "اسم العيادة" : "Clinic Name"}
            </label>
            <input
              type="text"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              placeholder={isAr ? "مثال: عيادة الشفاء التخصصية" : "e.g., Nile Medical Clinic"}
              className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-clinical-700 to-clinical-900 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {isAr ? "حفظ التغييرات" : "Save Profile Changes"}
          </button>
        </form>

        {/* RIGHT COLUMN (5 cols): App Customization & Preferences */}
        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-4 rounded-3xl border border-border-hairline bg-surface p-6 shadow-2xs">
            <div className="flex items-center justify-between border-b border-border-hairline pb-4">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                  <SlidersHorizontal className="h-4 w-4 text-clinical-700" />
                  {isAr ? "تخصيص التطبيق" : "App Preferences"}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {isAr
                    ? "تُحفظ التعديلات تلقائياً وتُطبّق فوراً."
                    : "Changes apply immediately and save automatically."}
                </p>
              </div>
              {prefsSavedOk && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Check className="h-3 w-3" />
                  {isAr ? "تم" : "Saved"}
                </span>
              )}
            </div>

            {/* 1. Default Language */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Globe className="h-3.5 w-3.5 text-clinical-700" />
                {isAr ? "اللغة الافتراضية للتطبيق" : "Default Interface Language"}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "en", label: "English (EN)" },
                    { id: "ar", label: "العربية (AR)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updatePref("defaultLang", opt.id)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      prefs.defaultLang === opt.id
                        ? "border-clinical-700 bg-clinical-800 text-white"
                        : "border-border-hairline bg-canvas text-ink-secondary hover:border-clinical-300"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Default Visit Start Mode */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Sparkles className="h-3.5 w-3.5 text-clinical-700" />
                {isAr
                  ? "عند الضغط على «بدء الكشف» أو «مريض جديد»"
                  : "Default Visit Start Mode"}
              </label>
              <select
                value={prefs.defaultVisitMode}
                onChange={(e) =>
                  updatePref(
                    "defaultVisitMode",
                    e.target.value as DoctorAppPreferences["defaultVisitMode"]
                  )
                }
                className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2.5 text-xs font-medium text-ink outline-none focus:border-clinical-600 focus:bg-surface"
              >
                <option value="ask">
                  {isAr
                    ? "اسألني كل مرة (عرض الـ ٣ خيارات)"
                    : "Ask Every Time (Show 3 Choices)"}
                </option>
                <option value="record">
                  {isAr
                    ? "مباشرةً للتسجيل الصوتي (Record & Analyze)"
                    : "Jump Straight to Voice Record & Analyze"}
                </option>
                <option value="type">
                  {isAr
                    ? "مباشرةً للشات الطبي (Type & Analyze)"
                    : "Jump Straight to Type & Analyze Chat"}
                </option>
                <option value="manual">
                  {isAr
                    ? "مباشرةً للحفظ اليدوي بدون AI"
                    : "Jump Straight to Direct Save (No AI)"}
                </option>
              </select>
            </div>

            {/* 3. Text Size Comfort */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Type className="h-3.5 w-3.5 text-clinical-700" />
                {isAr ? "حجم الخط في التطبيق" : "App Text Size"}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "normal", label: isAr ? "عادي" : "Normal" },
                    { id: "large", label: isAr ? "كبير" : "Large" },
                    { id: "xlarge", label: isAr ? "كبير جداً" : "XL" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updatePref("textScale", opt.id)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      prefs.textScale === opt.id
                        ? "border-clinical-700 bg-clinical-800 text-white"
                        : "border-border-hairline bg-canvas text-ink-secondary hover:border-clinical-300"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Live Listener Speed vs Token Saving */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Clock className="h-3.5 w-3.5 text-clinical-700" />
                {isAr ? "سرعة تحديث الاستماع المباشر" : "Live Recording Sync Interval"}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updatePref("liveSyncIntervalSec", 30)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    prefs.liveSyncIntervalSec === 30
                      ? "border-clinical-700 bg-clinical-800 text-white"
                      : "border-border-hairline bg-canvas text-ink-secondary hover:border-clinical-300"
                  }`}
                >
                  {isAr ? "كل ٣٠ ثانية (توفير توكنز)" : "Every 30s (Balanced)"}
                </button>
                <button
                  type="button"
                  onClick={() => updatePref("liveSyncIntervalSec", 20)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    prefs.liveSyncIntervalSec === 20
                      ? "border-clinical-700 bg-clinical-800 text-white"
                      : "border-border-hairline bg-canvas text-ink-secondary hover:border-clinical-300"
                  }`}
                >
                  {isAr ? "كل ٢٠ ثانية (أسرع)" : "Every 20s (Faster)"}
                </button>
              </div>
            </div>
          </div>

          {/* Device Security Info Card */}
          <div className="rounded-3xl border border-border-hairline bg-surface p-5 shadow-2xs">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-ink">
              <Smartphone className="h-3.5 w-3.5 text-emerald-700" />
              {isAr ? "أمان الحساب والجهاز" : "Account & Device Lock"}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              {isAr
                ? `حسابك (@${doctor.username}) مربوط بشكل آمن بهذا الجهاز فقط (${doctor.bound_device_label || "جهازك الحالي"}). لتغيير الجهاز تواصل مع الإدارة.`
                : `Your account (@${doctor.username}) is securely locked to this authorized device (${doctor.bound_device_label || "Current Device"}). Contact ASER HAMADA if you ever need a device reset.`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
