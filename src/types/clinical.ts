export type Likelihood = "High" | "Moderate" | "Low";

export type LanguageMode = "en" | "ar";

export type SpeakerRole = "doctor" | "patient";

export interface TranscriptLine {
  id: string;
  speaker: SpeakerRole;
  speakerLabelAr?: string;
  speakerLabelEn?: string;
  timestamp: string;
  textAr: string;
  hasImportantInfo?: boolean;
  /** True when this utterance occurred simultaneously / overlapping with the other speaker */
  isOverlap?: boolean;
}

export type ImportantInfoCategory = "alarm" | "symptom" | "trigger" | "relief";

export interface ImportantPatientInfo {
  id: string;
  summaryEn: string;
  summaryAr: string;
  quoteAr: string;
  category: ImportantInfoCategory;
  timestamp: string;
  appearsAtLine: number;
}

export interface LiveSuggestedQuestion {
  id: string;
  questionEn: string;
  questionAr: string;
  rationaleEn: string;
  rationaleAr: string;
  /** Exact short patient quote/topic from the dialogue that triggered this question */
  triggeredByAr?: string;
  priority: "urgent" | "standard";
}

export type ClinicalActionCategory =
  | "exam"
  | "lab"
  | "imaging"
  | "endoscopy"
  | "urgent";

export interface LiveSuggestedAction {
  id: string;
  category: ClinicalActionCategory;
  actionEn: string;
  actionAr: string;
  rationaleEn: string;
  rationaleAr: string;
  /** Exact short patient quote from the dialogue justifying this specific order/action */
  triggeredByAr: string;
  priority: "urgent" | "standard";
}

export interface MedicalReference {
  pmid: string;
  title: string;
  journal: string;
  year: string;
  url: string;
  source?: "PubMed" | "EuropePMC" | "StatPearls" | "FDA" | "MedlinePlus";
  abstractSnippet?: string;
}

export interface ExpectedDisease {
  /** Always kept in English (scientific disease name) */
  condition: string;
  confidenceRate: number; // 0-100
  likelihood: Likelihood;
  reasoningEn: string;
  reasoningAr: string;
  matchingSymptomsEn: string[];
  matchingSymptomsAr: string[];
  /** Authoritative society guideline backing this clinical assessment (always English) */
  guidelineSource?: string;
  /** Live verified NIH PubMed / MEDLINE peer-reviewed literature links */
  pubmedReferences?: MedicalReference[];
  /** Enriched doctor-style synthesis shown on the #1 primary suggestion */
  painPatternEn?: string;
  painPatternAr?: string;
  recommendedNextStepEn?: string;
  recommendedNextStepAr?: string;
}

export interface PlannedImagingOrProcedure {
  /** Always kept in English (e.g., "Abdominal Ultrasound (Sonar)", "Upper GI Endoscopy (EGD)") */
  name: string;
  urgency: "Urgent" | "Routine";
  purposeEn: string;
  purposeAr: string;
  prepNoteEn: string;
  prepNoteAr: string;
  guidelineBasis: string;
}

export interface PlannedLabTest {
  /** Always kept in English (e.g., "H. pylori Monoclonal Stool Antigen", "CBC + Ferritin") */
  name: string;
  urgency: "Urgent" | "Routine";
  purposeEn: string;
  purposeAr: string;
  prepNoteEn: string;
  prepNoteAr: string;
  guidelineBasis: string;
}

export interface PlannedMedication {
  /** Always kept in English generic/regimen name */
  genericName: string;
  drugClass: string;
  typicalRegimenEn: string;
  typicalRegimenAr: string;
  indicationEn: string;
  indicationAr: string;
  safetyWarningEn: string;
  safetyWarningAr: string;
  guidelineBasis: string;
  /** Auto-verified live from U.S. FDA OpenFDA Drug Labeling API */
  fdaLabelUrl?: string;
}

