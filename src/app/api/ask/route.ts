import { NextResponse } from "next/server";
import { Type, type Schema } from "@google/genai";
import { getAuthenticatedDoctor, logAiUsage } from "@/lib/auth";
import {
  DEEP_ANALYST_MODELS,
  formatFriendlyGeminiError,
  generateJsonWithFallback,
  getGeminiErrorHttpStatus,
} from "@/lib/gemini";
import { ASK_AI_FAST_PROMPT } from "@/lib/giPrompt";
import {
  containsWithdrawnDrug,
  extractDrugNames,
  fetchMultiSourceMedicalEvidence,
  fetchOpenFdaDrugLabel,
  fetchPubMedEvidence,
} from "@/lib/medicalSources";
import type {
  AssistantClinicalCard,
  ChatMessage,
  ClinicalAnalysis,
  LanguageMode,
  MedicalReference,
  TranscriptLine,
} from "@/types/clinical";

const askResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING },
    hasClinicalCard: { type: Type.BOOLEAN },
    clinicalCard: {
      type: Type.OBJECT,
      properties: {
        conditionTitle: { type: Type.STRING },
        guidelineBasis: { type: Type.STRING },
        imagingAndProcedures: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        labTests: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        medications: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        clinicalPearl: { type: Type.STRING },
      },
      required: [
        "conditionTitle",
        "guidelineBasis",
        "imagingAndProcedures",
        "labTests",
        "medications",
        "clinicalPearl",
      ],
    },
    suggestedFollowUps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["reply", "hasClinicalCard", "suggestedFollowUps"],
};

interface AskRequestBody {
  question: string;
  lang: LanguageMode;
  history?: ChatMessage[];
  analysis?: ClinicalAnalysis | null;
  transcript?: TranscriptLine[];
  patientHistoryContext?: string;
}

