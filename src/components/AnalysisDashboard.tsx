"use client";

import { useState } from "react";
import {
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Clock,
  FileText,
  BrainCircuit,
  Languages,
  ChevronDown,
  ChevronUp,
  Stethoscope,
  UserRound,
  BookmarkCheck,
  Award,
  Activity,
  ClipboardCheck,
  MessageSquarePlus,
  CheckCircle2,
  Circle,
  BookOpenCheck,
  ExternalLink,
  ScanLine,
  FlaskConical,
  Pill,
  ShieldAlert,
  HeartPulse,
  MicOff,
} from "lucide-react";
import type {
  ClinicalAnalysis,
  ImportantInfoCategory,
  LanguageMode,
  Likelihood,
  TranscriptLine,
} from "@/types/clinical";
import type { DemoCase } from "@/data/demoCases";
import {
  CATEGORY_LABELS,
  LIKELIHOOD_LABELS,
  UI_COPY,
} from "@/data/uiStrings";
import { AskAiWindow } from "@/components/AskAiWindow";

const CATEGORY_STYLES: Record<
  ImportantInfoCategory,
  { badge: string; border: string }
> = {
  alarm: {
    badge: "bg-alert-bg text-alert-ink border-alert-border",
    border: "border-s-alert-accent",
  },
  symptom: {
    badge: "bg-clinical-50 text-clinical-800 border-clinical-200",
    border: "border-s-clinical-700",
  },
  trigger: {
    badge: "bg-amber-50 text-amber-900 border-amber-200",
    border: "border-s-amber-500",
  },
  relief: {
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    border: "border-s-slate-400",
  },
};

interface AnalysisDashboardProps {
  lang: LanguageMode;
  analysis: ClinicalAnalysis;
  transcript: TranscriptLine[];
  patientHistoryContext?: string;
  isDemoMode: boolean;
  activeDemoId: DemoCase["id"];
  analyzedAt: string;
  onSelectDemo: (id: DemoCase["id"]) => void;
  onNewConsultation: () => void;
}

const LIKELIHOOD_STYLES: Record<
  Likelihood,
  { badge: string; dot: string; bar: string; accentBorder: string }
> = {
  High: {
    badge:
      "bg-clinical-50 text-clinical-800 border-clinical-200 ring-1 ring-clinical-100",
    dot: "bg-clinical-700",
    bar: "bg-clinical-700",
    accentBorder: "border-s-clinical-700",
  },
  Moderate: {
    badge: "bg-amber-50 text-amber-900 border-amber-200/90",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
    accentBorder: "border-s-amber-500",
  },
  Low: {
    badge: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
    bar: "bg-slate-400",
    accentBorder: "border-s-slate-300",
  },
};

