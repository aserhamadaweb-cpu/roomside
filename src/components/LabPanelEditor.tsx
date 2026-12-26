"use client";

import { memo, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, FlaskConical } from "lucide-react";
import {
  ALL_LAB_FIELDS,
  countFilledLabs,
  LAB_PANEL_GROUPS,
  type LabPanelData,
} from "@/lib/labPanel";
import type { LanguageMode } from "@/types/clinical";

interface LabPanelEditorProps {
  lang: LanguageMode;
  value: LabPanelData;
  onChange?: (next: LabPanelData) => void;
  readOnly?: boolean;
  defaultOpen?: boolean;
  aiFilledCount?: number;
}

export const LabPanelEditor = memo(function LabPanelEditor({
  lang,
  value,
  onChange,
  readOnly = false,
  defaultOpen = false,
  aiFilledCount = 0,
}: LabPanelEditorProps) {
  const isAr = lang === "ar";
  const filledCount = useMemo(() => countFilledLabs(value), [value]);
  const [open, setOpen] = useState(defaultOpen || (!readOnly && filledCount > 0));

  const filledEntries = useMemo(
    () =>
      ALL_LAB_FIELDS.filter(
        (f) => String(value?.[f.key] ?? "").trim().length > 0
      ),
    [value]
  );

  const handleFieldChange = (key: string, nextVal: string) => {
    if (readOnly || !onChange) return;
    const next = { ...(value || {}) };
    if (nextVal.trim()) {
      next[key] = nextVal;
    } else {
      delete next[key];
    }
    onChange(next);
  };

  if (readOnly && filledCount === 0) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-clinical-200/90 bg-canvas/50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 bg-clinical-50/70 px-3.5 py-2.5 text-left transition hover:bg-clinical-100/60"
      >
        <div className="flex flex-wrap items-center gap-2">
          <FlaskConical className="h-4 w-4 text-clinical-700" />
          <span className="text-xs font-bold text-clinical-900">
            {isAr
              ? "جدول التحاليل التفصيلي · LAST LAB (46 تحليل)"
              : "Structured LAST LAB Panel (46 Tests)"}
          </span>
          {filledCount > 0 && (
            <span className="rounded-full bg-clinical-800 px-2 py-0.5 text-[10px] font-bold text-white">
              {filledCount} {isAr ? "مُسجل" : "filled"}
            </span>
          )}
          {aiFilledCount > 0 && !readOnly && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
              {isAr
                ? `تم ملء ${aiFilledCount} بالذكاء الاصطناعي`
                : `${aiFilledCount} AI-filled`}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-clinical-700">
          {open
            ? isAr
              ? "إخفاء"
              : "Hide"
            : isAr
              ? "فتح الجدول"
              : "Expand"}
          {open ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </span>
      </button>

      {/* Compact preview pills when collapsed */}
      {!open && filledEntries.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-t border-clinical-200/60 px-3.5 py-2.5">
          {filledEntries.map((f) => (
            <span
              key={f.key}
              dir="ltr"
              className="inline-flex items-center gap-1 rounded-lg border border-clinical-200 bg-surface px-2 py-0.5 font-mono text-[11px] text-ink"
            >
              <strong className="text-clinical-800">{f.label}:</strong>{" "}
              {value[f.key]}
            </span>
          ))}
        </div>
      )}

      {/* Full grouped 46-field table when expanded */}
      {open && (
        <div className="space-y-3.5 border-t border-clinical-200/70 p-3.5">
          {LAB_PANEL_GROUPS.map((group) => {
            const visibleFields = readOnly
              ? group.fields.filter(
                  (f) => String(value?.[f.key] ?? "").trim().length > 0
                )
              : group.fields;

            if (readOnly && visibleFields.length === 0) return null;

            return (
              <div
                key={group.id}
                className="rounded-xl border border-border-hairline bg-surface p-3"
              >
                <p className="mb-2 text-[11px] font-bold tracking-wide text-clinical-800 uppercase">
                  {isAr ? group.titleAr : group.titleEn}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {visibleFields.map((field) => {
                    const val = value?.[field.key] ?? "";
                    if (readOnly) {
                      return (
                        <div
                          key={field.key}
                          dir="ltr"
                          className="rounded-lg border border-clinical-100 bg-clinical-50/40 px-2.5 py-1.5"
                        >
                          <span className="block text-[10px] font-bold text-clinical-700">
                            {field.label}
                          </span>
                          <span className="font-mono text-xs font-semibold text-ink">
                            {val}
                          </span>
                        </div>
                      );
                    }
                    return (
                      <div key={field.key}>
                        <label
                          dir="ltr"
                          className="mb-0.5 block text-[10px] font-bold text-ink-muted"
                        >
                          {field.label}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={val}
                          onChange={(e) =>
                            handleFieldChange(field.key, e.target.value)
                          }
                          placeholder={field.hint || ""}
                          className={`w-full rounded-lg border px-2 py-1 font-mono text-xs text-ink outline-none transition focus:border-clinical-600 focus:bg-surface ${
                            val.trim()
                              ? "border-clinical-300 bg-clinical-50/60 font-semibold"
                              : "border-border-hairline bg-canvas/70"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