function stripMarkdownNoise(text: string): string {
  return text
    .replace(/^#{1,4}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .trim();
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
    let body: AskRequestBody;
    try {
      body = (await request.json()) as AskRequestBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }
    const question = body?.question?.trim();

    if (!question) {
      return NextResponse.json(
        { error: "Question is required." },
        { status: 400 }
      );
    }

    const lang: LanguageMode = body.lang === "ar" ? "ar" : "en";

    const hasUnderstoodConsultation =
      Boolean(body.analysis) &&
      body.analysis?.understoodClinicalConversation !== false &&
      Array.isArray(body.analysis?.diseases) &&
      body.analysis.diseases.length > 0;

    // 1. Launch 5-source verified medical evidence (PubMed + Europe PMC + StatPearls + FDA + MedlinePlus)
    // IN PARALLEL with Gemini: give warm in-memory 6h cache 60ms to inject into prompt, otherwise start
    // Gemini immediately at t=60ms and collect the completed references right after Gemini finishes (0ms extra wait!).
    const preEvidencePromise = fetchMultiSourceMedicalEvidence(
      question,
      hasUnderstoodConsultation
        ? body.analysis?.diseases?.[0]?.condition
        : undefined
    ).catch(() => null);
    const fastCacheHit = await Promise.race([
      preEvidencePromise,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 60)),
    ]);
    const evidenceContextBlock = fastCacheHit?.evidenceContextBlock ?? "";
    const docNameEn = doctor.full_name_en?.trim() || "Attending Physician";
    const docNameAr = doctor.full_name_ar?.trim() || "يا دكتور";

    const contextBlock =
      hasUnderstoodConsultation && body.analysis
        ? JSON.stringify({
            interfaceLanguage: lang,
            chiefComplaint: body.analysis.chiefComplaintEn,
            conclusion: body.analysis.conclusionEn,
            alarmFlags: body.analysis.alarmFlagsEn,
            importantPatientInfo: (body.analysis.importantPatientInfo ?? []).map(
              (i) => ({
                category: i.category,
                summary: i.summaryEn,
                quoteAr: i.quoteAr,
              })
            ),
            diseases: (body.analysis.diseases ?? []).map((d) => ({
              condition: d.condition,
              confidenceRate: d.confidenceRate,
              likelihood: d.likelihood,
              guidelineSource: d.guidelineSource,
              reasoning: d.reasoningEn,
            })),
            managementPlan: body.analysis.managementPlan
              ? {
                  patientSafetyAlerts:
                    body.analysis.managementPlan.patientSafetyAlertsEn ?? [],
                  imaging: (
                    body.analysis.managementPlan.imagingAndProcedures ?? []
                  ).map((x) => `${x.name} (${x.urgency})`),
                  labs: (body.analysis.managementPlan.labTests ?? []).map(
                    (x) => x.name
                  ),
                  medications: (
                    body.analysis.managementPlan.medications ?? []
                  ).map((m) => `${m.genericName}: ${m.typicalRegimenEn}`),
                }
              : undefined,
            transcript: (body.transcript ?? []).map(
              (t) =>
                `${t.speaker === "doctor" ? docNameEn : "Patient"} (${t.timestamp}): ${t.textAr}`
            ),
          })
        : `Interface Language: ${lang}. No consultation has been recorded yet; act as ${docNameEn}'s Senior Assistant Doctor for any medical, GI, hepatology, internal medicine, psychiatric/psychosomatic, or pharmacology case discussed with you.`;

    // Guarantee strict user <-> model turn alternation so Gemini never throws 400 on odd/errored history
    const rawHistory = (body.history ?? [])
      .filter(
        (m) =>
          m &&
          m.id !== "welcome" &&
          !String(m.id ?? "").startsWith("ai-err-") &&
          Boolean(m.content?.trim())
      )
      .slice(-10);

    const recentHistory: Array<{
      role: "user" | "model";
      parts: Array<{ text: string }>;
    }> = [];

    for (const m of rawHistory) {
      const role: "user" | "model" = m.role === "doctor" ? "user" : "model";
      const text = m.clinicalCard
        ? `${m.content}\n[Clinical Card — ${m.clinicalCard.conditionTitle}: Imaging=${m.clinicalCard.imagingAndProcedures.join("; ")} | Labs=${m.clinicalCard.labTests.join("; ")} | Meds=${m.clinicalCard.medications.join("; ")}]`
        : m.content;

      if (recentHistory.length === 0 && role === "model") {
        // Must start with "user" because the preceding context handshake ends with "model"
        continue;
      }
      const prev = recentHistory[recentHistory.length - 1];
      if (prev && prev.role === role) {
        prev.parts[0].text += `\n${text}`;
      } else {
        recentHistory.push({ role, parts: [{ text }] });
      }
    }
    // Must end with "model" because the next message appended below is the current "user" question
    if (
      recentHistory.length > 0 &&
      recentHistory[recentHistory.length - 1]?.role === "user"
    ) {
      recentHistory.pop();
    }

    const patientHistoryBlock =
      typeof body.patientHistoryContext === "string" &&
      body.patientHistoryContext.trim().length > 0
        ? `\n\n${body.patientHistoryContext.trim()}`
        : "";

    const { data: parsed, modelUsed, usage } = await generateJsonWithFallback<{
      reply?: string;
      hasClinicalCard?: boolean;
      clinicalCard?: AssistantClinicalCard;
      suggestedFollowUps?: string[];
    }>(
      DEEP_ANALYST_MODELS,
      {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Current Consultation Clinical Context:\n${contextBlock}${patientHistoryBlock}${evidenceContextBlock}`,
              },
            ],
          },
          {
            role: "model",
            parts: [
              {
                text: "Understood. I am ready as your Senior Assistant Doctor.",
              },
            ],
          },
          ...recentHistory,
          {
            role: "user",
            parts: [
              {
                text: `[Preferred response language: ${
                  lang === "ar"
                    ? "Arabic (warm colleague tone, keeping ALL disease names, drug names, imaging/Sonar/X-Ray names, lab tests, dosing units & guidelines in English)"
                    : "English (warm colleague tone)"
                }]\n\n${question}`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: ASK_AI_FAST_PROMPT,
          responseMimeType: "application/json",
          responseSchema: askResponseSchema,
          temperature: 0.15,
          maxOutputTokens: 4096,
        },
      },
      25000
    );
    logAiUsage(doctor.id, "ask", modelUsed, usage);

    let reply = "";
    let clinicalCard: AssistantClinicalCard | null = null;
    let suggestedFollowUps: string[] = [];

    if (parsed.reply) {
      reply = stripMarkdownNoise(parsed.reply);
    }
    if (!reply) {
      reply =
        lang === "ar"
          ? `${docNameAr}، برجاء توضيح تفاصيل الحالة الطبية أو السؤال الإكلينيكي المطلوب لمساعدتك بدقة.`
          : `Doctor, could you share a bit more clinical detail so I can give you an exact recommendation?`;
    }
    if (parsed.hasClinicalCard && parsed.clinicalCard?.conditionTitle) {
      clinicalCard = {
        conditionTitle: parsed.clinicalCard.conditionTitle.trim(),
        guidelineBasis:
          parsed.clinicalCard.guidelineBasis?.trim() ||
          "ACG / Clinical Guidelines",
        imagingAndProcedures: (parsed.clinicalCard.imagingAndProcedures ?? [])
          .map((s) => stripMarkdownNoise(String(s)))
          .filter(Boolean),
        labTests: (parsed.clinicalCard.labTests ?? [])
          .map((s) => stripMarkdownNoise(String(s)))
          .filter(Boolean),
        medications: (parsed.clinicalCard.medications ?? [])
          .map((s) => stripMarkdownNoise(String(s)))
          .filter((s) => Boolean(s) && !containsWithdrawnDrug(s)),
        clinicalPearl: stripMarkdownNoise(
          parsed.clinicalCard.clinicalPearl ?? ""
        ),
      };
    }
    if (Array.isArray(parsed.suggestedFollowUps)) {
      suggestedFollowUps = parsed.suggestedFollowUps
        .map((s) => stripMarkdownNoise(String(s)))
        .filter(Boolean)
        .slice(0, 3);
    }

    const isOffTopicRefusal =
      reply.includes("dedicated strictly to medical") ||
      reply.includes("مخصص حصرياً للمناقشات والأسئلة الطبية") ||
      reply.includes("مخصص حصرياً للإجابة على الأسئلة الطبية");

    // Collect parallel 5-source evidence that ran simultaneously alongside Gemini (max 150ms grace)
    const parallelEvidence =
      fastCacheHit ??
      (await Promise.race([
        preEvidencePromise,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 150)),
      ]));
    const liveMedicalRefs = parallelEvidence?.references ?? [];

    // 2. Post-enrichment: if the Assistant Doctor recommended a disease or drug in clinicalCard
    // that wasn't in the doctor's initial question, auto-verify it against U.S. FDA & NIH PubMed!
    const finalRefs: MedicalReference[] = [...liveMedicalRefs];
    if (!isOffTopicRefusal && clinicalCard) {
      const hasFdaAlready = finalRefs.some((r) => r.source === "FDA");
      const hasPubmedAlready = finalRefs.some((r) => r.source === "PubMed");

      const medText = clinicalCard.medications.join(" ");
      const cardDrug =
        extractDrugNames(medText)[0] ??
        medText
          .replace(/\([^)]*\)/g, "")
          .split(/[\s+/,-]+/)[0]
          ?.trim()
          .toLowerCase();

      const postEnrichPromise = Promise.all([
        !hasFdaAlready && cardDrug && cardDrug.length >= 4
          ? fetchOpenFdaDrugLabel(cardDrug, 2200)
          : Promise.resolve(null),
        !hasPubmedAlready && clinicalCard.conditionTitle
          ? fetchPubMedEvidence(clinicalCard.conditionTitle, {
              maxResults: 2,
              includeAbstracts: false,
              timeoutMs: 2200,
            })
          : Promise.resolve([]),
      ]);
      const timedPostEnrich = await Promise.race([
        postEnrichPromise,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 350)),
      ]);

      if (timedPostEnrich) {
        const [extraFda, extraPubmed] = timedPostEnrich;
        if (extraFda) {
          finalRefs.unshift(extraFda);
        }
        for (const pr of extraPubmed) {
          if (!finalRefs.some((existing) => existing.pmid === pr.pmid)) {
            finalRefs.push(pr);
          }
        }
      } else {
        void postEnrichPromise.catch(() => {});
      }
    }

    return NextResponse.json({
      reply,
      clinicalCard: isOffTopicRefusal ? null : clinicalCard,
      suggestedFollowUps: isOffTopicRefusal ? [] : suggestedFollowUps,
      references: isOffTopicRefusal
        ? []
        : finalRefs
            .slice(0, 4)
            .map(({ pmid, title, journal, year, url, source }) => ({
              pmid,
              title,
              journal,
              year,
              url,
              source,
            })),
    });
  } catch (error) {
    console.error("[/api/ask] Error:", error);
    return NextResponse.json(
      {
        error: formatFriendlyGeminiError(
          error,
          "Could not reach Roomside Assistant Doctor."
        ),
      },
      { status: getGeminiErrorHttpStatus(error) }
    );
  }
}