export function AnalysisDashboard({
  lang,
  analysis,
  transcript,
  patientHistoryContext = "",
  isDemoMode,
  activeDemoId,
  analyzedAt,
  onSelectDemo,
  onNewConsultation,
}: AnalysisDashboardProps) {
  const [showTranscript, setShowTranscript] = useState(false);
  const [askedPostQuestions, setAskedPostQuestions] = useState<
    Record<number, boolean>
  >({});

  const isAr = lang === "ar";
  const t = UI_COPY[lang];
  const catLabels = CATEGORY_LABELS[lang];
  const likelihoodLabels = LIKELIHOOD_LABELS[lang];

  const diseasesList = Array.isArray(analysis.diseases) ? analysis.diseases : [];
  const isUnclear =
    analysis.understoodClinicalConversation === false ||
    diseasesList.length === 0;
  const alarmFlags =
    (isAr ? analysis.alarmFlagsAr : analysis.alarmFlagsEn) ?? [];
  const hasAlarmFlags = !isUnclear && alarmFlags.length > 0;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      {/* Top Action & Meta Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 font-medium text-emerald-900">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            {t.audioCleared}
          </span>
          <span
            dir="ltr"
            className="inline-flex items-center gap-1.5 rounded-full border border-border-hairline bg-surface px-3 py-1 font-mono text-ink-muted"
          >
            <Clock className="h-3 w-3" />
            {analyzedAt}
          </span>
          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-hairline bg-surface px-3 py-1 font-medium text-ink-secondary transition hover:border-clinical-200 hover:bg-clinical-50 hover:text-clinical-800"
          >
            <Languages className="h-3.5 w-3.5 text-clinical-700" />
            <span>{t.arabicTranscriptBtn}</span>
            {showTranscript ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Demo Variant Toggle (only shown in demo preview mode) */}
          {isDemoMode && (
            <div className="inline-flex items-center rounded-full border border-border-hairline bg-surface p-0.5 text-xs">
              <button
                type="button"
                onClick={() => onSelectDemo("alarm")}
                className={`cursor-pointer rounded-full px-3 py-1 font-medium transition ${
                  activeDemoId === "alarm"
                    ? "bg-alert-bg text-alert-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {t.redFlagView}
              </button>
              <button
                type="button"
                onClick={() => onSelectDemo("routine")}
                className={`cursor-pointer rounded-full px-3 py-1 font-medium transition ${
                  activeDemoId === "routine"
                    ? "bg-clinical-50 text-clinical-800"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {t.routineView}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onNewConsultation}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-clinical-800 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-clinical-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-clinical-600 focus-visible:ring-offset-2"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.newConsultation}
          </button>
        </div>
      </div>

      {/* Collapsible Arabic Transcript Review */}
      {showTranscript && (
        <div className="rounded-2xl border border-border-hairline bg-surface p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-clinical-700 uppercase">
              {t.transcriptReviewTitle}
            </span>
          </div>
          {transcript.length === 0 ? (
            <p className="rounded-xl border border-border-hairline bg-canvas/70 px-4 py-3 text-xs text-ink-muted">
              {isAr
                ? "لم يتم التقاط حوار مسموع واضح لتفريغه في هذا التسجيل."
                : "No clear spoken dialogue was captured in this recording."}
            </p>
          ) : (
            <div
              dir="rtl"
              style={{ fontFamily: "var(--font-arabic)" }}
              className="grid grid-cols-1 gap-2.5 md:grid-cols-2"
            >
              {transcript.map((line) => {
                const isDoctor = line.speaker === "doctor";
                const speakerDisplayAr = isDoctor ? "الطبيب" : "المريض";
                return (
                  <div
                    key={line.id}
                    className={`rounded-xl border p-3 text-xs ${
                      isDoctor
                        ? "border-clinical-200/70 bg-clinical-50/40"
                        : "border-border-hairline bg-canvas/70"
                    }`}
                  >
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-ink-muted">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isDoctor ? "text-clinical-800" : "text-ink"
                        }`}
                      >
                        {isDoctor ? (
                          <Stethoscope className="h-3 w-3 text-clinical-700" />
                        ) : (
                          <UserRound className="h-3 w-3 text-ink-muted" />
                        )}
                        {speakerDisplayAr}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {line.isOverlap && (
                          <span className="rounded-full border border-slate-300 bg-white/90 px-1.5 py-0.5 text-[9px] font-semibold text-slate-700">
                            {isAr ? "تداخل صوتي" : "Simultaneous"}
                          </span>
                        )}
                        <span dir="ltr" className="font-mono">
                          {line.timestamp}
                        </span>
                      </div>
                    </div>
                    <p className="leading-relaxed text-ink">{line.textAr}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 1. Conditional Alarm Flags Banner */}
      {hasAlarmFlags && (
        <div
          role="alert"
          className="rounded-2xl border border-alert-border border-s-4 border-s-alert-accent bg-alert-bg px-5 py-4 shadow-[0_6px_24px_-12px_rgba(220,38,38,0.22)]"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-100 text-alert-accent">
              <AlertTriangle className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wider text-alert-accent uppercase">
                {t.alarmBannerTitle}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {alarmFlags.map((flag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded-lg border border-red-200/90 bg-white/90 px-2.5 py-1 text-xs font-semibold text-alert-ink"
                  >
                    {flag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace: Conclusion + 5 Expected Diseases | Ask AI Window */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* PRIMARY COLUMN (8 cols) */}
        <div className="space-y-6 lg:col-span-8">
          {isUnclear ? (
            <div className="overflow-hidden rounded-2xl border border-amber-200 bg-surface shadow-[0_8px_28px_-14px_rgba(180,83,9,0.18)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50/90 px-5 py-3">
                <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-amber-950">
                  <ShieldAlert className="h-4 w-4 text-amber-700" />
                  {t.unclearBadge}
                </span>
              </div>

              <div className="p-6 sm:p-7">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-800">
                    <MicOff className="h-5 w-5" />
                  </div>
                  <div className="space-y-2.5">
                    <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
                      {t.unclearTitle}
                    </h2>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {isAr
                        ? analysis.unclearReasonAr || t.unclearDefaultReason
                        : analysis.unclearReasonEn || t.unclearDefaultReason}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-2 rounded-xl border border-border-hairline bg-canvas/70 p-4">
                  <div className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-secondary">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-clinical-700" />
                    <span>{t.unclearTip1}</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-secondary">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-clinical-700" />
                    <span>{t.unclearTip2}</span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onNewConsultation}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-clinical-800 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-clinical-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-clinical-600 focus-visible:ring-offset-2"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t.unclearRetryBtn}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* 2. Consultation Conclusion Card */}
          <div className="rounded-2xl border border-border-hairline bg-surface p-6 shadow-[0_2px_14px_-6px_rgba(15,36,34,0.07)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-clinical-700 uppercase">
                <FileText className="h-3.5 w-3.5" />
                {t.conclusionTitle}
              </span>
              <span className="text-[11px] text-ink-muted">
                {t.conclusionMeta}
              </span>
            </div>

            <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-ink sm:text-xl">
              {isAr ? analysis.chiefComplaintAr : analysis.chiefComplaintEn}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
              {isAr ? analysis.conclusionAr : analysis.conclusionEn}
            </p>

            {/* Important Info Mentioned by Patient */}
            <div className="mt-5 border-t border-border-hairline pt-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-amber-800 uppercase">
                  <BookmarkCheck className="h-3.5 w-3.5 text-amber-700" />
                  {t.importantInConclusion}
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900 ring-1 ring-amber-200">
                  {analysis.importantPatientInfo.length} {t.markedStatements}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(analysis.importantPatientInfo ?? []).map((info) => {
                  const cat =
                    CATEGORY_STYLES[info.category] ?? CATEGORY_STYLES.symptom;
                  return (
                    <div
                      key={info.id}
                      className={`rounded-xl border border-border-hairline border-s-4 ${cat.border} bg-canvas/65 p-3.5`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cat.badge}`}
                          >
                            {catLabels[info.category]}
                          </span>
                        </div>
                        <span
                          dir="ltr"
                          className="font-mono text-[10px] text-ink-muted"
                        >
                          {info.timestamp}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-semibold leading-snug text-ink">
                        {isAr ? info.summaryAr : info.summaryEn}
                      </p>
                      <p
                        dir="rtl"
                        style={{ fontFamily: "var(--font-arabic)" }}
                        className="mt-1.5 rounded-lg bg-surface px-2.5 py-1.5 text-[11px] leading-relaxed text-ink-secondary ring-1 ring-border-hairline/70"
                      >
                        &ldquo;{info.quoteAr}&rdquo;
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Main Disease Suggestion (Spotlight #1) + Other Compatible Suggestions (#2-#5) */}
          {(() => {
            const primaryDisease = diseasesList[0];
            const otherDiseases = diseasesList.slice(1, 5);
            if (!primaryDisease) return null;

            const primaryStyle =
              LIKELIHOOD_STYLES[primaryDisease.likelihood] ??
              LIKELIHOOD_STYLES.High;
            const primarySymptoms =
              (isAr
                ? primaryDisease.matchingSymptomsAr
                : primaryDisease.matchingSymptomsEn) ?? [];
            const painPattern = isAr
              ? primaryDisease.painPatternAr
              : primaryDisease.painPatternEn;
            const nextStep = isAr
              ? primaryDisease.recommendedNextStepAr
              : primaryDisease.recommendedNextStepEn;

            return (
              <div className="space-y-5">
                {/* MAIN DISEASE SUGGESTION HERO CARD */}
                <article className="overflow-hidden rounded-2xl border border-clinical-200 bg-surface shadow-[0_10px_34px_-16px_rgba(13,71,67,0.2)]">
                  {/* Top Spotlight Header Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-clinical-200/80 bg-clinical-900 px-5 py-3 text-white">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide">
                      <Award className="h-4 w-4 text-clinical-200" />
                      {t.primarySuggestionBadge}
                    </span>
                    <span
                      dir="ltr"
                      className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-clinical-100"
                    >
                      #01 · {primaryDisease.confidenceRate}%
                    </span>
                  </div>

                  <div className="p-6">
                    {/* Disease Title (Always English) + Large Confidence Score */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${primaryStyle.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${primaryStyle.dot}`}
                            />
                            {likelihoodLabels[primaryDisease.likelihood]}
                          </span>
                          {primaryDisease.guidelineSource && (
                            <span
                              dir="ltr"
                              className="inline-flex items-center gap-1.5 rounded-full border border-clinical-200 bg-canvas px-2.5 py-0.5 font-mono text-[10px] font-semibold text-clinical-800"
                            >
                              <BookOpenCheck className="h-3 w-3 text-clinical-700" />
                              {primaryDisease.guidelineSource}
                            </span>
                          )}
                        </div>
                        <h3
                          dir="ltr"
                          style={{ fontFamily: "var(--font-sans)" }}
                          className="text-xl font-bold tracking-tight text-ink sm:text-2xl"
                        >
                          {primaryDisease.condition}
                        </h3>
                      </div>

                      <div className="flex flex-col items-start rounded-2xl border border-clinical-200/90 bg-gradient-to-b from-clinical-50 to-clinical-100/50 px-4 py-2.5 shadow-2xs sm:items-end">
                        <span className="text-[10px] font-semibold tracking-wider text-clinical-700 uppercase">
                          {t.primaryConfidenceLabel}
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono text-3xl font-bold tracking-tight text-clinical-900 tabular-nums"
                        >
                          {primaryDisease.confidenceRate}%
                        </span>
                      </div>
                    </div>

                    {/* Prominent Confidence Bar */}
                    <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-clinical-100/80 p-0.5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-clinical-800 via-clinical-700 to-clinical-600 transition-all duration-500"
                        style={{ width: `${primaryDisease.confidenceRate}%` }}
                      />
                    </div>

                    {/* Complaint & Pain Pattern */}
                    {painPattern && (
                      <div className="mt-4 rounded-xl border border-border-hairline bg-canvas/70 px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-ink-secondary uppercase">
                          <Activity className="h-3.5 w-3.5 text-clinical-700" />
                          {t.painPatternLabel}
                        </span>
                        <p className="mt-1 text-xs leading-relaxed text-ink sm:text-[13px]">
                          {painPattern}
                        </p>
                      </div>
                    )}

                    {/* Doctor-Level Full Conversation Clinical Reasoning */}
                    <div className="mt-3 rounded-xl border border-clinical-200/70 bg-clinical-50/45 px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-clinical-800 uppercase">
                        <BrainCircuit className="h-3.5 w-3.5 text-clinical-700" />
                        {t.fullAnalysisLabel}
                      </span>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink sm:text-[13px]">
                        {isAr
                          ? primaryDisease.reasoningAr
                          : primaryDisease.reasoningEn}
                      </p>
                    </div>

                    {/* Suggested Clinical Next Step */}
                    {nextStep && (
                      <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-border-hairline bg-surface px-4 py-3">
                        <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-clinical-700" />
                        <div>
                          <span className="text-[11px] font-semibold tracking-wider text-clinical-700 uppercase">
                            {t.nextStepLabel}
                          </span>
                          <p className="mt-0.5 text-xs font-medium leading-relaxed text-ink-secondary">
                            {nextStep}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Matching Evidence Pills */}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {primarySymptoms.map((symptom, sIdx) => (
                        <span
                          key={sIdx}
                          className="inline-flex items-center rounded-full border border-clinical-200/80 bg-clinical-50/70 px-3 py-1 text-[11px] font-medium text-clinical-900"
                        >
                          {symptom}
                        </span>
                      ))}
                    </div>

                    {/* Live Verified NIH PubMed / MEDLINE Evidence */}
                    {primaryDisease.pubmedReferences &&
                      primaryDisease.pubmedReferences.length > 0 && (
                        <div className="mt-4 border-t border-border-hairline pt-3.5">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-clinical-700 uppercase">
                            <BookOpenCheck className="h-3.5 w-3.5" />
                            {t.pubmedEvidenceLabel}
                          </span>
                          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {primaryDisease.pubmedReferences.map((ref) => (
                              <a
                                key={ref.pmid}
                                href={ref.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                dir="ltr"
                                className="group flex flex-col justify-between rounded-xl border border-border-hairline bg-canvas/65 px-3 py-2 text-left transition hover:border-clinical-200 hover:bg-clinical-50/40"
                              >
                                <span className="line-clamp-2 text-[11px] font-semibold leading-snug text-ink group-hover:text-clinical-800">
                                  {ref.title}
                                </span>
                                <span className="mt-1.5 inline-flex items-center justify-between gap-2 font-mono text-[10px] text-ink-muted">
                                  <span>
                                    {ref.journal}
                                    {ref.year ? ` · ${ref.year}` : ""} · PMID{" "}
                                    {ref.pmid}
                                  </span>
                                  <ExternalLink className="h-3 w-3 shrink-0 text-clinical-700" />
                                </span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                </article>

                {/* OTHER COMPATIBLE SUGGESTIONS (#02 - #05) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <BrainCircuit className="h-4 w-4 text-clinical-700" />
                      <h3 className="text-xs font-semibold tracking-wider text-ink-secondary uppercase">
                        {t.otherSuggestionsTitle}
                      </h3>
                    </div>
                    <span className="hidden text-[11px] text-ink-muted sm:inline">
                      {t.otherSuggestionsSub}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {otherDiseases.map((disease, idx) => {
                      const rank = idx + 2;
                      const style =
                        LIKELIHOOD_STYLES[disease.likelihood] ??
                        LIKELIHOOD_STYLES.Moderate;
                      const symptoms =
                        (isAr
                          ? disease.matchingSymptomsAr
                          : disease.matchingSymptomsEn) ?? [];

                      return (
                        <article
                          key={disease.condition}
                          className={`flex flex-col justify-between rounded-2xl border border-border-hairline border-s-4 ${style.accentBorder} bg-surface p-4.5 shadow-[0_2px_10px_-6px_rgba(15,36,34,0.06)] transition hover:border-border-strong`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  dir="ltr"
                                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-canvas font-mono text-[11px] font-semibold text-ink-muted ring-1 ring-border-hairline"
                                >
                                  {String(rank).padStart(2, "0")}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                                  />
                                  {likelihoodLabels[disease.likelihood]}
                                </span>
                              </div>
                              <span
                                dir="ltr"
                                className="font-mono text-base font-bold tracking-tight text-ink tabular-nums"
                              >
                                {disease.confidenceRate}%
                              </span>
                            </div>

                            {/* Disease name strictly kept in English */}
                            <h4
                              dir="ltr"
                              style={{ fontFamily: "var(--font-sans)" }}
                              className="mt-2.5 text-sm font-semibold tracking-tight text-ink sm:text-[15px]"
                            >
                              {disease.condition}
                            </h4>

                            {disease.guidelineSource && (
                              <p
                                dir="ltr"
                                className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] font-medium text-clinical-700"
                              >
                                <BookOpenCheck className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  {disease.guidelineSource}
                                </span>
                              </p>
                            )}

                            {/* Confidence Rate Bar */}
                            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                                style={{ width: `${disease.confidenceRate}%` }}
                              />
                            </div>

                            {/* Why AI Considered This */}
                            <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
                              {isAr ? disease.reasoningAr : disease.reasoningEn}
                            </p>
                          </div>

                          {/* Matching Symptoms */}
                          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border-hairline/70 pt-2.5">
                            {symptoms.map((symptom, sIdx) => (
                              <span
                                key={sIdx}
                                className="inline-flex items-center rounded-md border border-border-hairline bg-canvas/70 px-2 py-0.5 text-[10px] font-medium text-ink-muted"
                              >
                                {symptom}
                              </span>
                            ))}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>

                {/* DIALOGUE-SPECIFIC FOLLOW-UP QUESTIONS */}
                {(() => {
                  const followUps = isAr
                    ? analysis.followUpQuestionsAr
                    : analysis.followUpQuestionsEn;
                  if (!followUps || followUps.length === 0) return null;

                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-2">
                          <MessageSquarePlus className="h-4 w-4 text-clinical-700" />
                          <h3 className="text-xs font-semibold tracking-wider text-ink-secondary uppercase">
                            {t.postFollowUpTitle}
                          </h3>
                        </div>
                        <span className="hidden text-[11px] text-ink-muted sm:inline">
                          {t.postFollowUpSub}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {followUps.map((qText, qIdx) => {
                          const isAsked = Boolean(askedPostQuestions[qIdx]);
                          return (
                            <button
                              key={qIdx}
                              type="button"
                              onClick={() =>
                                setAskedPostQuestions((prev) => ({
                                  ...prev,
                                  [qIdx]: !prev[qIdx],
                                }))
                              }
                              className={`group flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-start transition ${
                                isAsked
                                  ? "border-clinical-200 bg-clinical-50/50 opacity-75"
                                  : "border-border-hairline bg-surface hover:border-clinical-200 hover:bg-clinical-50/25"
                              }`}
                            >
                              <span className="mt-0.5 shrink-0">
                                {isAsked ? (
                                  <CheckCircle2 className="h-4.5 w-4.5 text-clinical-700" />
                                ) : (
                                  <Circle className="h-4.5 w-4.5 text-border-strong group-hover:text-clinical-600" />
                                )}
                              </span>
                              <p
                                className={`text-xs font-semibold leading-relaxed sm:text-[13px] ${
                                  isAsked
                                    ? "text-ink-muted line-through"
                                    : "text-ink"
                                }`}
                              >
                                {qText}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* 4. WHAT TO DO NEXT FOR THE PATIENT (Imaging/Sonar, Labs, Medications, Lifestyle) */}
                {analysis.managementPlan && (
                  <div className="overflow-hidden rounded-2xl border border-clinical-200 bg-surface shadow-[0_6px_26px_-14px_rgba(13,71,67,0.16)]">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-clinical-200/80 bg-clinical-50/80 px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-clinical-800 text-white shadow-2xs">
                          <ClipboardCheck className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold tracking-tight text-ink sm:text-base">
                            {t.nextPlanTitle}
                          </h3>
                          <p className="text-[11px] text-ink-secondary">
                            {t.nextPlanSub}
                          </p>
                        </div>
                      </div>
                      <span
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 rounded-full border border-clinical-200 bg-surface px-3 py-1 font-mono text-[10px] font-semibold text-clinical-800"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-clinical-700" />
                        Guideline &amp; FDA Verified
                      </span>
                    </div>

                    <div className="space-y-6 p-5 sm:p-6">
                      {/* 0. Personalized Comorbidity, Pregnancy, Hepatic/Renal & Drug-Interaction Guard */}
                      {(() => {
                        const safetyAlerts = isAr
                          ? analysis.managementPlan.patientSafetyAlertsAr
                          : analysis.managementPlan.patientSafetyAlertsEn;
                        if (!safetyAlerts || safetyAlerts.length === 0) {
                          return null;
                        }
                        return (
                          <div className="rounded-xl border border-amber-300/90 border-s-4 border-s-amber-600 bg-amber-50/80 p-4">
                            <h4 className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-amber-950 uppercase">
                              <ShieldAlert className="h-4 w-4 text-amber-700" />
                              {t.safetyGuardTitle}
                            </h4>
                            <ul className="mt-2 space-y-1.5">
                              {safetyAlerts.map((alertText, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-start gap-2 text-xs font-medium leading-relaxed text-amber-950"
                                >
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-700" />
                                  <span>{alertText}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })()}

                      {/* A. Imaging, Sonar, X-Ray & Endoscopy */}
                      {analysis.managementPlan.imagingAndProcedures.length >
                        0 && (
                        <div className="space-y-2.5">
                          <h4 className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-sky-900 uppercase">
                            <ScanLine className="h-4 w-4 text-sky-700" />
                            {t.planImagingTitle}
                          </h4>
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            {analysis.managementPlan.imagingAndProcedures.map(
                              (img, idx) => {
                                const isUrgent = img.urgency === "Urgent";
                                return (
                                  <div
                                    key={idx}
                                    className={`rounded-xl border border-s-4 p-4 ${
                                      isUrgent
                                        ? "border-alert-border/80 border-s-alert-accent bg-alert-bg/25"
                                        : "border-border-hairline border-s-sky-600 bg-canvas/60"
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <h5
                                        dir="ltr"
                                        style={{ fontFamily: "var(--font-sans)" }}
                                        className="text-xs font-bold text-ink sm:text-sm"
                                      >
                                        {img.name}
                                      </h5>
                                      <span
                                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                          isUrgent
                                            ? "border-alert-border bg-alert-bg text-alert-ink"
                                            : "border-sky-200 bg-sky-50 text-sky-900"
                                        }`}
                                      >
                                        {isUrgent
                                          ? t.planUrgentBadge
                                          : t.planRoutineBadge}
                                      </span>
                                    </div>
                                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                                      {isAr ? img.purposeAr : img.purposeEn}
                                    </p>
                                    <div className="mt-2.5 rounded-lg bg-surface px-2.5 py-1.5 text-[11px] text-ink-secondary ring-1 ring-border-hairline/70">
                                      <span className="font-semibold text-clinical-800">
                                        {t.planPrepLabel}{" "}
                                      </span>
                                      {isAr ? img.prepNoteAr : img.prepNoteEn}
                                    </div>
                                    <p
                                      dir="ltr"
                                      className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-clinical-700"
                                    >
                                      <BookOpenCheck className="h-3 w-3 shrink-0" />
                                      {img.guidelineBasis}
                                    </p>
                                  </div>
                                );
                              }
                            )}
                          </div>
                        </div>
                      )}

                      {/* B. Laboratory Workup */}
                      {analysis.managementPlan.labTests.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-clinical-800 uppercase">
                            <FlaskConical className="h-4 w-4 text-clinical-700" />
                            {t.planLabsTitle}
                          </h4>
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            {analysis.managementPlan.labTests.map((lab, idx) => {
                              const isUrgent = lab.urgency === "Urgent";
                              return (
                                <div
                                  key={idx}
                                  className={`rounded-xl border border-s-4 p-4 ${
                                    isUrgent
                                      ? "border-alert-border/80 border-s-alert-accent bg-alert-bg/20"
                                      : "border-border-hairline border-s-clinical-700 bg-canvas/60"
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <h5
                                      dir="ltr"
                                      style={{ fontFamily: "var(--font-sans)" }}
                                      className="text-xs font-bold text-ink sm:text-sm"
                                    >
                                      {lab.name}
                                    </h5>
                                    <span
                                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                        isUrgent
                                          ? "border-alert-border bg-alert-bg text-alert-ink"
                                          : "border-clinical-200 bg-clinical-50 text-clinical-800"
                                      }`}
                                    >
                                      {isUrgent
                                        ? t.planUrgentBadge
                                        : t.planRoutineBadge}
                                    </span>
                                  </div>
                                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                                    {isAr ? lab.purposeAr : lab.purposeEn}
                                  </p>
                                  <div className="mt-2.5 rounded-lg bg-surface px-2.5 py-1.5 text-[11px] text-ink-secondary ring-1 ring-border-hairline/70">
                                    <span className="font-semibold text-clinical-800">
                                      {t.planPrepLabel}{" "}
                                    </span>
                                    {isAr ? lab.prepNoteAr : lab.prepNoteEn}
                                  </div>
                                  <p
                                    dir="ltr"
                                    className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-clinical-700"
                                  >
                                    <BookOpenCheck className="h-3 w-3 shrink-0" />
                                    {lab.guidelineBasis}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* C. Evidence-Based Medications (FDA & Guideline Verified) */}
                      {analysis.managementPlan.medications.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-900 uppercase">
                            <Pill className="h-4 w-4 text-emerald-700" />
                            {t.planMedsTitle}
                          </h4>
                          <div className="space-y-3">
                            {analysis.managementPlan.medications.map(
                              (med, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-xl border border-border-hairline border-s-4 border-s-emerald-700 bg-canvas/55 p-4"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h5
                                        dir="ltr"
                                        style={{ fontFamily: "var(--font-sans)" }}
                                        className="text-sm font-bold text-ink"
                                      >
                                        {med.genericName}
                                      </h5>
                                      <span
                                        dir="ltr"
                                        className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-900"
                                      >
                                        {med.drugClass}
                                      </span>
                                    </div>

                                    {med.fdaLabelUrl && (
                                      <a
                                        href={med.fdaLabelUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        dir="ltr"
                                        className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-900 transition hover:bg-amber-100"
                                      >
                                        <ShieldCheck className="h-3 w-3 shrink-0 text-amber-700" />
                                        {t.planFdaVerified}
                                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                      </a>
                                    )}
                                  </div>

                                  <p className="mt-2 text-xs font-semibold leading-relaxed text-ink">
                                    {isAr
                                      ? med.typicalRegimenAr
                                      : med.typicalRegimenEn}
                                  </p>
                                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                                    {isAr ? med.indicationAr : med.indicationEn}
                                  </p>

                                  {/* Mandatory Safety & Contraindication Box */}
                                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-amber-950">
                                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                                    <div>
                                      <span className="font-semibold">
                                        {t.planSafetyLabel}{" "}
                                      </span>
                                      {isAr
                                        ? med.safetyWarningAr
                                        : med.safetyWarningEn}
                                    </div>
                                  </div>

                                  <p
                                    dir="ltr"
                                    className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-clinical-700"
                                  >
                                    <BookOpenCheck className="h-3 w-3 shrink-0" />
                                    {med.guidelineBasis}
                                  </p>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {/* D. Diet, Lifestyle & Warning Precautions */}
                      {(() => {
                        const lifestyleItems = isAr
                          ? analysis.managementPlan.lifestyleAndPrecautionsAr
                          : analysis.managementPlan.lifestyleAndPrecautionsEn;
                        if (!lifestyleItems || lifestyleItems.length === 0)
                          return null;
                        return (
                          <div className="space-y-2.5">
                            <h4 className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-ink-secondary uppercase">
                              <HeartPulse className="h-4 w-4 text-clinical-700" />
                              {t.planLifestyleTitle}
                            </h4>
                            <ul className="space-y-2 rounded-xl border border-border-hairline bg-canvas/60 p-4">
                              {lifestyleItems.map((item, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-secondary"
                                >
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-clinical-700" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })()}

                      {/* Clinical Responsibility Footer */}
                      <p className="border-t border-border-hairline pt-3 text-[11px] text-ink-muted">
                        {t.nextPlanDisclaimer}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
            </>
          )}
        </div>

        {/* SECONDARY COLUMN (4 cols): Sticky Ask Roomside AI Window */}
        <div className="lg:col-span-4">
          <AskAiWindow
            analysis={analysis}
            transcript={transcript}
            patientHistoryContext={patientHistoryContext}
            lang={lang}
            variant="panel"
          />
        </div>
      </div>
    </section>
  );
}
