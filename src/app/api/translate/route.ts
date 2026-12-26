import { NextResponse } from "next/server";
import { Type, type Schema } from "@google/genai";
import { getAuthenticatedDoctor, logAiUsage } from "@/lib/auth";
import {
  formatFriendlyGeminiError,
  generateJsonWithFallback,
  getGeminiErrorHttpStatus,
  LIVE_LISTENER_MODELS,
} from "@/lib/gemini";
import type { ClinicalAnalysis, LanguageMode } from "@/types/clinical";

const translateSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    chiefComplaint: { type: Type.STRING },
    conclusion: { type: Type.STRING },
    unclearReason: { type: Type.STRING },
    alarmFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
    importantSummaries: { type: Type.ARRAY, items: { type: Type.STRING } },
    diseases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          reasoning: { type: Type.STRING },
          matchingSymptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
          painPattern: { type: Type.STRING },
          recommendedNextStep: { type: Type.STRING },
        },
        required: [
          "reasoning",
          "matchingSymptoms",
          "painPattern",
          "recommendedNextStep",
        ],
      },
    },
    followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
    patientSafetyAlerts: { type: Type.ARRAY, items: { type: Type.STRING } },
    imagingNotes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          purpose: { type: Type.STRING },
          prepNote: { type: Type.STRING },
        },
        required: ["purpose", "prepNote"],
      },
    },
    labNotes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          purpose: { type: Type.STRING },
          prepNote: { type: Type.STRING },
        },
        required: ["purpose", "prepNote"],
      },
    },
    medNotes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          indication: { type: Type.STRING },
          safetyWarning: { type: Type.STRING },
        },
        required: ["indication", "safetyWarning"],
      },
    },
    lifestyleAndPrecautions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "chiefComplaint",
    "conclusion",
    "unclearReason",
    "alarmFlags",
    "importantSummaries",
    "diseases",
    "followUpQuestions",
    "patientSafetyAlerts",
    "imagingNotes",
    "labNotes",
    "medNotes",
    "lifestyleAndPrecautions",
  ],
};

interface TranslateResult {
  chiefComplaint: string;
  conclusion: string;
  unclearReason: string;
  alarmFlags: string[];
  importantSummaries: string[];
  diseases: Array<{
    reasoning: string;
    matchingSymptoms: string[];
    painPattern: string;
    recommendedNextStep: string;
  }>;
  followUpQuestions: string[];
  patientSafetyAlerts: string[];
  imagingNotes: Array<{ purpose: string; prepNote: string }>;
  labNotes: Array<{ purpose: string; prepNote: string }>;
  medNotes: Array<{ indication: string; safetyWarning: string }>;
  lifestyleAndPrecautions: string[];
}

