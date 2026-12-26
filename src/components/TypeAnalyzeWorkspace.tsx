"use client";

import { useRef, useState } from "react";
import {
  Send,
  Sparkles,
  ArrowLeft,
  ClipboardCheck,
  Loader2,
  Stethoscope,
  Pill,
  FlaskConical,
  ScanLine,
  ShieldAlert,
  AlertCircle,
} from "lucide-react";
import type {
  AssistantClinicalCard,
  ChatMessage,
  LanguageMode,
  PatientRecord,
} from "@/types/clinical";

export interface TypeChatPrefillDraft {
  // Fixed patient profile fields (extracted from chat if mentioned)
  full_name?: string;
  address?: string;
  age?: string;
  occupation?: string;
  marital_status?: string;
  special_habits?: string;
  past_hx?: string;
  gender?: "" | "male" | "female";
  phone?: string;
  allergies?: string;
  // Per-visit clinical sheet fields
  chief_complaint?: string;
  conclusion?: string;
  blood_pressure?: string;
  temperature?: string;
  weight?: string;
  previous_inv?: string;
  aus?: string;
  echo?: string;
  other_imaging?: string;
  lab?: string;
  lab_panel?: Record<string, string>;
  diagnosis?: string;
  previous_ttt?: string;
  prescribed_medications?: string;
  requested_inv?: string;
  next_visit?: string;
  doctor_notes?: string;
}

interface TypeAnalyzeWorkspaceProps {
  lang: LanguageMode;
  patient: PatientRecord | null;
  patientHistoryContext: string;
  onBackToMode: () => void;
  onProceedToSave: (prefill: TypeChatPrefillDraft) => void;
}

