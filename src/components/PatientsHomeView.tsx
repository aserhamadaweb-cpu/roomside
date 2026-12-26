"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  UserPlus,
  FolderHeart,
  FolderOpen,
  LogOut,
  Loader2,
  AlertCircle,
  Calendar,
  ShieldCheck,
  UserRound,
  Stethoscope,
  MapPin,
  ArrowUpRight,
  X,
} from "lucide-react";

const ARABIC_QUICK_LETTERS = [
  "أ", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص",
  "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "ه", "و", "ي",
];
import type {
  DoctorAccountProfile,
  LanguageMode,
  PatientRecord,
  PatientVisitRecord,
} from "@/types/clinical";

export interface PatientWithLastVisit extends PatientRecord {
  lastVisit?: PatientVisitRecord | null;
  visitCount: number;
  visits?: PatientVisitRecord[];
}

interface PatientsHomeViewProps {
  lang: LanguageMode;
  doctor: DoctorAccountProfile;
  refreshTrigger: number;
  initialPatients?: PatientWithLastVisit[] | null;
  initialTotalCount?: number | null;
  onStartExistingPatient: (
    patient: PatientRecord,
    visits: PatientVisitRecord[]
  ) => void;
  onStartNewPatient: () => void;
  onEditPatientChart: (
    patient: PatientRecord,
    visits: PatientVisitRecord[]
  ) => void;
  onLogout: () => void;
}

