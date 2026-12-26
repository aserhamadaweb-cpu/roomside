"use client";

import {
  Mic,
  MessageSquareText,
  ClipboardCheck,
  ArrowLeft,
  UserPlus,
  UserCheck,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import type {
  LanguageMode,
  PatientRecord,
  PatientVisitRecord,
} from "@/types/clinical";

interface VisitModeSelectorProps {
  lang: LanguageMode;
  patient: PatientRecord | null;
  visits: PatientVisitRecord[];
  onBack: () => void;
  onChooseRecord: () => void;
  onChooseTypeChat: () => void;
  onChooseDirectSave: () => void;
}

export function VisitModeSelector({
  lang,
  patient,
  visits,
  onBack,
  onChooseRecord,
  onChooseTypeChat,
  onChooseDirectSave,
}: VisitModeSelectorProps) {
  const isAr = lang === "ar";

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6">
      {/* Header Card */}
      <div className="relative overflow-hidden rounded-3xl border border-clinical-200/70 bg-gradient-to-br from-surface via-surface to-clinical-50/60 p-6 shadow-[0_18px_48px_-26px_rgba(10,51,48,0.18)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-hairline bg-canvas px-3.5 py-2 text-xs font-semibold text-ink-secondary transition hover:border-clinical-300 hover:text-clinical-900"
          >
            <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? "rotate-180" : ""}`} />
            {isAr ? "العودة" : "Back"}
          </button>

          {patient ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
              <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
              {patient.full_name}
              {visits.length > 0
                ? ` · ${visits.length} ${isAr ? "زيارة سابقة" : "past visit(s)"}`
                : ""}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-clinical-200 bg-clinical-50 px-3 py-1 text-xs font-semibold text-clinical-900">
              <UserPlus className="h-3.5 w-3.5 text-clinical-700" />
              {isAr ? "مريض جديد" : "New Patient"}
            </span>
          )}
        </div>

        <div className="mt-5 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {isAr
              ? "كيف تريد إدارة هذا الكشف؟"
              : "How would you like to run this visit?"}
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            {patient
              ? isAr
                ? `اختر الطريقة المناسبة لـ ${patient.full_name} — تاريخ المريض الطبي متصل تلقائياً بالقراءة فقط.`
                : `Choose your preferred workflow for ${patient.full_name} — their full chart history is loaded read-only.`
              : isAr
                ? "اختر بين التسجيل الصوتي، أو الكتابة والدردشة مع الذكاء الاصطناعي، أو الحفظ المباشر بدون ذكاء اصطناعي."
                : "Choose between voice recording, typing/chatting with AI, or direct manual saving with zero AI."}
          </p>
        </div>
      </div>

      {/* 3 Choice Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Choice 1: Record & Analyze */}
        <button
          type="button"
          onClick={onChooseRecord}
          className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-clinical-200 bg-surface p-6 text-start shadow-[0_14px_34px_-22px_rgba(10,51,48,0.22)] transition duration-200 hover:-translate-y-1 hover:border-clinical-600 hover:shadow-[0_24px_48px_-20px_rgba(10,51,48,0.3)]"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-clinical-600 to-emerald-500" />
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-b from-clinical-700 to-clinical-900 text-white shadow-sm">
                <Mic className="h-6 w-6" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-clinical-50 px-2.5 py-0.5 text-[10px] font-bold text-clinical-800 ring-1 ring-clinical-200">
                <Sparkles className="h-3 w-3" />
                {isAr ? "تسجيل صوتي" : "Voice AI"}
              </span>
            </div>
            <h2 className="mt-4 text-lg font-bold text-ink group-hover:text-clinical-900">
              {isAr ? "تسجيل وتحليل المحادثة" : "Record & Analyze"}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              {isAr
                ? "سجّل المحادثة باللهجة المصرية — يستمع الذكاء الاصطناعي، يقترح أسئلة وفحوصات لحظياً، ثم يعرض التشخيصات الـ ٥ والخطة العلاجية."
                : "Record the doctor-patient conversation live — get real-time questions, top 5 ranked diagnoses, Egyptian medications & editable save draft."}
            </p>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-border-hairline pt-4 text-xs font-bold text-clinical-800">
            <span>{isAr ? "فتح شاشة التسجيل" : "Open Voice Recorder"}</span>
            <span>{isAr ? "←" : "→"}</span>
          </div>
        </button>

        {/* Choice 2: Type / Chat & Analyze */}
        <button
          type="button"
          onClick={onChooseTypeChat}
          className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-sky-200 bg-surface p-6 text-start shadow-[0_14px_34px_-22px_rgba(14,116,144,0.18)] transition duration-200 hover:-translate-y-1 hover:border-sky-600 hover:shadow-[0_24px_48px_-20px_rgba(14,116,144,0.28)]"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-cyan-500" />
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-b from-sky-600 to-sky-800 text-white shadow-sm">
                <MessageSquareText className="h-6 w-6" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-sky-900 ring-1 ring-sky-200">
                <Sparkles className="h-3 w-3" />
                {isAr ? "محادثة نصية" : "Chat AI"}
              </span>
            </div>
            <h2 className="mt-4 text-lg font-bold text-ink group-hover:text-sky-900">
              {isAr ? "كتابة وتحليل مع AI" : "Type & Analyze"}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              {isAr
                ? "اكتب حالة المريض والأعراض والتحاليل مباشرة في شات مع الطبيب المساعد الذكي ليساعدك في التشخيص والعلاج ثم احفظ الزيارة."
                : "Type the patient's symptoms, vitals, AUS/Lab findings and chat directly with your AI Assistant Doctor for diagnosis & treatment, then save."}
            </p>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-border-hairline pt-4 text-xs font-bold text-sky-800">
            <span>{isAr ? "بدء الدردشة الطبية" : "Open AI Case Chat"}</span>
            <span>{isAr ? "←" : "→"}</span>
          </div>
        </button>

        {/* Choice 3: Direct Save (No AI) */}
        <button
          type="button"
          onClick={onChooseDirectSave}
          className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-emerald-200 bg-surface p-6 text-start shadow-[0_14px_34px_-22px_rgba(15,36,34,0.12)] transition duration-200 hover:-translate-y-1 hover:border-emerald-600 hover:shadow-[0_24px_48px_-20px_rgba(16,185,129,0.24)]"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-b from-emerald-600 to-emerald-800 text-white shadow-sm">
                <ClipboardCheck className="h-6 w-6" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 ring-1 ring-emerald-200">
                <Zap className="h-3 w-3" />
                {isAr ? "بدون AI" : "No AI · Instant"}
              </span>
            </div>
            <h2 className="mt-4 text-lg font-bold text-ink group-hover:text-emerald-900">
              {isAr ? "حفظ الزيارة مباشرة" : "Direct Save Visit"}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              {isAr
                ? "اذهب مباشرة لاستمارة الحفظ لإدخال بيانات المريض والزيارة (الضغط، الحرارة، السونار، التحاليل، التشخيص، الروشتة) بدون استخدام AI."
                : "Skip AI completely and go straight to the visit save sheet to enter vitals, AUS/Echo/Lab, diagnosis & medications directly."}
            </p>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-border-hairline pt-4 text-xs font-bold text-emerald-800">
            <span>{isAr ? "الذهاب للحفظ المباشر" : "Go Directly to Save"}</span>
            <span>{isAr ? "←" : "→"}</span>
          </div>
        </button>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
        {isAr
          ? "الطبيب فقط هو من يحفظ أو يعدّل ملفات المرضى في قاعدة البيانات."
          : "Only you can edit or save patient records — AI never modifies your database."}
      </p>
    </section>
  );
}