export function TypeAnalyzeWorkspace({
  lang,
  patient,
  patientHistoryContext,
  onBackToMode,
  onProceedToSave,
}: TypeAnalyzeWorkspaceProps) {
  const isAr = lang === "ar";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const msgSeqRef = useRef(0);

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${++msgSeqRef.current}`,
      role: "doctor",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setErrorMsg(null);
    setSending(true);

    setTimeout(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }, 50);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          lang,
          transcript: [],
          analysis: null,
          patientHistoryContext,
          history: messages.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            clinicalCard: m.clinicalCard,
          })),
        }),
      });
      const text = await res.text();
      let data: {
        reply?: string;
        clinicalCard?: AssistantClinicalCard | null;
        suggestedFollowUps?: string[];
        error?: string;
      } = {};
      try {
        data = JSON.parse(text) as typeof data;
      } catch {
        throw new Error(`HTTP ${res.status}`);
      }
      if (!res.ok) {
        throw new Error(data.error || "Failed to get AI response.");
      }

      const aiMsg: ChatMessage = {
        id: `a-${++msgSeqRef.current}`,
        role: "ai",
        content: data.reply || "",
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        clinicalCard: data.clinicalCard ?? null,
        suggestedFollowUps: data.suggestedFollowUps ?? [],
      };
      setMessages((prev) => [...prev, aiMsg]);
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 80);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not reach AI assistant."
      );
    } finally {
      setSending(false);
    }
  };

  const handleContinueToSave = async () => {
    const firstDoctorMsg =
      messages.find((m) => m.role === "doctor")?.content ?? "";
    const latestCardMsg = [...messages]
      .reverse()
      .find((m) => m.role === "ai" && m.clinicalCard);
    const card = latestCardMsg?.clinicalCard;
    const latestAiReply =
      [...messages].reverse().find((m) => m.role === "ai")?.content ?? "";

    const reqInv = [
      ...(card?.labTests ?? []),
      ...(card?.imagingAndProcedures ?? []),
    ].join(", ");
    const fallbackDraft: TypeChatPrefillDraft = {
      chief_complaint: firstDoctorMsg.slice(0, 240),
      conclusion: latestAiReply.slice(0, 280),
      diagnosis: card?.conditionTitle ?? "",
      lab: reqInv,
      requested_inv: reqInv,
      prescribed_medications: (card?.medications ?? []).join("\n"),
      doctor_notes: latestAiReply,
    };

    if (messages.length === 0) {
      onProceedToSave(fallbackDraft);
      return;
    }

    setExtracting(true);
    try {
      const res = await fetch("/api/extract-visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang,
          messages: messages.map((m) => ({
            role: m.role,
            content:
              m.content +
              (m.clinicalCard
                ? `\n[Clinical Card] Diagnosis: ${m.clinicalCard.conditionTitle}; Labs: ${m.clinicalCard.labTests.join(", ")}; Imaging: ${m.clinicalCard.imagingAndProcedures.join(", ")}; Medications: ${m.clinicalCard.medications.join("; ")}`
                : ""),
          })),
        }),
      });
      const data = await res.json();
      if (res.ok && data?.draft) {
        const d = data.draft as TypeChatPrefillDraft;
        onProceedToSave({
          ...fallbackDraft,
          ...d,
          diagnosis: d.diagnosis || fallbackDraft.diagnosis,
          conclusion: d.conclusion || fallbackDraft.conclusion,
          requested_inv: d.requested_inv || fallbackDraft.requested_inv,
          lab: d.lab || fallbackDraft.lab,
          prescribed_medications:
            d.prescribed_medications || fallbackDraft.prescribed_medications,
          chief_complaint: d.chief_complaint || fallbackDraft.chief_complaint,
          doctor_notes: d.doctor_notes || fallbackDraft.doctor_notes,
          lab_panel: d.lab_panel ?? {},
        });
        return;
      }
    } catch {
      // Fall back smoothly to local card extraction so doctor is never blocked
    } finally {
      setExtracting(false);
    }

    onProceedToSave(fallbackDraft);
  };

  const quickStarters = isAr
    ? [
        "مريض ٥٠ سنة يشتكي من حرقان شديد في فم المعدة بعد الأكل وبياخد بلافيكس — ما التشخيص والعلاج المناسب في مصر؟",
        "مريضة ٣٥ سنة بتشتكي من ألم في الجنب اليمين بعد الأكل المسبك مع غثيان — إيه الفحوصات والأدوية المطلوبة؟",
        "مريض عنده إسهال ليلي مع دم ومخاط وخسسان — إيه خطة التشخيص والعلاج؟",
      ]
    : [
        "50M with severe post-meal epigastric burning on Plavix — differential, workup & safe Egyptian PPI?",
        "35F with RUQ pain after fatty meals + nausea — recommended Sonar, labs & treatment?",
        "Patient with nocturnal bloody diarrhea and weight loss — diagnostic plan and red flags?",
      ];

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-hairline bg-surface px-6 py-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToMode}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-hairline bg-canvas px-3 py-2 text-xs font-semibold text-ink-secondary hover:border-clinical-300 hover:text-clinical-900"
          >
            <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? "rotate-180" : ""}`} />
            {isAr ? "تغيير الطريقة" : "Switch Mode"}
          </button>
          <div>
            <h1 className="flex items-center gap-1.5 text-base font-bold text-ink">
              <Sparkles className="h-4 w-4 text-sky-600" />
              {isAr
                ? "كتابة وتحليل الحالة مع الطبيب المساعد الذكي"
                : "Type & Analyze — AI Clinical Consultation"}
            </h1>
            <p className="text-xs text-ink-muted">
              {patient
                ? isAr
                  ? `المريض: ${patient.full_name} (التاريخ المرضي محمّل تلقائياً للقراءة فقط)`
                  : `Patient: ${patient.full_name} (full history loaded read-only)`
                : isAr
                  ? "مريض جديد — اكتب الأعراض أو التحاليل أو السونار وسيساعدك AI في التشخيص والعلاج"
                  : "New Patient — describe symptoms, vitals, AUS/Labs for diagnosis & Egyptian formulary treatment"}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={extracting || sending}
          onClick={() => void handleContinueToSave()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-600 to-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
        >
          {extracting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ClipboardCheck className="h-4 w-4" />
          )}
          {extracting
            ? isAr
              ? "جاري ملء جدول الزيارة من الشات..."
              : "Filling Visit Table from Chat..."
            : isAr
              ? "ملء جدول الزيارة والمتابعة للحفظ"
              : "Fill Visit Table & Proceed to Save"}
        </button>
      </div>

      {/* Chat Stream */}
      <div className="flex h-[58vh] min-h-[420px] flex-col overflow-hidden rounded-3xl border border-border-hairline bg-surface shadow-2xs">
        <div
          ref={scrollRef}
          className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6"
        >
          {messages.length === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center justify-center py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
                <Stethoscope className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-base font-bold text-ink">
                {isAr
                  ? "اكتب تفاصيل حالة المريض هنا"
                  : "Describe the patient's case below"}
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                {isAr
                  ? "شارك الشكوى، الضغط، الحرارة، نتائج AUS أو Echo أو Lab — وسأقترح عليك التشخيص والفحوصات والأدوية المتوفرة في مصر."
                  : "Share symptoms, BP/Temp, AUS/Echo/Lab results — I will help with differentials, workup & Egyptian pharmacy medications."}
              </p>
              <div className="mt-5 grid w-full grid-cols-1 gap-2">
                {quickStarters.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="cursor-pointer rounded-2xl border border-border-hairline bg-canvas/80 px-4 py-2.5 text-start text-xs text-ink-secondary transition hover:border-sky-300 hover:bg-sky-50/50 hover:text-ink"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === "doctor" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "doctor"
                      ? "bg-clinical-800 text-white"
                      : "border border-border-hairline bg-canvas/70 text-ink"
                  }`}
                >
                  <p className="whitespace-pre-line">{m.content}</p>

                  {m.clinicalCard && (
                    <div className="mt-3 space-y-2.5 rounded-2xl border border-clinical-200 bg-surface p-4 text-xs text-ink">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-hairline pb-2">
                        <span
                          dir="ltr"
                          className="font-bold text-clinical-900"
                        >
                          {m.clinicalCard.conditionTitle}
                        </span>
                        <span
                          dir="ltr"
                          className="rounded-full bg-clinical-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-clinical-800"
                        >
                          {m.clinicalCard.guidelineBasis}
                        </span>
                      </div>

                      {m.clinicalCard.imagingAndProcedures.length > 0 && (
                        <div>
                          <p className="flex items-center gap-1 font-bold text-ink-muted uppercase">
                            <ScanLine className="h-3 w-3 text-clinical-700" />
                            Imaging / Procedures
                          </p>
                          <ul className="mt-1 list-disc space-y-0.5 ps-4">
                            {m.clinicalCard.imagingAndProcedures.map((x, i) => (
                              <li key={i}>{x}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {m.clinicalCard.labTests.length > 0 && (
                        <div>
                          <p className="flex items-center gap-1 font-bold text-ink-muted uppercase">
                            <FlaskConical className="h-3 w-3 text-clinical-700" />
                            Lab Tests
                          </p>
                          <ul className="mt-1 list-disc space-y-0.5 ps-4">
                            {m.clinicalCard.labTests.map((x, i) => (
                              <li key={i}>{x}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {m.clinicalCard.medications.length > 0 && (
                        <div>
                          <p className="flex items-center gap-1 font-bold text-ink-muted uppercase">
                            <Pill className="h-3 w-3 text-clinical-700" />
                            Medications (Egypt Formulary)
                          </p>
                          <ul className="mt-1 list-disc space-y-0.5 ps-4">
                            {m.clinicalCard.medications.map((x, i) => (
                              <li key={i}>{x}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {m.clinicalCard.clinicalPearl && (
                        <div className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-amber-950">
                          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <span>{m.clinicalCard.clinicalPearl}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {m.suggestedFollowUps && m.suggestedFollowUps.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {m.suggestedFollowUps.map((f, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => void sendMessage(f)}
                          className="cursor-pointer rounded-full border border-clinical-200 bg-surface px-3 py-1 text-[11px] font-semibold text-clinical-900 transition hover:bg-clinical-50"
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="mt-1 px-1 font-mono text-[10px] text-ink-muted">
                  {m.timestamp}
                </span>
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs font-medium text-clinical-800">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>
                {isAr
                  ? "الطبيب المساعد الذكي يحلل الحالة..."
                  : "Assistant Doctor is analyzing..."}
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-alert-border bg-alert-bg px-3.5 py-2.5 text-xs text-alert-ink">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-2 border-t border-border-hairline bg-canvas/60 p-3.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isAr
                ? "اكتب أعراض المريض، الضغط، السونار، التحاليل، أو سؤالك..."
                : "Type patient symptoms, vitals, AUS/Labs, or ask for treatment..."
            }
            className="flex-1 rounded-2xl border border-border-strong bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-sky-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-sky-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-sky-800 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>{isAr ? "إرسال" : "Send"}</span>
          </button>
        </form>
      </div>
    </section>
  );
}
