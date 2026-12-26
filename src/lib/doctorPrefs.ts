import type { DoctorAppPreferences } from "@/types/clinical";

export const DEFAULT_DOCTOR_PREFS: DoctorAppPreferences = {
  defaultLang: "en",
  defaultVisitMode: "ask",
  textScale: "normal",
  liveSyncIntervalSec: 30,
};

function prefsKey(doctorId: string): string {
  return `roomside_doc_prefs_v1_${doctorId}`;
}

export function loadDoctorPreferences(doctorId: string): DoctorAppPreferences {
  if (typeof window === "undefined") return DEFAULT_DOCTOR_PREFS;
  try {
    const raw = window.localStorage.getItem(prefsKey(doctorId));
    if (!raw) return DEFAULT_DOCTOR_PREFS;
    const parsed = JSON.parse(raw) as Partial<DoctorAppPreferences>;
    return {
      defaultLang: parsed.defaultLang === "ar" ? "ar" : "en",
      defaultVisitMode:
        parsed.defaultVisitMode === "record" ||
        parsed.defaultVisitMode === "type" ||
        parsed.defaultVisitMode === "manual"
          ? parsed.defaultVisitMode
          : "ask",
      textScale:
        parsed.textScale === "large" || parsed.textScale === "xlarge"
          ? parsed.textScale
          : "normal",
      liveSyncIntervalSec: parsed.liveSyncIntervalSec === 20 ? 20 : 30,
    };
  } catch {
    return DEFAULT_DOCTOR_PREFS;
  }
}

export function saveDoctorPreferences(
  doctorId: string,
  prefs: DoctorAppPreferences
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(prefsKey(doctorId), JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}
