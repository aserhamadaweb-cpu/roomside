"use client";

import { useEffect, useRef, useState } from "react";
import {
  SendHorizontal,
  X,
  Stethoscope,
  BookOpenCheck,
  ExternalLink,
  ScanLine,
  FlaskConical,
  Pill,
  ShieldAlert,
  RotateCcw,
  UserCheck,
} from "lucide-react";
import type {
  AssistantClinicalCard,
  ChatMessage,
  ClinicalAnalysis,
  LanguageMode,
  TranscriptLine,
} from "@/types/clinical";
import { QUICK_AI_PROMPTS } from "@/data/demoCases";
import { UI_COPY } from "@/data/uiStrings";

interface AskAiWindowProps {
  analysis: ClinicalAnalysis | null;
  transcript?: TranscriptLine[];
  patientHistoryContext?: string;
  lang: LanguageMode;
  variant?: "panel" | "drawer";
  onClose?: () => void;
}

function nowTime(): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

export function AskAiWindow({
  analysis,
  transcript = [],
  patientHistoryContext = "",
  lang,
  variant = "panel",
  onClose,
}: AskAiWindowProps) {
  const t = UI_COPY[lang];
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const msgSeqRef = useRef(0);

  const displayMessages: ChatMessage[] = [
    {
      id: "welcome",
      role: "ai",
      timestamp: lang === "ar" ? "متصل الآن" : "Online",
      content: t.askAiWelcome,
    },
    ...messages,
  ];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, isTyping]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    msgSeqRef.current += 1;
    const userMsg: ChatMessage = {
      id: `doc-${msgSeqRef.current}`,
      role: "doctor",
      content: trimmed,
      timestamp: nowTime(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setIsTyping(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          lang,
          history: messages,
          analysis,
          transcript,
          patientHistoryContext,
        }),
      });

      const rawResText = await res.text();
      let data: {
        error?: string;
        reply?: string;
        clinicalCard?: AssistantClinicalCard | null;
        references?: ChatMessage["references"];
        suggestedFollowUps?: string[];
      } = {};
      try {
        data = JSON.parse(rawResText);
      } catch {
        data = {
          error: rawResText.trim().slice(0, 180) || `HTTP ${res.status}`,
        };
      }
      if (!res.ok) {
        throw new Error(data.error || "Failed to get response.");
      }

      msgSeqRef.current += 1;
      const reply: ChatMessage = {
        id: `ai-${msgSeqRef.current}`,
        role: "ai",
        content: data.reply || "",
        timestamp: nowTime(),
        clinicalCard: (data.clinicalCard as AssistantClinicalCard | null) ?? null,
        references: Array.isArray(data.references) ? data.references : undefined,
        suggestedFollowUps: Array.isArray(data.suggestedFollowUps)
          ? data.suggestedFollowUps
          : undefined,
      };
      setMessages((prev) => [...prev, reply]);
    } catch (err) {
      msgSeqRef.current += 1;
      const errMsg: ChatMessage = {
        id: `ai-err-${msgSeqRef.current}`,
        role: "ai",
        content:
          lang === "ar"
            ? `تعذّر الوصول للطبيب المساعد حالياً: ${err instanceof Error ? err.message : "خطأ غير متوقع"}`
            : `Unable to reach your Assistant Doctor right now: ${err instanceof Error ? err.message : "Unexpected error"}`,
        timestamp: nowTime(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const dynamicPrompts = (() => {
    if (!analysis || analysis.diseases.length === 0) {
      return QUICK_AI_PROMPTS[lang];
    }
    const top1 = analysis.diseases[0]?.condition;
    const top2 = analysis.diseases[1]?.condition;
    if (lang === "ar") {
      return [
        top1
          ? `إيه رأيك في خطة الأشعة والتحاليل والعلاج لـ ${top1}؟`
          : QUICK_AI_PROMPTS.ar[0],
        top1 && top2
          ? `إزاي نفرّق عملياً بين ${top1} و ${top2} في المريض ده؟`
          : QUICK_AI_PROMPTS.ar[1],
        "جهزلي تعليمات مبسطة للمريض ده باللهجة المصرية",
      ];
    }
    return [
      top1
        ? `What imaging, labs & medication plan do you suggest for ${top1}?`
        : QUICK_AI_PROMPTS.en[0],
      top1 && top2
        ? `How would you differentiate ${top1} vs. ${top2} here?`
        : QUICK_AI_PROMPTS.en[1],
      "Draft simple Egyptian Arabic instructions for this patient",
    ];
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const containerClasses =
    variant === "drawer"
      ? "flex h-full flex-col bg-surface"
      : "flex h-[740px] flex-col rounded-2xl border border-border-hairline bg-surface shadow-[0_6px_28px_-14px_rgba(15,36,34,0.12)] lg:sticky lg:top-24";

  return (
    <aside aria-label={t.askAiTitle} className={containerClasses}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border-hairline bg-gradient-to-r from-surface via-surface to-clinical-50/40 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-clinical-700 to-clinical-900 text-white shadow-[0_6px_14px_-6px_rgba(10,51,48,0.5)]">
            <UserCheck className="h-4.5 w-4.5" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-ink">{t.askAiTitle}</h3>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                {t.askAiBadge}
              </span>
            </div>
            <p className="text-[11px] text-ink-muted">{t.askAiSub}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              title={t.assistantClearChat}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border-hairline bg-canvas px-2 py-1 text-[11px] font-medium text-ink-secondary transition hover:border-clinical-200 hover:bg-clinical-50 hover:text-clinical-800"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">{t.assistantClearChat}</span>
            </button>
          )}
          {variant === "drawer" && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Assistant Doctor window"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-hairline text-ink-muted transition hover:bg-canvas hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
      >
        {displayMessages.map((msg) => {
          const isDoctor = msg.role === "doctor";
          const card = msg.clinicalCard;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isDoctor ? "items-end" : "items-start"}`}
            >
              <div className="mb-1 flex items-center gap-1.5 px-1 text-[10px] font-medium text-ink-muted">
                {isDoctor ? (
                  <>
                    <Stethoscope className="h-3 w-3 text-clinical-700" />
                    <span>{t.doctorShort}</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="h-3 w-3 text-clinical-700" />
                    <span>{t.aiShort}</span>
                  </>
                )}
                <span>·</span>
                <span dir="ltr" className="font-mono">
                  {msg.timestamp}
                </span>
              </div>

              {/* Conversational Colleague Bubble */}
              <div
                className={`max-w-[95%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  isDoctor
                    ? "bg-clinical-800 text-white"
                    : "border border-border-hairline bg-canvas/85 text-ink"
                }`}
              >
                {msg.content}
              </div>

              {/* Structured Clinical Action Card (Condition + Imaging/X-Ray/Sonar + Labs + Medicine + Watch-Out) */}
              {!isDoctor && card && (
                <div className="mt-2 w-[96%] overflow-hidden rounded-2xl border border-clinical-200 bg-surface shadow-xs">
                  {/* Condition Header */}
                  <div className="border-b border-clinical-200/70 bg-clinical-50/80 px-3.5 py-2.5">
                    <p
                      dir="ltr"
                      style={{ fontFamily: "var(--font-sans)" }}
                      className="text-xs font-bold text-clinical-900"
                    >
                      {card.conditionTitle}
                    </p>
                    <p
                      dir="ltr"
                      className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] font-medium text-clinical-700"
                    >
                      <BookOpenCheck className="h-2.5 w-2.5 shrink-0" />
                      {card.guidelineBasis}
                    </p>
                  </div>

                  <div className="space-y-2.5 p-3 text-[11px]">
                    {/* Imaging / X-Ray / Sonar / Endoscopy */}
                    {card.imagingAndProcedures.length > 0 && (
                      <div className="rounded-xl border border-sky-200/70 bg-sky-50/35 px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-sky-900">
                          <ScanLine className="h-3.5 w-3.5 text-sky-700" />
                          {t.assistantCardImaging}
                        </span>
                        <ul className="mt-1 space-y-1 text-ink-secondary">
                          {card.imagingAndProcedures.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 leading-snug">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-600" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Lab Workup */}
                    {card.labTests.length > 0 && (
                      <div className="rounded-xl border border-border-hairline bg-canvas/70 px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-clinical-800">
                          <FlaskConical className="h-3.5 w-3.5 text-clinical-700" />
                          {t.assistantCardLabs}
                        </span>
                        <ul className="mt-1 space-y-1 text-ink-secondary">
                          {card.labTests.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 leading-snug">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-clinical-700" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Medications & Dosing */}
                    {card.medications.length > 0 && (
                      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/35 px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                          <Pill className="h-3.5 w-3.5 text-emerald-700" />
                          {t.assistantCardMeds}
                        </span>
                        <ul className="mt-1 space-y-1 font-medium text-ink">
                          {card.medications.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 leading-snug">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-700" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Clinical Watch-Out / Pearl */}
                    {card.clinicalPearl && (
                      <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/60 px-3 py-2 leading-snug text-amber-950">
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <div>
                          <span className="font-semibold">
                            {t.assistantCardPearl}:{" "}
                          </span>
                          {card.clinicalPearl}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Verified Official Medical Sources (U.S. FDA / NIH PubMed / MedlinePlus) */}
              {!isDoctor && msg.references && msg.references.length > 0 && (
                <div
                  dir="ltr"
                  className="mt-1.5 flex max-w-[96%] flex-wrap gap-1.5"
                >
                  {msg.references.map((ref) => {
                    const pillStyle =
                      ref.source === "FDA"
                        ? "border-amber-200 bg-amber-50/80 text-amber-900 hover:bg-amber-100"
                        : ref.source === "MedlinePlus"
                          ? "border-slate-200 bg-slate-100/80 text-slate-800 hover:bg-slate-200/70"
                          : "border-clinical-200 bg-clinical-50/70 text-clinical-800 hover:bg-clinical-100";
                    return (
                      <a
                        key={ref.pmid}
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={ref.title}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium transition ${pillStyle}`}
                      >
                        <BookOpenCheck className="h-2.5 w-2.5 shrink-0" />
                        <span className="max-w-[180px] truncate">
                          {ref.journal} {ref.year ? `(${ref.year})` : ""}
                        </span>
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              )}

              {/* 3 One-Tap Colleague Follow-Ups */}
              {!isDoctor &&
                msg.suggestedFollowUps &&
                msg.suggestedFollowUps.length > 0 && (
                  <div className="mt-2 flex max-w-[96%] flex-col gap-1.5">
                    <span className="px-0.5 text-[10px] font-semibold tracking-wider text-clinical-700 uppercase">
                      {lang === "ar"
                        ? "نكمل مناقشة إيه يا دكتور؟"
                        : "Discuss Next:"}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.suggestedFollowUps.map((sug, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          disabled={isTyping}
                          onClick={() => void sendMessage(sug)}
                          className="cursor-pointer rounded-xl border border-clinical-200 bg-surface px-2.5 py-1.5 text-start text-[11px] font-medium leading-snug text-clinical-900 shadow-2xs transition hover:border-clinical-600 hover:bg-clinical-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span className="me-1 text-clinical-600">→</span>
                          {sug}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-start">
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-border-hairline bg-canvas/85 px-3.5 py-2.5 text-xs text-ink-muted">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-clinical-600 [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-clinical-600 [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-clinical-600" />
            </div>
          </div>
        )}
      </div>

      {/* Quick Starter Prompts (collapse once conversation is active to keep screen super clean!) */}
      {messages.length === 0 && (
        <div className="border-t border-border-hairline bg-canvas/50 px-4 py-2.5">
          <p className="mb-2 text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
            {t.quickPromptsTitle}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {dynamicPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="cursor-pointer rounded-full border border-border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition hover:border-clinical-200 hover:bg-clinical-50 hover:text-clinical-800"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-border-hairline bg-surface p-3.5"
      >
        <div className="flex items-center gap-2 rounded-xl border border-border-strong bg-canvas/60 px-3 py-2 focus-within:border-clinical-600 focus-within:bg-surface focus-within:ring-2 focus-within:ring-clinical-100">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.askInputPlaceholder}
            className="w-full bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            aria-label="Send message to Assistant Doctor"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-clinical-800 text-white transition hover:bg-clinical-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <SendHorizontal
              className={`h-3.5 w-3.5 ${lang === "ar" ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </form>
    </aside>
  );
}
