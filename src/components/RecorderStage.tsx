"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Trash2,
  ShieldCheck,
  Sparkles,
  Languages,
  BookOpenCheck,
  AlertTriangle,
  Stethoscope,
  MessageSquarePlus,
  CheckCircle2,
  Circle,
  UserRound,
  BookmarkCheck,
  ClipboardList,
  RefreshCw,
} from "lucide-react";
import type {
  ClinicalActionCategory,
  DoctorAccountProfile,
  ImportantInfoCategory,
  ImportantPatientInfo,
  LanguageMode,
  LiveSuggestedAction,
  LiveSuggestedQuestion,
  SessionPhase,
  TranscriptLine,
} from "@/types/clinical";
import type { DemoCase } from "@/data/demoCases";
import {
  ACTION_CATEGORY_LABELS,
  CATEGORY_LABELS,
  UI_COPY,
} from "@/data/uiStrings";

interface RecorderStageProps {
  lang: LanguageMode;
  doctor: DoctorAccountProfile | null;
  phase: Exclude<SessionPhase, "results" | "patients">;
  elapsedSeconds: number;
  audioLevels: number[];
  micNotice: string | null;
  errorNotice: string | null;
  isLiveMicActive: boolean;
  isLiveSyncing: boolean;
  transcript: TranscriptLine[];
  importantPatientInfo: ImportantPatientInfo[];
  liveQuestions: LiveSuggestedQuestion[];
  liveActions: LiveSuggestedAction[];
  onMarkQuestionAsked?: (questionText: string) => void;
  onMarkActionPlanned?: (actionText: string) => void;
  onManualSync?: () => void;
  onStartRecording: () => void;
  onStopAndAnalyze: () => void;
  onDiscardRecording: () => void;
  onPreviewCase: (caseId: DemoCase["id"]) => void;
}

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

const ACTION_CATEGORY_STYLES: Record<
  ClinicalActionCategory,
  { badge: string; border: string }