export interface NextStepManagementPlan {
  /** Personalized comorbidity, pregnancy, hepatic/renal, or drug-interaction alerts triggered by this specific patient's history */
  patientSafetyAlertsEn?: string[];
  patientSafetyAlertsAr?: string[];
  imagingAndProcedures: PlannedImagingOrProcedure[];
  labTests: PlannedLabTest[];
  medications: PlannedMedication[];
  lifestyleAndPrecautionsEn: string[];
  lifestyleAndPrecautionsAr: string[];
}

export interface ClinicalAnalysis {
  /** True when at least one real medical symptom/clinical discussion was clearly understood; false if silent, unintelligible, or greetings-only */
  understoodClinicalConversation?: boolean;
  unclearReasonEn?: string;
  unclearReasonAr?: string;
  chiefComplaintEn: string;
  chiefComplaintAr: string;
  conclusionEn: string;
  conclusionAr: string;
  importantPatientInfo: ImportantPatientInfo[];
  alarmFlagsEn: string[];
  alarmFlagsAr: string[];
  diseases: ExpectedDisease[];
  followUpQuestionsEn: string[];
  followUpQuestionsAr: string[];
  managementPlan?: NextStepManagementPlan;
}

export interface AssistantClinicalCard {
  /** Always English scientific condition/topic title (e.g., "Acute Cholecystitis", "Anal Fissure") */
  conditionTitle: string;
  /** Authoritative guideline backing this plan (e.g., "Tokyo Guidelines TG18", "ACG 2024") */
  guidelineBasis: string;
  /** Required X-rays, Abdominal Ultrasound (Sonar), CT/MRI, or Endoscopy */
  imagingAndProcedures: string[];
  /** Required laboratory tests & pre-test rules */
  labTests: string[];
  /** Specific medications with generic name, dose, route, timing & duration */
  medications: string[];
  /** Critical safety check, contraindication, or bedside clinical pearl */
  clinicalPearl: string;
}

export interface ChatMessage {
  id: string;
  role: "doctor" | "ai";
  content: string;
  timestamp: string;
  clinicalCard?: AssistantClinicalCard | null;
  references?: MedicalReference[];
  suggestedFollowUps?: string[];
}

export type SessionPhase =
  | "patients"
  | "patient-detail"
  | "doctor-profile"
  | "visit-mode"
  | "type-analyze"
  | "manual-save"
  | "idle"
  | "recording"
  | "analyzing"
  | "results";

export interface DoctorAppPreferences {
  defaultLang: LanguageMode;
  defaultVisitMode: "ask" | "record" | "type" | "manual";
  textScale: "normal" | "large" | "xlarge";
  liveSyncIntervalSec: 20 | 30;
}

export interface DoctorAccountProfile {
  id: string;
  username: string;
  is_active: boolean;
  profile_completed: boolean;
  full_name_en: string;
  full_name_ar: string;
  specialty_en: string;
  specialty_ar: string;
  clinic_name: string;
  photo_data_url: string;
  bound_device_id: string | null;
  bound_device_label: string;
  bound_at: string | null;
  last_login_at: string | null;
  created_at: string;
}

export interface PatientRecord {
  id: string;
  doctor_id: string;
  full_name: string;
  address: string;
  age: number | null;
  occupation: string;
  marital_status: string;
  special_habits: string;
  gender: "male" | "female" | null;
  phone: string;
  complaint: string;
  blood_pressure: string;
  temperature: string;
  weight: string;
  aus: string;
  echo: string;
  other_imaging: string;
  lab: string;
  past_hx: string;
  chronic_conditions: string;
  allergies: string;
  current_medications: string;
  surgical_history: string;
  diagnosis: string;
  next_visit: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface PatientVisitRecord {
  id: string;
  patient_id: string;
  doctor_id: string;
  visit_date: string;
  chief_complaint: string;
  conclusion: string;
  blood_pressure: string;
  temperature: string;
  weight: string;
  aus: string;
  echo: string;
  other_imaging: string;
  previous_inv: string;
  lab: string;
  lab_panel: Record<string, string>;
  diagnosis: string;
  labs_and_imaging: string;
  previous_ttt: string;
  prescribed_medications: string;
  requested_inv: string;
  next_visit: string;
  doctor_notes: string;
  created_at: string;
  updated_at: string;
}
