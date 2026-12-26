"use client";

import { memo } from "react";
import {
  ShieldCheck,
  Sparkles,
  Globe,
  FolderHeart,
  SlidersHorizontal,
} from "lucide-react";
import type { DoctorAccountProfile, LanguageMode } from "@/types/clinical";
import { UI_COPY } from "@/data/uiStrings";
import { RoomsideLogo } from "@/components/RoomsideLogo";

interface ClinicHeaderProps {
  isRecording: boolean;
  lang: LanguageMode;
  doctor: DoctorAccountProfile | null;
  activePatientName?: string | null;
  onChangeLang: (lang: LanguageMode) => void;
  onOpenPatients: () => void;
  onOpenAskAi: () => void;
  onOpenProfile?: () => void;
}

function getDoctorInitials(name: string): string {
  const parts = name
    .replace(/^dr\.?\s*/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const ClinicHeader = memo(function ClinicHeader({
  isRecording,
  lang,
  doctor,
  activePatientName,
  onChangeLang,
  onOpenPatients,
  onOpenAskAi,
  onOpenProfile,
}: ClinicHeaderProps) {
  const t = UI_COPY[lang];
  const doctorDisplayName = doctor
    ? lang === "ar"
      ? doctor.full_name_ar || doctor.full_name_en || `@${doctor.username}`
      : doctor.full_name_en || `@${doctor.username}`
    : "";
  const doctorDisplaySpecialty = doctor
    ? lang === "ar"
      ? doctor.specialty_ar || doctor.specialty_en
      : doctor.specialty_en
    : "";
  const initials = getDoctorInitials(
    doctor?.full_name_en || doctor?.username || "DR"
  );

  return (
    <header className="sticky top-0 z-30 border-b border-border-hairline/90 bg-surface/85 shadow-[0_1px_16px_-10px_rgba(15,36,34,0.12)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <RoomsideLogo
              size="md"
              className="shadow-[0_6px_16px_-6px_rgba(10,51,48,0.45)]"
            />
            {isRecording && (
              <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
              </span>
            )}
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span
                dir="ltr"
                className="text-lg font-bold tracking-tight text-ink"
              >
                Room<span className="text-clinical-700">side</span>
              </span>
              <span
                dir="ltr"
                className="hidden rounded-full border border-clinical-200/80 bg-gradient-to-r from-clinical-50 to-emerald-50/70 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-clinical-800 uppercase sm:inline-block"
              >
                {t.copilotTag}
              </span>
            </div>
            <span className="text-[11px] font-medium text-ink-muted">
              {t.brandSubtitle}
            </span>
          </div>
        </div>

        {/* Actions: Language Toggle, Ask AI, Privacy, Doctor Profile */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Language Mode Switcher (EN / عربي) */}
          <div
            role="group"
            aria-label="Interface language"
            className="inline-flex items-center rounded-full border border-border-hairline bg-canvas p-0.5 text-xs"
          >
            <span className="hidden items-center px-1.5 text-ink-muted sm:inline-flex">
              <Globe className="h-3.5 w-3.5" />
            </span>
            <button
              type="button"
              onClick={() => onChangeLang("en")}
              className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                lang === "en"
                  ? "bg-clinical-800 text-white shadow-2xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLang("ar")}
              style={{ fontFamily: "var(--font-arabic)" }}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                lang === "ar"
                  ? "bg-clinical-800 text-white shadow-2xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              عربي
            </button>
          </div>

          {doctor && doctor.profile_completed && (
            <>
              <button
                type="button"
                onClick={onOpenPatients}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${
                  activePatientName
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                    : "border-border-strong bg-surface text-ink-secondary hover:border-clinical-300 hover:bg-clinical-50 hover:text-clinical-900"
                }`}
              >
                <FolderHeart
                  className={`h-3.5 w-3.5 ${
                    activePatientName ? "text-emerald-700" : "text-clinical-700"
                  }`}
                />
                <span className="max-w-[110px] truncate">
                  {activePatientName ||
                    (lang === "ar" ? "ملفات المرضى" : "Patients")}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenAskAi}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-clinical-200/90 bg-gradient-to-b from-clinical-50 to-clinical-100/50 px-3.5 py-1.5 text-xs font-semibold text-clinical-900 shadow-[0_1px_2px_rgba(15,92,86,0.06)] transition hover:border-clinical-300 hover:from-clinical-100 hover:to-clinical-100 active:scale-[0.98]"
              >
                <Sparkles className="h-3.5 w-3.5 text-clinical-700" />
                <span className="hidden xs:inline sm:inline">{t.askAiBtn}</span>
              </button>
            </>
          )}

          <div
            className="hidden items-center gap-1.5 rounded-full border border-border-hairline bg-canvas/90 px-3 py-1.5 text-xs text-ink-secondary xl:flex"
            title={t.audioInMemory}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-clinical-600" />
            <span className="font-medium">{t.inMemory}</span>
            <span className="text-border-strong">·</span>
            <span className="text-ink-muted">{t.zeroRetention}</span>
          </div>

          {doctor && doctor.profile_completed && (
            <button
              type="button"
              onClick={onOpenProfile}
              title={
                lang === "ar"
                  ? "ملفي الشخصي وإعدادات التطبيق"
                  : "My Profile & App Settings"
              }
              className="group flex cursor-pointer items-center gap-2.5 rounded-2xl border border-border-hairline/90 bg-surface px-2.5 py-1.5 text-start shadow-[0_2px_8px_-4px_rgba(15,36,34,0.08)] transition hover:border-clinical-300 hover:bg-clinical-50/40 sm:px-3"
            >
              <div className="relative h-9 w-9 shrink-0">
                {doctor.photo_data_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={doctor.photo_data_url}
                    alt={doctorDisplayName}
                    className="h-9 w-9 rounded-full object-cover object-top ring-2 ring-clinical-200 shadow-2xs"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-clinical-700 to-clinical-900 font-mono text-xs font-bold text-white ring-2 ring-clinical-100">
                    {initials}
                  </div>
                )}
                <span
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                  aria-hidden="true"
                />
              </div>
              <div className="hidden flex-col leading-tight md:flex">
                <span className="text-xs font-semibold tracking-tight text-ink group-hover:text-clinical-900 sm:text-sm">
                  {doctorDisplayName}
                </span>
                <span className="text-[11px] text-ink-muted">
                  {doctorDisplaySpecialty}
                </span>
              </div>
              <SlidersHorizontal className="hidden h-3.5 w-3.5 text-ink-muted transition group-hover:text-clinical-700 sm:block" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
});