export async function POST(request: Request) {
  try {
    const doctor = await getAuthenticatedDoctor();
    if (!doctor) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in on your authorized device." },
        { status: 401 }
      );
    }
    let body: { analysis?: ClinicalAnalysis; targetLang?: LanguageMode };
    try {
      body = (await request.json()) as {
        analysis?: ClinicalAnalysis;
        targetLang?: LanguageMode;
      };
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const analysis = body?.analysis;
    const targetLang: LanguageMode = body?.targetLang === "ar" ? "ar" : "en";
    if (!analysis) {
      return NextResponse.json(
        { error: "Missing analysis payload." },
        { status: 400 }
      );
    }

    const src = targetLang === "ar" ? "En" : "Ar";
    const mp = analysis.managementPlan;

    const payloadToTranslate = {
      chiefComplaint:
        src === "En" ? analysis.chiefComplaintEn : analysis.chiefComplaintAr,
      conclusion: src === "En" ? analysis.conclusionEn : analysis.conclusionAr,
      unclearReason:
        (src === "En" ? analysis.unclearReasonEn : analysis.unclearReasonAr) ??
        "",
      alarmFlags:
        (src === "En" ? analysis.alarmFlagsEn : analysis.alarmFlagsAr) ?? [],
      importantSummaries: (analysis.importantPatientInfo ?? []).map((i) =>
        src === "En" ? i.summaryEn : i.summaryAr
      ),
      diseases: (analysis.diseases ?? []).map((d) => ({
        reasoning: src === "En" ? d.reasoningEn : d.reasoningAr,
        matchingSymptoms:
          (src === "En" ? d.matchingSymptomsEn : d.matchingSymptomsAr) ?? [],
        painPattern:
          (src === "En" ? d.painPatternEn : d.painPatternAr) ?? "",
        recommendedNextStep:
          (src === "En" ? d.recommendedNextStepEn : d.recommendedNextStepAr) ??
          "",
      })),
      followUpQuestions:
        (src === "En"
          ? analysis.followUpQuestionsEn
          : analysis.followUpQuestionsAr) ?? [],
      patientSafetyAlerts:
        (src === "En"
          ? mp?.patientSafetyAlertsEn
          : mp?.patientSafetyAlertsAr) ?? [],
      imagingNotes: (mp?.imagingAndProcedures ?? []).map((x) => ({
        purpose: src === "En" ? x.purposeEn : x.purposeAr,
        prepNote: src === "En" ? x.prepNoteEn : x.prepNoteAr,
      })),
      labNotes: (mp?.labTests ?? []).map((x) => ({
        purpose: src === "En" ? x.purposeEn : x.purposeAr,
        prepNote: src === "En" ? x.prepNoteEn : x.prepNoteAr,
      })),
      medNotes: (mp?.medications ?? []).map((m) => ({
        indication: src === "En" ? m.indicationEn : m.indicationAr,
        safetyWarning: src === "En" ? m.safetyWarningEn : m.safetyWarningAr,
      })),
      lifestyleAndPrecautions:
        (src === "En"
          ? mp?.lifestyleAndPrecautionsEn
          : mp?.lifestyleAndPrecautionsAr) ?? [],
    };

    const instruction =
      targetLang === "ar"
        ? `Translate EVERY text value in this JSON into crisp, natural clinical ARABIC for an Egyptian doctor — while STRICTLY keeping all disease names, drug generic & Egyptian trade names (e.g., Pantoprazole, Controloc, Clopidogrel, Voltaren, NSAIDs), lab/imaging/procedure names (e.g., EGD, ERCP, Sonar, CBC, CRP, ECG), dosing units (mg, mL, PO, IV, OD, BID), and guidelines in ENGLISH. Preserve exact array lengths and keep empty strings "" empty.`
        : `Translate EVERY text value in this JSON into crisp, natural clinical ENGLISH. Preserve exact array lengths and keep empty strings "" empty.`;

    const { data: tr, modelUsed, usage } = await generateJsonWithFallback<TranslateResult>(
      LIVE_LISTENER_MODELS,
      {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `${instruction}\n\nJSON:\n${JSON.stringify(payloadToTranslate)}`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: translateSchema,
          temperature: 0.1,
          maxOutputTokens: 6144,
        },
      },
      22000
    );
    logAiUsage(doctor.id, "translate", modelUsed, usage);

    const updated: ClinicalAnalysis = {
      ...analysis,
      chiefComplaintEn:
        targetLang === "en" ? tr.chiefComplaint : analysis.chiefComplaintEn,
      chiefComplaintAr:
        targetLang === "ar" ? tr.chiefComplaint : analysis.chiefComplaintAr,
      conclusionEn:
        targetLang === "en" ? tr.conclusion : analysis.conclusionEn,
      conclusionAr:
        targetLang === "ar" ? tr.conclusion : analysis.conclusionAr,
      unclearReasonEn:
        targetLang === "en" ? tr.unclearReason : analysis.unclearReasonEn,
      unclearReasonAr:
        targetLang === "ar" ? tr.unclearReason : analysis.unclearReasonAr,
      alarmFlagsEn:
        targetLang === "en" ? tr.alarmFlags : analysis.alarmFlagsEn,
      alarmFlagsAr:
        targetLang === "ar" ? tr.alarmFlags : analysis.alarmFlagsAr,
      importantPatientInfo: (analysis.importantPatientInfo ?? []).map(
        (item, idx) => ({
          ...item,
          summaryEn:
            targetLang === "en"
              ? (tr.importantSummaries?.[idx] ?? item.summaryEn)
              : item.summaryEn,
          summaryAr:
            targetLang === "ar"
              ? (tr.importantSummaries?.[idx] ?? item.summaryAr)
              : item.summaryAr,
        })
      ),
      diseases: (analysis.diseases ?? []).map((d, idx) => {
        const td = tr.diseases?.[idx];
        return {
          ...d,
          reasoningEn:
            targetLang === "en" ? (td?.reasoning ?? d.reasoningEn) : d.reasoningEn,
          reasoningAr:
            targetLang === "ar" ? (td?.reasoning ?? d.reasoningAr) : d.reasoningAr,
          matchingSymptomsEn:
            targetLang === "en"
              ? (td?.matchingSymptoms ?? d.matchingSymptomsEn)
              : d.matchingSymptomsEn,
          matchingSymptomsAr:
            targetLang === "ar"
              ? (td?.matchingSymptoms ?? d.matchingSymptomsAr)
              : d.matchingSymptomsAr,
          painPatternEn:
            targetLang === "en"
              ? (td?.painPattern ?? d.painPatternEn)
              : d.painPatternEn,
          painPatternAr:
            targetLang === "ar"
              ? (td?.painPattern ?? d.painPatternAr)
              : d.painPatternAr,
          recommendedNextStepEn:
            targetLang === "en"
              ? (td?.recommendedNextStep ?? d.recommendedNextStepEn)
              : d.recommendedNextStepEn,
          recommendedNextStepAr:
            targetLang === "ar"
              ? (td?.recommendedNextStep ?? d.recommendedNextStepAr)
              : d.recommendedNextStepAr,
        };
      }),
      followUpQuestionsEn:
        targetLang === "en"
          ? tr.followUpQuestions
          : analysis.followUpQuestionsEn,
      followUpQuestionsAr:
        targetLang === "ar"
          ? tr.followUpQuestions
          : analysis.followUpQuestionsAr,
      managementPlan: mp
        ? {
            ...mp,
            patientSafetyAlertsEn:
              targetLang === "en"
                ? tr.patientSafetyAlerts
                : mp.patientSafetyAlertsEn,
            patientSafetyAlertsAr:
              targetLang === "ar"
                ? tr.patientSafetyAlerts
                : mp.patientSafetyAlertsAr,
            imagingAndProcedures: (mp.imagingAndProcedures ?? []).map(
              (x, idx) => ({
                ...x,
                purposeEn:
                  targetLang === "en"
                    ? (tr.imagingNotes?.[idx]?.purpose ?? x.purposeEn)
                    : x.purposeEn,
                purposeAr:
                  targetLang === "ar"
                    ? (tr.imagingNotes?.[idx]?.purpose ?? x.purposeAr)
                    : x.purposeAr,
                prepNoteEn:
                  targetLang === "en"
                    ? (tr.imagingNotes?.[idx]?.prepNote ?? x.prepNoteEn)
                    : x.prepNoteEn,
                prepNoteAr:
                  targetLang === "ar"
                    ? (tr.imagingNotes?.[idx]?.prepNote ?? x.prepNoteAr)
                    : x.prepNoteAr,
              })
            ),
            labTests: (mp.labTests ?? []).map((x, idx) => ({
              ...x,
              purposeEn:
                targetLang === "en"
                  ? (tr.labNotes?.[idx]?.purpose ?? x.purposeEn)
                  : x.purposeEn,
              purposeAr:
                targetLang === "ar"
                  ? (tr.labNotes?.[idx]?.purpose ?? x.purposeAr)
                  : x.purposeAr,
              prepNoteEn:
                targetLang === "en"
                  ? (tr.labNotes?.[idx]?.prepNote ?? x.prepNoteEn)
                  : x.prepNoteEn,
              prepNoteAr:
                targetLang === "ar"
                  ? (tr.labNotes?.[idx]?.prepNote ?? x.prepNoteAr)
                  : x.prepNoteAr,
            })),
            medications: (mp.medications ?? []).map((m, idx) => ({
              ...m,
              indicationEn:
                targetLang === "en"
                  ? (tr.medNotes?.[idx]?.indication ?? m.indicationEn)
                  : m.indicationEn,
              indicationAr:
                targetLang === "ar"
                  ? (tr.medNotes?.[idx]?.indication ?? m.indicationAr)
                  : m.indicationAr,
              safetyWarningEn:
                targetLang === "en"
                  ? (tr.medNotes?.[idx]?.safetyWarning ?? m.safetyWarningEn)
                  : m.safetyWarningEn,
              safetyWarningAr:
                targetLang === "ar"
                  ? (tr.medNotes?.[idx]?.safetyWarning ?? m.safetyWarningAr)
                  : m.safetyWarningAr,
            })),
            lifestyleAndPrecautionsEn:
              targetLang === "en"
                ? tr.lifestyleAndPrecautions
                : mp.lifestyleAndPrecautionsEn,
            lifestyleAndPrecautionsAr:
              targetLang === "ar"
                ? tr.lifestyleAndPrecautions
                : mp.lifestyleAndPrecautionsAr,
          }
        : undefined,
    };

    return NextResponse.json({ analysis: updated });
  } catch (error) {
    console.error("[/api/translate] Error:", error);
    return NextResponse.json(
      {
        error: formatFriendlyGeminiError(
          error,
          "Could not translate clinical analysis."
        ),
      },
      { status: getGeminiErrorHttpStatus(error) }
    );
  }
}