> = {
  urgent: {
    badge: "bg-alert-bg text-alert-ink border-alert-border",
    border: "border-s-alert-accent",
  },
  endoscopy: {
    badge: "bg-purple-50 text-purple-900 border-purple-200",
    border: "border-s-purple-600",
  },
  imaging: {
    badge: "bg-sky-50 text-sky-900 border-sky-200",
    border: "border-s-sky-600",
  },
  lab: {
    badge: "bg-clinical-50 text-clinical-800 border-clinical-200",
    border: "border-s-clinical-700",
  },
  exam: {
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    border: "border-s-slate-500",
  },
};

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function RecorderStage({
  lang,
  doctor,
  phase,
  elapsedSeconds,
  audioLevels,
  micNotice,
  errorNotice,
  isLiveMicActive,
  isLiveSyncing,
  transcript,
  importantPatientInfo,
  liveQuestions,
  liveActions,
  onMarkQuestionAsked,
  onMarkActionPlanned,
  onManualSync,
  onStartRecording,
  onStopAndAnalyze,
  onDiscardRecording,
  onPreviewCase,
}: RecorderStageProps) {
  const [askedLive, setAskedLive] = useState<Record<string, boolean>>({});
  const [plannedActions, setPlannedActions] = useState<Record<string, boolean>>(
    {}
  );
  const transcriptScrollRef = useRef<HTMLDivElement | null>(null);
  const t = UI_COPY[lang];
  const catLabels = CATEGORY_LABELS[lang];
  const actionCatLabels = ACTION_CATEGORY_LABELS[lang];
  const isAr = lang === "ar";

  useEffect(() => {
    if (phase === "recording" && transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollTop =
        transcriptScrollRef.current.scrollHeight;
    }
  }, [phase, transcript.length, elapsedSeconds]);

  const toggleLiveQuestion = (q: LiveSuggestedQuestion) => {
    setAskedLive((prev) => {
      const nextVal = !prev[q.id];
      if (nextVal && onMarkQuestionAsked) {
        onMarkQuestionAsked(`${q.questionEn} (${q.questionAr})`);
      }
      return { ...prev, [q.id]: nextVal };
    });
  };

  const toggleLiveAction = (a: LiveSuggestedAction) => {
    setPlannedActions((prev) => {
      const nextVal = !prev[a.id];
      if (nextVal && onMarkActionPlanned) {
        onMarkActionPlanned(`${a.actionEn} (${a.actionAr})`);
      }
      return { ...prev, [a.id]: nextVal };
    });
  };

  if (phase === "analyzing") {
    return (
      <section className="mx-auto w-full max-w-7xl space-y-6">
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-clinical-200 bg-clinical-50/70 px-5 py-4 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-clinical-600 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-clinical-700" />
            </span>
            <div>
              <p className="text-sm font-semibold text-clinical-900">
                {t.analyzingTitle}
              </p>
              <p className="text-xs text-clinical-700">{t.analyzingSub}</p>
            </div>
          </div>
          <span
            dir="ltr"
            className="rounded-full bg-white/80 px-3 py-1 font-mono text-xs font-medium text-clinical-800 ring-1 ring-clinical-200"
          >
            Rome IV · ACG
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="h-44 animate-pulse rounded-2xl border border-border-hairline bg-surface p-6">
              <div className="h-3 w-36 rounded bg-surface-subtle" />
              <div className="mt-3 h-5 w-3/4 rounded bg-surface-subtle" />
              <div className="mt-3 h-3 w-full rounded bg-surface-subtle" />
              <div className="mt-2 h-3 w-5/6 rounded bg-surface-subtle" />
            </div>
            <div className="space-y-3">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-32 animate-pulse rounded-2xl border border-border-hairline bg-surface p-5"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-48 rounded bg-surface-subtle" />
                    <div className="h-6 w-20 rounded-full bg-surface-subtle" />
                  </div>
                  <div className="mt-3 h-2 w-full rounded-full bg-surface-subtle" />
                  <div className="mt-3 h-3 w-11/12 rounded bg-surface-subtle" />
                </div>
              ))}
            </div>
          </div>
          <div className="h-[540px] animate-pulse rounded-2xl border border-border-hairline bg-surface p-5 lg:col-span-4" />
        </div>
      </section>
    );
  }

  if (phase === "recording") {
    const visibleTranscript = transcript;
    const visibleImportantInfo = importantPatientInfo;

    return (
      <section className="mx-auto w-full max-w-7xl space-y-5">
        {/* Top Live Recording Control Bar */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-clinical-200 bg-surface px-5 py-4 shadow-[0_10px_32px_-16px_rgba(15,76,70,0.16)] lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-900">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600" />
              </span>
              {t.recordingLive}
            </div>

            <div
              dir="ltr"
              className="font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums"
            >
              {formatTimer(elapsedSeconds)}
            </div>

            {/* Compact Live Waveform */}
            <div
              className="hidden h-9 items-center gap-1 rounded-xl border border-border-hairline bg-canvas px-3 sm:flex"
              aria-label="Live consultation audio waveform"
            >
              {audioLevels.slice(0, 16).map((level, idx) => (
                <span
                  key={idx}
                  className="w-1 rounded-full bg-clinical-600/85 transition-all duration-100"
                  style={{
                    height: `${Math.max(20, Math.min(100, Math.round(level * 100)))}%`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isLiveMicActive ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-900">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-600" />
                {micNotice
                  ? isAr
                    ? "الميكروفون غير متصل"
                    : "Microphone Unavailable"
                  : isAr
                    ? "جاري تفعيل الميكروفون..."
                    : "Connecting Microphone..."}
              </span>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-clinical-200 bg-clinical-50 px-3 py-1 text-[11px] font-medium text-clinical-800">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isLiveSyncing
                        ? "animate-ping bg-clinical-600"
                        : "bg-clinical-600"
                    }`}
                  />
                  {isLiveSyncing
                    ? isAr
                      ? "جاري تحديث التحليل المباشر..."
                      : "Syncing live transcript..."
                    : isAr
                      ? "الاستماع الذكي مفعّل"
                      : "Live Listener Active"}
                </span>
                {onManualSync && elapsedSeconds >= 3 && (
                  <button
                    type="button"
                    disabled={isLiveSyncing}
                    onClick={onManualSync}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-secondary transition hover:border-clinical-600 hover:text-clinical-800 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${isLiveSyncing ? "animate-spin" : ""}`}
                    />
                    {t.syncNowBtn}
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onDiscardRecording}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-medium text-ink-secondary transition hover:bg-canvas hover:text-ink"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.discard}
            </button>

            <button
              type="button"
              onClick={onStopAndAnalyze}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-alert-accent px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              {t.stopAnalyze}
            </button>
          </div>
        </div>

        {micNotice && (
          <p className="px-1 text-xs text-ink-muted">{micNotice}</p>
        )}

        {/* Main 2-Column Live Recording Workspace */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* LEFT (6 cols): Live Arabic Transcript (always RTL Arabic) */}
          <div className="flex flex-col rounded-2xl border border-border-hairline bg-surface shadow-[0_4px_20px_-10px_rgba(15,36,34,0.08)] lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-hairline px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-clinical-700" />
                <h2 className="text-sm font-semibold text-ink">
                  {t.liveTranscriptTitle}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full border border-clinical-200 bg-clinical-50 px-2.5 py-0.5 text-[11px] font-medium text-clinical-800">
                  {t.liveTranscriptBadge}
                </span>
              </div>
            </div>

            <div
              ref={transcriptScrollRef}
              dir="rtl"
              style={{ fontFamily: "var(--font-arabic)" }}
              className="max-h-[560px] flex-1 space-y-3.5 overflow-y-auto p-5"
            >
              {visibleTranscript.map((line) => {
                const isDoctor = line.speaker === "doctor";
                const speakerDisplayAr = isDoctor
                  ? doctor?.full_name_ar || doctor?.full_name_en || "الطبيب"
                  : "المريض";

                return (
                  <div
                    key={line.id}
                    className={`rounded-2xl border p-4 transition ${
                      isDoctor
                        ? "border-clinical-200/80 bg-clinical-50/45"
                        : line.hasImportantInfo
                          ? "border-amber-200/90 bg-amber-50/35"
                          : "border-border-hairline bg-canvas/70"
                    }`}
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          isDoctor ? "text-clinical-800" : "text-ink"
                        }`}
                      >
                        {isDoctor ? (
                          <Stethoscope className="h-3.5 w-3.5 text-clinical-700" />
                        ) : (
                          <UserRound className="h-3.5 w-3.5 text-ink-muted" />
                        )}
                        {speakerDisplayAr}
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {line.isOverlap && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                            {isAr ? "تداخل صوتي" : "Simultaneous"}
                          </span>
                        )}
                        {line.hasImportantInfo && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                            <BookmarkCheck className="h-3 w-3 text-amber-700" />
                            {t.markedBadge}
                          </span>
                        )}
                        <span
                          dir="ltr"
                          className="font-mono text-[11px] text-ink-muted"
                        >
                          {line.timestamp}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed font-medium text-ink sm:text-[15px]">
                      {line.textAr}
                    </p>
                  </div>
                );
              })}

              {/* Live Listening Indicator */}
              <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-clinical-200 bg-clinical-50/30 px-4 py-3 text-xs font-medium text-clinical-800">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-clinical-600 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-clinical-700" />
                </span>
                <span>{t.listeningLiveAr}</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border-hairline bg-canvas/50 px-5 py-2.5 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-clinical-600" />
                {t.audioInMemory}
              </span>
              <span dir="ltr" className="font-mono">
                {visibleTranscript.length} / {transcript.length} {t.utterances}
              </span>
            </div>
          </div>

          {/* RIGHT (6 cols): Important Patient Info + Suggested Questions */}
          <div className="space-y-5 lg:col-span-6">
            {/* TOP RIGHT: Important Info Marked from Patient */}
            <div className="rounded-2xl border border-amber-200/80 bg-surface shadow-[0_4px_20px_-10px_rgba(15,36,34,0.08)]">
              <div className="flex items-center justify-between border-b border-border-hairline px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                    <BookmarkCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      {t.importantPatientTitle}
                    </h2>
                    <p className="text-[11px] text-ink-muted">
                      {t.importantPatientSub}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900 ring-1 ring-amber-200">
                  {visibleImportantInfo.length} {t.markedCount}
                </span>
              </div>

              <div className="space-y-2.5 p-4">
                {visibleImportantInfo.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border-hairline bg-canvas/50 px-4 py-5 text-center text-xs text-ink-muted">
                    {isAr
                      ? "سيتم تمييز أي أعراض أو عبارات مهمة يقولها المريض تلقائياً هنا أثناء المحادثة..."
                      : "Key symptoms and important statements the patient mentions will be auto-marked here live..."}
                  </p>
                ) : (
                  visibleImportantInfo.map((info) => {
                    const cat =
                      CATEGORY_STYLES[info.category] ?? CATEGORY_STYLES.symptom;
                    return (
                      <div
                        key={info.id}
                        className={`rounded-xl border border-border-hairline border-s-4 ${cat.border} bg-canvas/60 p-3.5`}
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
                        <p className="mt-2 text-xs font-semibold leading-snug text-ink sm:text-[13px]">
                          {isAr ? info.summaryAr : info.summaryEn}
                        </p>
                        <p
                          dir="rtl"
                          style={{ fontFamily: "var(--font-arabic)" }}
                          className="mt-1.5 rounded-lg bg-surface px-2.5 py-1.5 text-xs text-ink-secondary ring-1 ring-border-hairline/70"
                        >
                          &ldquo;{info.quoteAr}&rdquo;
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* BOTTOM RIGHT: Live Suggested Questions for the Doctor */}
            <div className="rounded-2xl border border-border-hairline bg-surface shadow-[0_4px_20px_-10px_rgba(15,36,34,0.08)]">
              <div className="flex items-center justify-between border-b border-border-hairline px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <MessageSquarePlus className="h-4 w-4 text-clinical-700" />
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      {t.suggestedQuestionsTitle}
                    </h2>
                    <p className="text-[11px] text-ink-muted">
                      {t.suggestedQuestionsSub}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-clinical-50 px-2.5 py-0.5 text-[10px] font-semibold text-clinical-700 ring-1 ring-clinical-200">
                  {t.liveAssist}
                </span>
              </div>

              <div className="space-y-2.5 p-4">
                {liveQuestions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border-hairline bg-canvas/50 px-4 py-5 text-center text-xs text-ink-muted">
                    {isAr
                      ? "ستظهر الأسئلة المقترحة للطبيب تلقائياً بمجرد بدء المريض في وصف شكواه..."
                      : "Suggested clinical follow-up questions will appear here as the patient describes symptoms..."}
                  </p>
                ) : (
                  liveQuestions.map((q) => {
                  const isAsked = Boolean(askedLive[q.id]);
                  const isUrgent = q.priority === "urgent";
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => toggleLiveQuestion(q)}
                      className={`group w-full cursor-pointer rounded-2xl border p-3.5 text-start transition ${
                        isAsked
                          ? "border-clinical-200 bg-clinical-50/50 opacity-75"
                          : isUrgent
                            ? "border-alert-border/80 bg-alert-bg/35 hover:border-alert-accent/50 hover:bg-alert-bg/55"
                            : "border-border-hairline bg-surface hover:border-clinical-200 hover:bg-clinical-50/25"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 shrink-0">
                          {isAsked ? (
                            <CheckCircle2 className="h-4.5 w-4.5 text-clinical-700" />
                          ) : (
                            <Circle
                              className={`h-4.5 w-4.5 ${
                                isUrgent
                                  ? "text-alert-accent"
                                  : "text-border-strong group-hover:text-clinical-600"
                              }`}
                            />
                          )}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-semibold tracking-wider uppercase ${
                                isUrgent
                                  ? "text-alert-accent"
                                  : "text-clinical-700"
                              }`}
                            >
                              {isUrgent ? t.priorityQuestion : t.clinicalFollowUp}
                            </span>
                            {isAsked && (
                              <span className="text-[10px] font-medium text-clinical-700">
                                {t.askedCheck}
                              </span>
                            )}
                          </div>

                          {q.triggeredByAr && (
                            <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-clinical-50/60 px-2 py-1 text-[11px] text-clinical-900">
                              <span className="font-semibold text-clinical-700">
                                {t.triggeredByLabel}
                              </span>
                              <span
                                dir="rtl"
                                style={{ fontFamily: "var(--font-arabic)" }}
                                className="text-ink-secondary"
                              >
                                «{q.triggeredByAr}»
                              </span>
                            </div>
                          )}

                          <p
                            className={`text-xs font-semibold leading-snug sm:text-sm ${
                              isAsked ? "text-ink-muted line-through" : "text-ink"
                            }`}
                          >
                            {isAr ? q.questionAr : q.questionEn}
                          </p>

                          {!isAr && (
                            <p
                              dir="rtl"
                              style={{ fontFamily: "var(--font-arabic)" }}
                              className="rounded-lg bg-white/80 px-2.5 py-1.5 text-xs font-medium text-ink-secondary ring-1 ring-border-hairline/80"
                            >
                              &ldquo;{q.questionAr}&rdquo;
                            </p>
                          )}

                          <p className="text-[11px] text-ink-muted">
                            {isAr ? q.rationaleAr : q.rationaleEn}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })
                )}
              </div>
            </div>

            {/* LIVE SUGGESTED CLINICAL ACTIONS (Sonar, Labs, Exam, Endoscopy, Urgent) */}
            <div className="rounded-2xl border border-clinical-200/80 bg-surface shadow-[0_4px_20px_-10px_rgba(15,36,34,0.08)]">
              <div className="flex items-center justify-between border-b border-border-hairline px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-clinical-50 text-clinical-700 ring-1 ring-clinical-200">
                    <ClipboardList className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      {t.suggestedActionsTitle}
                    </h2>
                    <p className="text-[11px] text-ink-muted">
                      {t.suggestedActionsSub}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-clinical-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-clinical-800 ring-1 ring-clinical-200">
                  {liveActions.length}
                </span>
              </div>

              <div className="space-y-2.5 p-4">
                {liveActions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border-hairline bg-canvas/50 px-4 py-5 text-center text-xs text-ink-muted">
                    {t.actionsWaitingHint}
                  </p>
                ) : (
                  liveActions.map((act) => {
                    const isPlanned = Boolean(plannedActions[act.id]);
                    const style =
                      ACTION_CATEGORY_STYLES[act.category] ??
                      ACTION_CATEGORY_STYLES.exam;
                    const isUrgent = act.priority === "urgent";
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => toggleLiveAction(act)}
                        className={`group w-full cursor-pointer rounded-2xl border border-s-4 ${style.border} p-3.5 text-start transition ${
                          isPlanned
                            ? "border-clinical-200 bg-clinical-50/50 opacity-75"
                            : isUrgent
                              ? "border-alert-border/80 bg-alert-bg/30 hover:bg-alert-bg/50"
                              : "border-border-hairline bg-surface hover:border-clinical-200 hover:bg-clinical-50/20"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 shrink-0">
                            {isPlanned ? (
                              <CheckCircle2 className="h-4.5 w-4.5 text-clinical-700" />
                            ) : (
                              <Circle
                                className={`h-4.5 w-4.5 ${
                                  isUrgent
                                    ? "text-alert-accent"
                                    : "text-border-strong group-hover:text-clinical-600"
                                }`}
                              />
                            )}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}
                              >
                                {actionCatLabels[act.category] ?? act.category}
                              </span>
                              {isPlanned && (
                                <span className="text-[10px] font-medium text-clinical-700">
                                  {t.actionOrderedCheck}
                                </span>
                              )}
                            </div>

                            {act.triggeredByAr && (
                              <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-canvas/80 px-2 py-1 text-[11px] text-clinical-900">
                                <span className="font-semibold text-clinical-700">
                                  {t.triggeredByLabel}
                                </span>
                                <span
                                  dir="rtl"
                                  style={{ fontFamily: "var(--font-arabic)" }}
                                  className="text-ink-secondary"
                                >
                                  «{act.triggeredByAr}»
                                </span>
                              </div>
                            )}

                            <p
                              className={`text-xs font-semibold leading-snug sm:text-sm ${
                                isPlanned
                                  ? "text-ink-muted line-through"
                                  : "text-ink"
                              }`}
                            >
                              {isAr ? act.actionAr : act.actionEn}
                            </p>

                            <p className="text-[11px] leading-snug text-ink-muted">
                              {isAr ? act.rationaleAr : act.rationaleEn}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Standby ("idle") State
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center">
      {errorNotice && (
        <div
          role="alert"
          className="mb-4 flex w-full items-center gap-2.5 rounded-2xl border border-alert-border bg-alert-bg px-4 py-3 text-xs font-medium text-alert-ink"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-alert-accent" />
          <span>{errorNotice}</span>
        </div>
      )}
      <div className="relative w-full overflow-hidden rounded-[2rem] border border-border-hairline/90 bg-surface p-7 shadow-[0_24px_60px_-28px_rgba(10,51,48,0.18)] sm:p-11">
        {/* Soft ambient clinic glow behind hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 h-64 w-[28rem] -translate-x-1/2 rounded-full bg-clinical-100/50 blur-3xl"
        />

        <div className="relative flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-clinical-200/90 bg-gradient-to-r from-clinical-50 to-emerald-50/60 py-1 ps-1.5 pe-4 text-xs font-semibold text-clinical-900 shadow-2xs">
            {doctor?.photo_data_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={doctor.photo_data_url}
                alt={doctor.full_name_en || "Doctor"}
                className="h-6 w-6 rounded-full object-cover object-top ring-1 ring-clinical-300"
              />
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-clinical-800 text-white">
                <Stethoscope className="h-3.5 w-3.5" />
              </span>
            )}
            <span>
              {doctor
                ? isAr
                  ? doctor.full_name_ar || doctor.full_name_en
                  : doctor.full_name_en
                : t.doctorName}
            </span>
            <span className="text-clinical-300">•</span>
            <span className="text-clinical-700">
              {doctor?.clinic_name || t.clinicDesk}
            </span>
          </div>

          <h1
            className={`mt-6 text-3xl font-semibold tracking-tight text-ink sm:text-[2.65rem] sm:leading-[1.15] ${
              isAr ? "" : "font-serif font-medium"
            }`}
          >
            {t.standbyTitleStart}{" "}
            <span
              className={`bg-gradient-to-r from-clinical-700 to-clinical-600 bg-clip-text text-transparent ${
                isAr ? "" : "italic"
              }`}
            >
              {t.standbyTitleAccent}
            </span>
          </h1>

          <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            {t.standbyDesc}
          </p>

          {/* Primary One-Tap Tactile Record Button */}
          <div className="relative mt-10 flex items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-pulse-ring pointer-events-none absolute h-40 w-40 rounded-full border border-clinical-600/30"
            />
            <span
              aria-hidden="true"
              className="animate-pulse-ring-delayed pointer-events-none absolute h-40 w-40 rounded-full border border-clinical-600/20"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-36 w-36 rounded-full bg-gradient-to-b from-clinical-50 to-clinical-100/70 ring-1 ring-clinical-200/60"
            />
            <button
              type="button"
              onClick={onStartRecording}
              className="group relative flex h-28 w-28 cursor-pointer flex-col items-center justify-center rounded-full bg-gradient-to-b from-clinical-700 via-clinical-800 to-clinical-900 text-white shadow-[0_16px_36px_-8px_rgba(10,51,48,0.55),inset_0_1px_1px_rgba(255,255,255,0.28)] transition-all duration-200 hover:scale-[1.04] hover:shadow-[0_20px_42px_-8px_rgba(10,51,48,0.65)] active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-clinical-200"
              aria-label="Start live consultation recording"
            >
              <Mic className="h-8 w-8 transition-transform duration-200 group-hover:scale-110" />
              <span className="mt-1.5 text-[11px] font-bold tracking-widest uppercase">
                {t.recordBtn}
              </span>
            </button>
          </div>

          <p className="mt-6 text-xs font-medium text-ink-muted">
            {t.recordHint}
          </p>
        </div>

        {/* Clinical Trust Pillars */}
        <div className="relative mt-9 grid grid-cols-1 gap-3 border-t border-border-hairline/80 pt-7 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-2xl border border-border-hairline/60 bg-canvas/75 p-4 text-start transition hover:border-clinical-200 hover:bg-clinical-50/40">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-clinical-100/80 text-clinical-800">
              <BookmarkCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-ink">{t.pillar1Title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                {t.pillar1Desc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-border-hairline/60 bg-canvas/75 p-4 text-start transition hover:border-clinical-200 hover:bg-clinical-50/40">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-clinical-100/80 text-clinical-800">
              <BookOpenCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-ink">{t.pillar2Title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                {t.pillar2Desc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-border-hairline/60 bg-canvas/75 p-4 text-start transition hover:border-clinical-200 hover:bg-clinical-50/40">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-clinical-100/80 text-clinical-800">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-ink">{t.pillar3Title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                {t.pillar3Desc}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick UI Design Preview Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
          <Sparkles className="h-3.5 w-3.5 text-clinical-600" />
          {t.jumpPreview}
        </span>
        <button
          type="button"
          onClick={() => onPreviewCase("alarm")}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-alert-border bg-alert-bg/70 px-3 py-1 font-medium text-alert-ink transition hover:bg-alert-bg"
        >
          <AlertTriangle className="h-3 w-3" />
          {t.redFlagResults}
        </button>
        <button
          type="button"
          onClick={() => onPreviewCase("routine")}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-hairline bg-surface px-3 py-1 font-medium text-ink-secondary transition hover:border-clinical-200 hover:bg-clinical-50 hover:text-clinical-800"
        >
          {t.routineResults}
        </button>
      </div>
    </section>
  );
}