export function PatientsHomeView({
  lang,
  doctor,
  refreshTrigger,
  initialPatients,
  initialTotalCount,
  onStartExistingPatient,
  onStartNewPatient,
  onEditPatientChart,
  onLogout,
}: PatientsHomeViewProps) {
  const isAr = lang === "ar";
  const hasPreloaded = Array.isArray(initialPatients);
  const [patients, setPatients] = useState<PatientWithLastVisit[]>(
    () => initialPatients ?? []
  );
  const [totalCount, setTotalCount] = useState<number>(
    () => initialTotalCount ?? initialPatients?.length ?? 0
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(() =>
    Math.max(
      1,
      Math.ceil((initialTotalCount ?? initialPatients?.length ?? 0) / 50)
    )
  );
  const hasRowsRef = useRef((initialPatients?.length ?? 0) > 0);
  const [loadingList, setLoadingList] = useState(!hasPreloaded);
  const [searching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedLetter, setSelectedLetter] = useState("");
  const [dbError, setDbError] = useState<string | null>(null);
  const [openingPatientId, setOpeningPatientId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
      setPage(1);
    }, 200);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const fetchPatients = useCallback(
    async (targetPage: number, query: string, letter: string) => {
      // Only show skeleton spinner when the directory is empty; silently revalidate otherwise!
      if (!hasRowsRef.current) {
        setLoadingList(true);
      } else {
        setSearching(true);
      }
      setDbError(null);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: "50",
        });
        if (query) params.set("q", query);
        if (letter) params.set("letter", letter);
        const res = await fetch(`/api/patients?${params.toString()}`);
        const text = await res.text();
        let data: {
          patients?: PatientWithLastVisit[];
          totalCount?: number;
          totalPages?: number;
          error?: string;
        } = {};
        try {
          data = JSON.parse(text) as typeof data;
        } catch {
          throw new Error(`Unexpected response (HTTP ${res.status}).`);
        }
        if (!res.ok) throw new Error(data.error || "Failed to load patients.");
        const nextList = data.patients ?? [];
        hasRowsRef.current = nextList.length > 0;
        setPatients(nextList);
        setTotalCount(data.totalCount ?? nextList.length);
        setTotalPages(data.totalPages ?? 1);
      } catch (err) {
        setDbError(
          err instanceof Error ? err.message : "Failed to load patients."
        );
      } finally {
        setLoadingList(false);
        setSearching(false);
      }
    },
    []
  );

  useEffect(() => {
    // Skip redundant initial mount fetch when RoomsideApp already preloaded page 1 + totalPatientsCount!
    if (
      refreshTrigger === 0 &&
      page === 1 &&
      !debouncedQuery &&
      !selectedLetter &&
      hasPreloaded &&
      initialTotalCount !== null &&
      initialTotalCount !== undefined
    ) {
      return;
    }
    const timer = setTimeout(() => {
      void fetchPatients(page, debouncedQuery, selectedLetter);
    }, 0);
    return () => clearTimeout(timer);
  }, [
    refreshTrigger,
    page,
    debouncedQuery,
    selectedLetter,
    hasPreloaded,
    initialTotalCount,
    fetchPatients,
  ]);

  const loadVisitsFor = async (
    patientId: string
  ): Promise<PatientVisitRecord[]> => {
    const res = await fetch(`/api/patients/${patientId}/visits`);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.visits as PatientVisitRecord[]) ?? [];
  };

  const handleSelectForConsultation = async (p: PatientWithLastVisit) => {
    if (Array.isArray(p.visits)) {
      onStartExistingPatient(p, p.visits);
      return;
    }
    setOpeningPatientId(p.id);
    const visits = await loadVisitsFor(p.id);
    setOpeningPatientId(null);
    onStartExistingPatient(p, visits);
  };

  const handleOpenChart = async (p: PatientWithLastVisit) => {
    if (Array.isArray(p.visits)) {
      onEditPatientChart(p, p.visits);
      return;
    }
    setOpeningPatientId(p.id);
    const visits = await loadVisitsFor(p.id);
    setOpeningPatientId(null);
    onEditPatientChart(p, visits);
  };

  const doctorName = isAr
    ? doctor.full_name_ar || doctor.full_name_en
    : doctor.full_name_en;

  const filtered = patients;

  const totalVisitsCount = useMemo(
    () => patients.reduce((acc, p) => acc + (p.visitCount || 0), 0),
    [patients]
  );

  const getPatientInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.trim().slice(0, 2).toUpperCase() || "PT";
  };

  return (
    <section className="mx-auto w-full max-w-6xl space-y-5">
      {/* Top Hero Action Bar */}
      <div className="relative overflow-hidden rounded-3xl border border-clinical-200/70 bg-gradient-to-br from-surface via-surface to-clinical-50/70 p-6 shadow-[0_18px_48px_-26px_rgba(10,51,48,0.2)] sm:p-7">
        <div className="pointer-events-none absolute -end-16 -top-16 h-48 w-48 rounded-full bg-clinical-200/25 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-clinical-200 bg-clinical-50/90 px-3 py-1 text-[11px] font-semibold text-clinical-800">
                <Stethoscope className="h-3.5 w-3.5 text-clinical-700" />
                <span>
                  {doctorName} · {isAr ? "سجل المرضى" : "Patient Directory"}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-border-hairline bg-surface/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-ink-secondary">
                {totalCount.toLocaleString()} {isAr ? "مريض" : "patients"} ·{" "}
                {totalVisitsCount} {isAr ? "زيارة (الصفحة)" : "visits (page)"}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {isAr
                ? "اختر مريضاً أو ابدأ زيارة جديدة"
                : "Select a Patient or Start a New Visit"}
            </h1>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
              {isAr
                ? "اضغط على اسم أي مريض لفتح صفحته الكاملة، أو اختر «بدء الكشف» لاختيار التسجيل أو الشات أو الحفظ المباشر."
                : "Click any patient row to open their full chart page, or click Start Visit to choose Voice AI, Type Chat, or Direct Save."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartNewPatient}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-b from-clinical-700 to-clinical-900 px-5 py-3 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(10,51,48,0.55)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0"
            >
              <UserPlus className="h-4 w-4" />
              {isAr ? "مريض جديد +" : "+ New Patient"}
            </button>

            <button
              type="button"
              onClick={onLogout}
              title={isAr ? "تسجيل الخروج" : "Sign out"}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-border-hairline bg-surface/90 px-3.5 py-3 text-xs font-semibold text-ink-muted transition hover:border-alert-border hover:bg-alert-bg hover:text-alert-ink"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {dbError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-alert-border bg-alert-bg p-4 text-xs font-medium text-alert-ink">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{dbError}</span>
        </div>
      )}

      {/* Prominent, Effortless Arabic Name Search + أ-ي Quick-Filter Bar */}
      <div className="rounded-3xl border-2 border-clinical-200/90 bg-surface p-4 shadow-[0_14px_38px_-20px_rgba(10,51,48,0.16)] sm:p-5">
        <div className="flex items-center gap-2.5 rounded-2xl border border-clinical-200 bg-clinical-50/40 px-4 shadow-inner transition focus-within:border-clinical-600 focus-within:bg-surface focus-within:ring-4 focus-within:ring-clinical-100">
          <Search className="h-5 w-5 shrink-0 text-clinical-700" />
          <input
            type="text"
            dir="auto"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSearchQuery("");
                setSelectedLetter("");
                setPage(1);
              }
            }}
            placeholder={
              isAr
                ? "اكتب اسم المريض بالعربي هنا (مثلاً: احمد ابراهيم، ثروت، فاطمه المنزله)..."
                : "Search patient by Arabic or English name (e.g., احمد، ثروت، المنزلة)..."
            }
            className="min-w-0 flex-1 bg-transparent py-3.5 text-base font-medium text-ink outline-none placeholder:text-ink-muted"
          />
          {searching && (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-clinical-700" />
          )}
          {(searchQuery || selectedLetter) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedLetter("");
                setPage(1);
              }}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-border-hairline bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-secondary transition hover:border-clinical-300 hover:bg-clinical-50 hover:text-clinical-900"
            >
              <X className="h-3.5 w-3.5" />
              {isAr ? "مسح" : "Clear"}
            </button>
          )}
        </div>

        {/* Instant Arabic Alphabet Quick-Jump Tabs (mirrors Dr. Mohamed's أ-ي folders) */}
        <div dir="rtl" className="mt-3 flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setSelectedLetter("");
              setPage(1);
            }}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
              !selectedLetter
                ? "bg-clinical-800 text-white shadow-2xs"
                : "border border-border-hairline bg-canvas text-ink-secondary hover:border-clinical-300 hover:bg-clinical-50 hover:text-clinical-900"
            }`}
          >
            الكل
          </button>
          {ARABIC_QUICK_LETTERS.map((ltr) => {
            const active = selectedLetter === ltr;
            return (
              <button
                key={ltr}
                type="button"
                onClick={() => {
                  setSelectedLetter(active ? "" : ltr);
                  setPage(1);
                }}
                className={`min-w-[28px] cursor-pointer rounded-lg px-2 py-1 text-xs font-bold transition ${
                  active
                    ? "bg-clinical-800 text-white shadow-2xs"
                    : "border border-border-hairline bg-canvas text-ink-secondary hover:border-clinical-300 hover:bg-clinical-50 hover:text-clinical-900"
                }`}
              >
                {ltr}
              </button>
            );
          })}
        </div>
      </div>

      {/* Patients Table Card */}
      <div className="overflow-hidden rounded-3xl border border-border-hairline bg-surface shadow-[0_12px_36px_-22px_rgba(10,51,48,0.14)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline bg-canvas/50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FolderHeart className="h-4 w-4 text-clinical-700" />
            <h2 className="text-sm font-bold text-ink">
              {debouncedQuery || selectedLetter
                ? isAr
                  ? `نتائج البحث (${totalCount.toLocaleString()} مريض)`
                  : `Search Results (${totalCount.toLocaleString()} matches)`
                : isAr
                  ? `المرضى المسجلون (${totalCount.toLocaleString()} مريض)`
                  : `Registered Patients (${totalCount.toLocaleString()})`}
            </h2>
            {selectedLetter && (
              <span className="rounded-full bg-clinical-100 px-2.5 py-0.5 text-xs font-bold text-clinical-900">
                {isAr ? `حرف: ${selectedLetter}` : `Letter: ${selectedLetter}`}
              </span>
            )}
          </div>
          <span className="text-[11px] text-ink-muted">
            {isAr
              ? "البحث ذكي: يتعرف تلقائياً على أ/إ/آ/ا و ة/ه و ى/ي حتى بدون همزات"
              : "Smart Arabic search: matches أ/إ/آ/ا, ة/ه & ى/ي automatically"}
          </span>
        </div>

        {loadingList ? (
          <div className="py-16 text-center text-xs text-ink-muted">
            <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-clinical-700" />
            {isAr ? "جاري تحميل قائمة المرضى..." : "Loading patient directory..."}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <UserRound className="mx-auto h-10 w-10 text-ink-muted/60" />
            <h3 className="mt-3 text-sm font-bold text-ink">
              {searchQuery
                ? isAr
                  ? "لا توجد نتائج مطابقة للبحث"
                  : "No matching patients found"
                : isAr
                  ? "لا يوجد مرضى مسجلون بعد"
                  : "No patients recorded yet"}
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              {isAr
                ? "اضغط «مريض جديد + بدء الكشف» لتسجيل أول مريض في عيادتك."
                : "Click + New Patient above to start your first consultation and save their chart."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-border-hairline bg-canvas/70 text-[11px] font-semibold text-ink-muted uppercase">
                  <th className="px-5 py-3 text-start">
                    {isAr ? "المريض" : "Patient"}
                  </th>
                  <th className="px-4 py-3 text-start">
                    {isAr ? "التاريخ المرضي والعنوان" : "Past History & Residence"}
                  </th>
                  <th className="px-4 py-3 text-start">
                    {isAr ? "آخر زيارة وتشخيص" : "Last Visit & Diagnosis"}
                  </th>
                  <th className="px-5 py-3 text-end">
                    {isAr ? "الإجراء" : "Action"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline/80">
                {filtered.map((p) => {
                  const isBusy = openingPatientId === p.id;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => void handleOpenChart(p)}
                      className="group cursor-pointer transition hover:bg-clinical-50/45"
                    >
                      <td className="px-5 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-clinical-200 bg-gradient-to-br from-clinical-50 to-emerald-50/70 font-mono text-xs font-bold text-clinical-800 shadow-2xs transition group-hover:border-clinical-400">
                            {getPatientInitials(p.full_name)}
                          </div>
                          <div>
                            <p className="flex items-center gap-1 text-sm font-bold text-ink transition group-hover:text-clinical-800">
                              <span>{p.full_name}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-clinical-600 opacity-0 transition group-hover:opacity-100" />
                            </p>
                            <p className="mt-0.5 text-[11px] text-ink-muted">
                              {p.age ? `${p.age} ${isAr ? "سنة" : "y/o"}` : ""}
                              {p.gender
                                ? ` · ${
                                    p.gender === "male"
                                      ? isAr
                                        ? "ذكر"
                                        : "Male"
                                      : isAr
                                        ? "أنثى"
                                        : "Female"
                                  }`
                                : ""}
                              {p.phone ? ` · ${p.phone}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="max-w-xs px-4 py-4 align-middle">
                        {p.past_hx || p.chronic_conditions ? (
                          <p className="line-clamp-2 font-medium text-clinical-900">
                            {p.past_hx || p.chronic_conditions}
                          </p>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                        {p.address && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-ink-muted">
                            <MapPin className="h-3 w-3 text-clinical-600" />
                            {p.address}
                          </p>
                        )}
                      </td>

                      <td className="max-w-xs px-4 py-3.5 align-top">
                        {p.lastVisit ? (
                          <div>
                            <span
                              dir="ltr"
                              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-clinical-800"
                            >
                              <Calendar className="h-3 w-3" />
                              {p.lastVisit.visit_date}
                            </span>
                            <p className="mt-0.5 line-clamp-1 font-semibold text-ink">
                              {p.lastVisit.diagnosis}
                            </p>
                            <p className="text-[10px] text-ink-muted">
                              {p.visitCount}{" "}
                              {isAr ? "زيارة مسجلة" : "recorded visit(s)"}
                            </p>
                          </div>
                        ) : (
                          <span className="text-ink-muted">
                            {isAr ? "لا توجد زيارات بعد" : "No visits yet"}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-end align-middle">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleSelectForConsultation(p);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-clinical-700 to-clinical-900 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:brightness-110 disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Stethoscope className="h-3.5 w-3.5" />
                            )}
                            {isAr ? "بدء الكشف" : "Start Visit"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleOpenChart(p);
                            }}
                            title={isAr ? "فتح صفحة المريض الكاملة" : "Open Full Patient Page"}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary transition hover:border-clinical-300 hover:bg-clinical-50/50 hover:text-clinical-900"
                          >
                            <FolderOpen className="h-3.5 w-3.5 text-clinical-700" />
                            <span className="hidden sm:inline">
                              {isAr ? "الملف" : "Open"}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-hairline bg-canvas/50 px-5 py-3 text-xs">
                <span className="font-mono text-ink-secondary">
                  {isAr
                    ? `صفحة ${page} من ${totalPages.toLocaleString()} · الإجمالي ${totalCount.toLocaleString()} مريض`
                    : `Page ${page} of ${totalPages.toLocaleString()} · ${totalCount.toLocaleString()} total patients`}
                </span>
                <div className="flex items-center gap-2">
                  {searching && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-clinical-700" />
                  )}
                  <button
                    type="button"
                    disabled={page <= 1 || searching}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="cursor-pointer rounded-xl border border-border-hairline bg-surface px-3 py-1.5 font-semibold text-ink transition hover:border-clinical-300 hover:bg-clinical-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isAr ? "السابق" : "Previous"}
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || searching}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="cursor-pointer rounded-xl border border-border-hairline bg-surface px-3 py-1.5 font-semibold text-ink transition hover:border-clinical-300 hover:bg-clinical-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isAr ? "التالي" : "Next"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
