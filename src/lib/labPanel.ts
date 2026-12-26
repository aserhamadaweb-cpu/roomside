export type LabPanelData = Record<string, string>;

export interface LabFieldDef {
  key: string;
  label: string;
  hint?: string;
}

export interface LabGroupDef {
  id: string;
  titleEn: string;
  titleAr: string;
  fields: LabFieldDef[];
}

/**
 * Exact 46-field structured LAST LAB panel from the clinic patient sheet (Pages 2 & 3),
 * organized into 6 fast-scan clinical groups.
 */
export const LAB_PANEL_GROUPS: LabGroupDef[] = [
  {
    id: "liver_viral",
    titleEn: "Liver & Viral Hepatitis",
    titleAr: "وظائف الكبد والفيروسات",
    fields: [
      { key: "hcv_ab", label: "HCV Ab", hint: "Neg / Pos" },
      { key: "hbs_ag", label: "HBs Ag", hint: "Neg / Pos" },
      { key: "hcv_pcr", label: "HCV PCR", hint: "IU/mL" },
      { key: "hbv_pcr", label: "HBV PCR", hint: "IU/mL" },
      { key: "alt", label: "ALT", hint: "U/L" },
      { key: "ast", label: "AST", hint: "U/L" },
      { key: "alb", label: "Alb", hint: "g/dL" },
      { key: "bil", label: "Bil", hint: "mg/dL" },
      { key: "direct", label: "Direct", hint: "mg/dL" },
      { key: "indirect", label: "InDirect", hint: "mg/dL" },
      { key: "inr", label: "INR", hint: "ratio" },
      { key: "ap", label: "AP", hint: "ALP U/L" },
      { key: "afp", label: "AFP", hint: "ng/mL" },
    ],
  },
  {
    id: "cbc_iron",
    titleEn: "CBC & Iron Profile",
    titleAr: "صورة الدم والحديد",
    fields: [
      { key: "cbc", label: "CBC", hint: "Hb / WBC / Plt" },
      { key: "fe", label: "FE", hint: "Serum Iron" },
      { key: "ts", label: "TS", hint: "TSAT %" },
      { key: "ferritin", label: "FERRITIN", hint: "ng/mL" },
    ],
  },
  {
    id: "renal_electrolytes",
    titleEn: "Renal & Electrolytes",
    titleAr: "الكلى والأملاح",
    fields: [
      { key: "cr", label: "CR", hint: "mg/dL" },
      { key: "bun", label: "BUN", hint: "mg/dL" },
      { key: "uric_a", label: "Uric A", hint: "mg/dL" },
      { key: "alb_cr_ratio", label: "Alb/Cr Ratio", hint: "mg/g" },
      { key: "na", label: "NA", hint: "mEq/L" },
      { key: "k", label: "K", hint: "mEq/L" },
      { key: "ca", label: "CA", hint: "mg/dL" },
    ],
  },
  {
    id: "diabetes_thyroid",
    titleEn: "Diabetes & Thyroid",
    titleAr: "السكر والغدة الدرقية",
    fields: [
      { key: "rbs", label: "RBS", hint: "mg/dL" },
      { key: "fbs", label: "FBS", hint: "mg/dL" },
      { key: "ppbs", label: "PPBS", hint: "mg/dL" },
      { key: "hba1c", label: "HBA1C", hint: "%" },
      { key: "tsh", label: "TSH", hint: "mIU/L" },
      { key: "free_t4", label: "Free T4", hint: "ng/dL" },
      { key: "free_t3", label: "Free T3", hint: "pg/mL" },
    ],
  },
  {
    id: "lipids_markers",
    titleEn: "Lipids & Tumor Markers",
    titleAr: "الدهون ودلالات الأورام",
    fields: [
      { key: "choles", label: "Choles", hint: "mg/dL" },
      { key: "tg", label: "TG", hint: "mg/dL" },
      { key: "ldl", label: "LDL", hint: "mg/dL" },
      { key: "hdl", label: "HDL", hint: "mg/dL" },
      { key: "ca19_9", label: "CA19.9", hint: "U/mL" },
      { key: "cea", label: "CEA", hint: "ng/mL" },
    ],
  },
  {
    id: "gi_autoimmune_ecg",
    titleEn: "GI / Stool / Urine, Autoimmune & ECG",
    titleAr: "البراز والبول والمناعة ورسم القلب",
    fields: [
      { key: "hp_stool_ag", label: "HP Stool Ag", hint: "Neg / Pos" },
      { key: "antibil_ab", label: "AntiBil Ab", hint: "Neg / Pos" },
      { key: "stool_a", label: "Stool A", hint: "Ova / Pus / RBCs" },
      { key: "urine_a", label: "Urine A", hint: "Pus / RBCs / Alb" },
      { key: "esr", label: "ESR", hint: "mm/hr" },
      { key: "crp", label: "CRP", hint: "mg/L" },
      { key: "ana", label: "ANA", hint: "Neg / Titer" },
      { key: "rf", label: "RF", hint: "IU/mL" },
      { key: "ecg", label: "ECG", hint: "SR / Findings" },
    ],
  },
];

export const ALL_LAB_FIELDS: LabFieldDef[] = LAB_PANEL_GROUPS.flatMap((g) => g.fields);
export const VALID_LAB_KEYS = new Set(ALL_LAB_FIELDS.map((f) => f.key));
export const LAB_LABEL_BY_KEY: Record<string, string> = Object.fromEntries(
  ALL_LAB_FIELDS.map((f) => [f.key, f.label])
);

/**
 * Strips unknown keys, trims values, drops empties, and caps length safely.
 */
export function sanitizeLabPanel(raw: unknown): LabPanelData {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: LabPanelData = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = k.trim().toLowerCase();
    if (!VALID_LAB_KEYS.has(key)) continue;
    const val = String(v ?? "").trim().slice(0, 120);
    if (val) out[key] = val;
  }
  return out;
}

export function countFilledLabs(panel?: LabPanelData | null): number {
  if (!panel || typeof panel !== "object") return 0;
  return Object.values(panel).filter((v) => String(v ?? "").trim().length > 0).length;
}

/**
 * Formats populated lab_panel entries as compact "LABEL: value" pairs for AI context & UI badges.
 */
export function formatLabPanelInline(panel?: LabPanelData | null): string {
  if (!panel || typeof panel !== "object") return "";
  const parts: string[] = [];
  for (const field of ALL_LAB_FIELDS) {
    const val = String(panel[field.key] ?? "").trim();
    if (val) {
      parts.push(`${field.label}: ${val}`);
    }
  }
  return parts.join(", ");
}
