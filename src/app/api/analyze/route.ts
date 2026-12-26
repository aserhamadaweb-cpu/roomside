import { NextResponse } from "next/server";
import { Type, type Schema } from "@google/genai";
import { getAuthenticatedDoctor, logAiUsage } from "@/lib/auth";
import {
  DEEP_ANALYST_MODELS,
  formatFriendlyGeminiError,
  generateJsonWithFallback,
  getGeminiErrorHttpStatus,
  LIVE_LISTENER_MODELS,
} from "@/lib/gemini";
import {
  AUDIO_DECODER_ADDENDUM,
  DEEP_ANALYST_FAST_PROMPT,
} from "@/lib/giPrompt";
import {
  containsWithdrawnDrug,
  extractDrugNames,
  fetchEuropePmcEvidence,
  fetchMultiSourceMedicalEvidence,
  fetchOpenFdaDrugLabel,
  fetchPubMedEvidence,
} from "@/lib/medicalSources";

/**
 * Short-clip (<6s) Zero-Bias Forensic Audio Verifier.
 * Contains ZERO disease or drug examples so 2-6 second silent, noisy, or greetings-only
 * microphone clips return 0 transcript and 0 diseases in ~2 seconds.
 */
const FORENSIC_EAR_SYSTEM_PROMPT = `
You are a strict forensic clinical audio verifier and multi-speaker transcriber.
Determine ONLY what is literally audible in the attached audio file — ZERO guessing and ZERO fabrication.

RULES:
1. Listen strictly to the physical audio waveform. NEVER invent, imagine, or extrapolate dialogue.
2. If the audio contains ONLY silence, room tone, fan hum, static, mouse clicks, breathing, or unintelligible non-speech noise:
   - Set "audioContainsClearWords": false, "turns": [], "containsExplicitMedicalComplaint": false, "heardSymptomPhrase": "".
3. If real human speech IS audible (even quiet, distant, or heavily accented urban/Fallahi/Sa'idi Egyptian Arabic):
   - Transcribe ONLY the literal words spoken into "turns", separating strictly "doctor" (Attending Doctor) and "patient".
   - Set "containsExplicitMedicalComplaint": true ONLY if at least one turn mentions a real bodily/psychological symptom, pain, lab/Sonar finding, medication, or health complaint (NOT greetings like "hello / سلام عليكم" or mic tests).
`;

const forensicEarSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    audioContainsClearWords: { type: Type.BOOLEAN },
    turns: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          speaker: {
            type: Type.STRING,
            enum: ["doctor", "patient"],
          },
          speakerLabelAr: { type: Type.STRING },
          speakerLabelEn: { type: Type.STRING },
          timestamp: { type: Type.STRING },
          text: { type: Type.STRING },
          isOverlap: { type: Type.BOOLEAN },
        },
        required: ["speaker", "timestamp", "text"],
      },
    },
    containsExplicitMedicalComplaint: { type: Type.BOOLEAN },
    heardSymptomPhrase: { type: Type.STRING },
    unclearReasonEn: { type: Type.STRING },
    unclearReasonAr: { type: Type.STRING },
  },
  required: [
    "audioContainsClearWords",
    "turns",
    "containsExplicitMedicalComplaint",
    "heardSymptomPhrase",
    "unclearReasonEn",
    "unclearReasonAr",
  ],
};

/**
 * High-Speed Active-Language Clinical Analysis Schema (~50% fewer output tokens!).
 * Generates prose ONCE in Dr. Mohamed's active UI language (en or ar) while keeping
 * all disease names, drug names, labs, imaging & guidelines strictly in English.
 */
const fastAnalyzeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    understoodClinicalConversation: {
      type: Type.BOOLEAN,
      description:
        "FIRST DECISION: True ONLY if real human speech mentioning at least one actual medical/psychological symptom, lab/Sonar value, medication, or clinical complaint was heard. False if silent, noise, or greetings-only.",
    },
    unclearReason: { type: Type.STRING },
    transcript: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          speaker: {
            type: Type.STRING,
            enum: ["doctor", "patient"],
          },
          speakerLabel: { type: Type.STRING },
          timestamp: { type: Type.STRING },
          textAr: { type: Type.STRING },
          hasImportantInfo: { type: Type.BOOLEAN },
          isOverlap: { type: Type.BOOLEAN },
        },
        required: [
          "speaker",
          "speakerLabel",
          "timestamp",
          "textAr",
          "hasImportantInfo",
          "isOverlap",
        ],
      },
    },
    analysis: {
      type: Type.OBJECT,
      properties: {
        chiefComplaint: { type: Type.STRING },
        conclusion: { type: Type.STRING },
        importantPatientInfo: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              quoteAr: { type: Type.STRING },
              category: {
                type: Type.STRING,
                enum: ["alarm", "symptom", "trigger", "relief"],
              },
              timestamp: { type: Type.STRING },
            },
            required: [
              "summary",
              "quoteAr",
              "category",
              "timestamp",
            ],
          },
        },
        alarmFlags: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        diseases: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              condition: { type: Type.STRING },
              confidenceRate: { type: Type.INTEGER },
              guidelineSource: { type: Type.STRING },
              reasoning: { type: Type.STRING },
              matchingSymptoms: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              painPattern: { type: Type.STRING },
              recommendedNextStep: { type: Type.STRING },
            },
            required: [
              "condition",
              "confidenceRate",
              "guidelineSource",
              "reasoning",
              "matchingSymptoms",
            ],
          },
        },
        followUpQuestions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        managementPlan: {
          type: Type.OBJECT,
          properties: {
            patientSafetyAlerts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            imagingAndProcedures: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  urgency: { type: Type.STRING, enum: ["Urgent", "Routine"] },
                  purpose: { type: Type.STRING },
                  prepNote: { type: Type.STRING },
                  guidelineBasis: { type: Type.STRING },
                },
                required: [
                  "name",
                  "urgency",
                  "purpose",
                  "prepNote",
                  "guidelineBasis",
                ],
              },
            },
            labTests: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  urgency: { type: Type.STRING, enum: ["Urgent", "Routine"] },
                  purpose: { type: Type.STRING },
                  prepNote: { type: Type.STRING },
                  guidelineBasis: { type: Type.STRING },
                },
                required: [
                  "name",
                  "urgency",
                  "purpose",
                  "prepNote",
                  "guidelineBasis",
                ],
              },
            },
            medications: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  genericName: {
                    type: Type.STRING,
                    description:
                      "English generic name ALWAYS paired with 1-2 Egyptian pharmacy trade names in parentheses, e.g., 'Pantoprazole (Controloc / Zurcal)' or 'Alginate (Gaviscon Advance)'.",
                  },
                  drugClass: { type: Type.STRING },
                  typicalRegimen: { type: Type.STRING },
                  indication: { type: Type.STRING },
                  safetyWarning: { type: Type.STRING },
                  guidelineBasis: { type: Type.STRING },
                },
                required: [
                  "genericName",
                  "drugClass",
                  "typicalRegimen",
                  "indication",
                  "safetyWarning",
                  "guidelineBasis",
                ],
              },
            },
            lifestyleAndPrecautions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            "patientSafetyAlerts",
            "imagingAndProcedures",
            "labTests",
            "medications",
            "lifestyleAndPrecautions",
          ],
        },
      },
      required: [
        "chiefComplaint",
        "conclusion",
        "importantPatientInfo",
        "alarmFlags",
        "diseases",
        "followUpQuestions",
        "managementPlan",
      ],
    },
  },
  required: [
    "understoodClinicalConversation",
    "unclearReason",
    "transcript",
    "analysis",
  ],
};

// When all audio was already transcribed by the Live Listener (no tail audio left),
// omit "transcript" from the schema so the model outputs ZERO duplicate transcript tokens!
const { transcript: _omittedTranscript, ...noTranscriptProps } =
  fastAnalyzeSchema.properties!;
void _omittedTranscript;
const fastAnalyzeNoTranscriptSchema: Schema = {
  type: Type.OBJECT,
  properties: noTranscriptProps,
  required: ["understoodClinicalConversation", "unclearReason", "analysis"],
};

// When BOTH transcript AND importantPatientInfo were already verified live (no tail audio left),
// omit both from the schema — saves ~200 output tokens (~1.1s) with ZERO clinical accuracy loss!
const {
  importantPatientInfo: _omittedInfo,
  ...analysisWithoutInfoProps
} = fastAnalyzeSchema.properties!.analysis.properties!;
void _omittedInfo;
const fastAnalyzeUltraFastSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    ...noTranscriptProps,
    analysis: {
      type: Type.OBJECT,
      properties: analysisWithoutInfoProps,
      required: [
        "chiefComplaint",
        "conclusion",
        "alarmFlags",
        "diseases",
        "followUpQuestions",
        "managementPlan",
      ],
    },
  },
  required: ["understoodClinicalConversation", "unclearReason", "analysis"],
};

function detectWavDurationSeconds(buf: Buffer): number {
  if (
    buf.length >= 44 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WAVE"
  ) {
    const byteRate = buf.readUInt32LE(28);
    if (byteRate > 0) {
      return Number(((buf.length - 44) / byteRate).toFixed(2));
    }
  }
  return 0;
}

function defaultSpeakerLabel(
  speaker: string,
  lang: "ar" | "en"
): string {
  if (lang === "ar") {
    return speaker === "doctor" ? "د. محمد صلاح حمادة" : "المريض";
  }
  return speaker === "doctor" ? "Dr. Mohamed Salah Hamada" : "Patient";
}

function buildUnclearSafetyPayload(
  transcript: Array<{
    id: string;
    speaker: "doctor" | "patient";
    speakerLabelAr: string;
    speakerLabelEn: string;
    timestamp: string;
    textAr: string;
    hasImportantInfo: boolean;
    isOverlap?: boolean;
  }>,
  reasonEn: string,
  reasonAr: string
) {
  return {
    transcript,
    analysis: {
      understoodClinicalConversation: false,
      unclearReasonEn: reasonEn,
      unclearReasonAr: reasonAr,
      chiefComplaintEn: "",
      chiefComplaintAr: "",
      conclusionEn: "",
      conclusionAr: "",
      importantPatientInfo: [],
      alarmFlagsEn: [],
      alarmFlagsAr: [],
      diseases: [],
      followUpQuestionsEn: [],
      followUpQuestionsAr: [],
      managementPlan: {
        patientSafetyAlertsEn: [],
        patientSafetyAlertsAr: [],
        imagingAndProcedures: [],
        labTests: [],
        medications: [],
        lifestyleAndPrecautionsEn: [],
        lifestyleAndPrecautionsAr: [],
      },
    },
  };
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
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart form-data payload." },
        { status: 400 }
      );
    }
    const audioFile = formData.get("audio");
    const clientDuration = Number(formData.get("durationSeconds") ?? 0);
    const activeLang: "en" | "ar" =
      String(formData.get("lang") ?? "en").trim().toLowerCase() === "ar"
        ? "ar"
        : "en";
    const isTailOnlyAudio =
      String(formData.get("isTailOnlyAudio") ?? "") === "true";
    const tailStartRaw = Number(formData.get("tailStartSeconds") ?? 0);
    const tailStartSeconds =
      Number.isFinite(tailStartRaw) && tailStartRaw >= 0
        ? Math.floor(tailStartRaw)
        : 0;
    const formatMmSs = (sec: number) =>
      `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
    const liveVoiceHintRaw = formData.get("liveVoiceHint");
    const liveVerifiedBaselineRaw = formData.get("liveVerifiedBaseline");

    const hasAudioBlob = audioFile instanceof Blob && audioFile.size > 0;
    if (!hasAudioBlob && !isTailOnlyAudio) {
      return NextResponse.json(
        { error: "No consultation audio received." },
        { status: 400 }
      );
    }

    // Privacy by design: keep audio strictly in temporary memory; strip ";codecs=..." for Gemini MIME compatibility
    const audioBuffer = hasAudioBlob
      ? Buffer.from(await audioFile.arrayBuffer())
      : Buffer.alloc(0);
    const wavDuration = detectWavDurationSeconds(audioBuffer);
    const durationSeconds =
      Number.isFinite(clientDuration) && clientDuration > 0
        ? clientDuration
        : wavDuration;

    // Instant physical minimum guard: under 2.0 seconds cannot hold a real clinical consultation
    if (durationSeconds > 0 && durationSeconds < 2.0) {
      return NextResponse.json(
        buildUnclearSafetyPayload(
          [],
          `The recording was too brief (${durationSeconds.toFixed(1)}s) to capture a medical complaint. For patient safety, Roomside did not guess or suggest any diseases or medications.`,
          `مدة التسجيل كانت قصيرة جداً (${durationSeconds.toFixed(1)} ثانية) ولم تلتقط أي شكوى طبية واضحة. حفاظاً على سلامة المريض، لم يقم Roomside بتخمين أو اقتراح أي أمراض أو أدوية.`
        )
      );
    }

    const hasUsableTailAudio = audioBuffer.length >= 1500;
    const base64Audio = hasUsableTailAudio
      ? audioBuffer.toString("base64")
      : "";
    const mimeType = hasAudioBlob
      ? (audioFile.type || "audio/webm").split(";")[0]?.trim() || "audio/webm"
      : "audio/webm";
    const durationNote =
      durationSeconds > 0
        ? ` Exact total consultation length: ${durationSeconds.toFixed(1)} seconds.`
        : "";
    const patientHistoryRaw = formData.get("patientHistoryContext");
    const patientHistoryContext =
      typeof patientHistoryRaw === "string" ? patientHistoryRaw.trim() : "";

    let preVerifiedByLiveListener = false;
    let detectedVoices: Array<{
      voiceId: string;
      acousticSignature?: string;
      role: "doctor" | "patient";
      speakerLabelAr: string;
      speakerLabelEn: string;
    }> = [];
    let preVerifiedImportantInfo: Array<{
      id: string;
      summaryEn: string;
      summaryAr: string;
      quoteAr: string;
      category: "alarm" | "symptom" | "trigger" | "relief";
      timestamp: string;
      appearsAtLine: number;
    }> = [];
    let rawTurns: Array<{
      voiceId?: string;
      speaker: "doctor" | "patient";
      speakerLabelAr?: string;
      speakerLabelEn?: string;
      timestamp: string;
      text: string;
      isOverlap?: boolean;
    }> = [];

    if (
      durationSeconds >= 8 &&
      typeof liveVerifiedBaselineRaw === "string" &&
      liveVerifiedBaselineRaw.trim().length > 0
    ) {
      try {
        const parsedLive = JSON.parse(liveVerifiedBaselineRaw);
        if (
          Array.isArray(parsedLive?.transcript) &&
          parsedLive.transcript.length > 0 &&
          Number(parsedLive?.importantCuesCount) >= 1
        ) {
          preVerifiedByLiveListener = true;
          if (Array.isArray(parsedLive.detectedVoices)) {
            detectedVoices = parsedLive.detectedVoices;
          }
          if (
            Array.isArray(parsedLive.importantPatientInfo) &&
            parsedLive.importantPatientInfo.length > 0
          ) {
            preVerifiedImportantInfo = parsedLive.importantPatientInfo.map(
              (
                item: {
                  id?: string;
                  summaryEn?: string;
                  summaryAr?: string;
                  quoteAr?: string;
                  category?: string;
                  timestamp?: string;
                  appearsAtLine?: number;
                },
                idx: number
              ) => ({
                id: item.id || `live-info-${idx + 1}`,
                summaryEn: String(item.summaryEn ?? item.summaryAr ?? ""),
                summaryAr: String(item.summaryAr ?? item.summaryEn ?? ""),
                quoteAr: String(item.quoteAr ?? ""),
                category: (["alarm", "symptom", "trigger", "relief"].includes(
                  String(item.category)
                )
                  ? item.category
                  : "symptom") as "alarm" | "symptom" | "trigger" | "relief",
                timestamp: item.timestamp || "00:01",
                appearsAtLine: Number(item.appearsAtLine) || idx + 1,
              })
            );
          }
          rawTurns = parsedLive.transcript.map(
            (t: {
              voiceId?: string;
              speaker: string;
              speakerLabelAr?: string;
              speakerLabelEn?: string;
              timestamp?: string;
              textAr?: string;
              isOverlap?: boolean;
            }) => {
              const role: "doctor" | "patient" =
                t.speaker === "doctor" ? "doctor" : "patient";
              return {
                voiceId: t.voiceId,
                speaker: role,
                speakerLabelAr: defaultSpeakerLabel(role, "ar"),
                speakerLabelEn: defaultSpeakerLabel(role, "en"),
                timestamp: t.timestamp || "00:01",
                text: t.textAr || "",
                isOverlap: Boolean(t.isOverlap),
              };
            }
          );
        }
      } catch {
        preVerifiedByLiveListener = false;
      }
    }

    // =========================================================================
    // SHORT-CLIP ZERO-BIAS FORENSIC EAR GATE (runs ONLY on short <= 6.5s clips
    // without live verification — blocks 3s silent/noisy/greetings clips in ~2s
    // without adding any delay to real >6.5s consultations!).
    // =========================================================================
    if (!preVerifiedByLiveListener && durationSeconds > 0 && durationSeconds <= 6.5) {
      const { data: ear } = await generateJsonWithFallback<{
        audioContainsClearWords?: boolean;
        turns?: Array<{
          speaker: "doctor" | "patient";
          speakerLabelAr?: string;
          speakerLabelEn?: string;
          timestamp: string;
          text: string;
          isOverlap?: boolean;
        }>;
        containsExplicitMedicalComplaint?: boolean;
        heardSymptomPhrase?: string;
        unclearReasonEn?: string;
        unclearReasonAr?: string;
      }>(
        LIVE_LISTENER_MODELS,
        {
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: base64Audio,
                  },
                },
                {
                  text: `Verify strictly what is literally audible in this short ${durationSeconds.toFixed(1)}s clip. Do NOT invent or guess dialogue. If silent, noise, clicks, or unintelligible, set audioContainsClearWords=false and turns=[]. If real speech is audible, transcribe verbatim and check if an explicit medical/psychological symptom, lab/Sonar value, or medication was stated.`,
                },
              ],
            },
          ],
          config: {
            systemInstruction: FORENSIC_EAR_SYSTEM_PROMPT,
            responseMimeType: "application/json",
            responseSchema: forensicEarSchema,
            temperature: 0.1,
            maxOutputTokens: 2048,
          },
        },
        18000
      );

      const earTurns = Array.isArray(ear?.turns) ? ear.turns : [];
      const totalWords = earTurns.reduce(
        (sum, t) =>
          sum +
          (t?.text ?? "")
            .trim()
            .split(/\s+/)
            .filter(Boolean).length,
        0
      );
      const exceedsSpeechRate =
        totalWords > Math.ceil(durationSeconds * 6.0) + 5;

      if (
        !ear?.audioContainsClearWords ||
        earTurns.length === 0 ||
        totalWords < 2 ||
        exceedsSpeechRate
      ) {
        return NextResponse.json(
          buildUnclearSafetyPayload(
            [],
            ear?.unclearReasonEn?.trim() ||
              "No clear spoken conversation was detected in this recording (audio was silent, brief, or background noise only). For patient safety, no diseases or medications were suggested.",
            ear?.unclearReasonAr?.trim() ||
              "لم يتم التقاط حوار مسموع واضح في هذا التسجيل (الصوت كان صامتاً أو قصيراً جداً أو ضوضاء خلفية فقط). حفاظاً على سلامة المريض، لم يتم اقتراح أي أمراض أو أدوية."
          )
        );
      }

      if (
        !ear?.containsExplicitMedicalComplaint ||
        !ear?.heardSymptomPhrase?.trim()
      ) {
        const greetingTranscript = earTurns.map((t, idx) => ({
          id: `t-${idx + 1}`,
          speaker: t.speaker,
          speakerLabelAr:
            t.speakerLabelAr || defaultSpeakerLabel(t.speaker, "ar"),
          speakerLabelEn:
            t.speakerLabelEn || defaultSpeakerLabel(t.speaker, "en"),
          timestamp: t.timestamp || "00:01",
          textAr: t.text,
          hasImportantInfo: false,
          isOverlap: Boolean(t.isOverlap),
        }));
        return NextResponse.json(
          buildUnclearSafetyPayload(
            greetingTranscript,
            ear?.unclearReasonEn?.trim() ||
              "Only greetings or non-medical remarks were heard, with no medical symptoms or complaints mentioned. For patient safety, Roomside did not guess any diseases or medications.",
            ear?.unclearReasonAr?.trim() ||
              "تم سماع تحية أو عبارات غير طبية فقط دون ذكر أي شكوى طبية أو أعراض مرضية. حفاظاً على سلامة المريض، لم يقم Roomside بتخمين أي أمراض أو أدوية."
          )
        );
      }

      rawTurns = earTurns;
    }

    // =========================================================================
    // SINGLE-PASS HIGH-SPEED CLINICAL ANALYST (~5-9s target!)
    // Pre-warm OpenFDA / PubMed cache in background while Gemini generates!
    // =========================================================================
    const fullSpokenText = rawTurns.map((t) => t.text).join(" ");
    if (fullSpokenText.length >= 10) {
      const preDetectedDrugs = extractDrugNames(fullSpokenText);
      void Promise.all([
        fetchPubMedEvidence(fullSpokenText.slice(0, 140), {
          maxResults: 2,
          includeAbstracts: false,
          timeoutMs: 2200,
        }),
        ...preDetectedDrugs.map((d) => fetchOpenFdaDrugLabel(d, 2200)),
      ]).catch(() => {});
    }

    const useFastTailHandoff = preVerifiedByLiveListener && isTailOnlyAudio;
    const languageInstruction =
      activeLang === "ar"
        ? `OUTPUT LANGUAGE (STRICT ARABIC MODE): Write ALL prose fields — INCLUDING alarmFlags, patientSafetyAlerts, chiefComplaint, conclusion, summary, reasoning, matchingSymptoms, painPattern, recommendedNextStep, followUpQuestions, purpose, prepNote, indication, safetyWarning, lifestyleAndPrecautions, and unclearReason — in crisp clinical ARABIC (never leave alarmFlags or patientSafetyAlerts in English!), while STRICTLY keeping disease "condition" names, "guidelineSource", "guidelineBasis", imaging/Sonar/lab "name", drug "genericName" (with Egyptian trade names), "drugClass", and dosing units (mg, mL, PO, IV, OD, BID, TID) in ENGLISH! If there are NO real red-flag alarms, return "alarmFlags": [] (NEVER write "None" inside alarmFlags!).`
        : `OUTPUT LANGUAGE: Write ALL prose fields in crisp clinical ENGLISH (while keeping "transcript[].textAr" and "quoteAr" in Egyptian Arabic). If there are NO real red-flag alarms, return "alarmFlags": [] (NEVER write "None" inside alarmFlags!).`;

    const voiceContextText =
      detectedVoices.length > 0
        ? `\nVerified Voices in Room:\n${detectedVoices
            .map(
              (v) =>
                `- ${v.role} (${v.speakerLabelEn} / ${v.speakerLabelAr})`
            )
            .join("\n")}`
        : typeof liveVoiceHintRaw === "string" && liveVoiceHintRaw.trim()
          ? `\nLive Voice Hints: ${liveVoiceHintRaw}`
          : "";

    const verifiedTranscriptText =
      rawTurns.length > 0
        ? rawTurns
            .map(
              (t) =>
                `[${t.timestamp}]${t.isOverlap ? " [OVERLAP]" : ""} (${t.speaker} | ${t.speakerLabelAr ?? t.speaker}): ${t.text}`
            )
            .join("\n")
        : "";

    const conciseSpeedRules = `3-SECOND GLANCE CONCISENESS (MANDATORY FOR <10s CLINIC SPEED):
- conclusion: max 2 crisp sentences (~30 words).
- importantPatientInfo: top 3-5 highest-yield cues only (short <=10-word summaries).
- diseases (exactly 5): Disease #1 gets 2 crisp sentences in reasoning + 1 short line in painPattern & recommendedNextStep; Diseases #2-#5 get 1 sharp <=15-word sentence in reasoning, 2 short matchingSymptoms, and EMPTY "" for painPattern & recommendedNextStep!
- managementPlan: 1-2 imaging, 1-3 labs, 1-2 Egyptian-pharmacy medications (each purpose, prepNote, indication & safetyWarning <=12 words; leave prepNote "" if no special fasting/washout prep is needed!), 2 short lifestyle bullets.
- Untangle heavy accents, rambling stories & contradictions; apply comorbidity/pregnancy/renal/hepatic/Plavix safety guards; evaluate ALL medical & psychological specialties (never force GI!).`;

    const patientHistoryBlock = patientHistoryContext
      ? `\n\n${patientHistoryContext}\n(CRITICAL: Factor this verified prior chart history — chronic conditions, allergies, current medications, and past visits — into your differential ranking, safety alerts, and medication selection!)`
      : "";

    const basePrompt = useFastTailHandoff
      ? `FAST POST-STOP CLINICAL ANALYSIS.${durationNote}${voiceContextText}${patientHistoryBlock}\n\nVerified Consultation Transcript Already Captured (00:00 to ${formatMmSs(tailStartSeconds)}):\n${verifiedTranscriptText}\n\n${hasUsableTailAudio ? `Attached audio is ONLY the short final tail starting at ${formatMmSs(tailStartSeconds)}. In "transcript", output ONLY NEW turns from this final tail (or [] if nothing new was spoken) — DO NOT re-type earlier turns!` : `No additional audio after ${formatMmSs(tailStartSeconds)} — return "transcript": [].`}\n\n${languageInstruction}\n${conciseSpeedRules}`
      : `FAST SINGLE-PASS CLINICAL CONSULTATION ANALYSIS.${durationNote}${voiceContextText}${patientHistoryBlock}${verifiedTranscriptText ? `\n\nBaseline Verified Speech:\n${verifiedTranscriptText}` : ""}\n\nFIRST: Honestly check whether intelligible human speech mentioning at least one real medical or psychological symptom/complaint exists in the audio. If the recording is silent, noise, or greetings-only with ZERO symptoms, set understoodClinicalConversation=false, explain honestly in unclearReason, and return EMPTY arrays [] for diseases, alarmFlags, and managementPlan! Otherwise set understoodClinicalConversation=true.\n${languageInstruction}\nMerge consecutive sentences by the same speaker into clean turns (max 12 turns).\n${conciseSpeedRules}`;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const runFastAnalyze = async (compactRetry: boolean): Promise<any> => {
      const parts: Array<
        | { inlineData: { mimeType: string; data: string } }
        | { text: string }
      > = [];
      if (hasUsableTailAudio && base64Audio) {
        parts.push({
          inlineData: { mimeType, data: base64Audio },
        });
      }
      parts.push({
        text: compactRetry
          ? `${basePrompt}\n\nULTRA-COMPACT MODE: Max 12 transcript turns, max 5 marked cues, 1 short sentence per field.`
          : basePrompt,
      });

      const skipRegeneratingImportantInfo =
        useFastTailHandoff &&
        !hasUsableTailAudio &&
        preVerifiedImportantInfo.length > 0;
      const activeSchema = skipRegeneratingImportantInfo
        ? fastAnalyzeUltraFastSchema
        : useFastTailHandoff && !hasUsableTailAudio
          ? fastAnalyzeNoTranscriptSchema
          : fastAnalyzeSchema;

      const systemPrompt =
        hasUsableTailAudio && base64Audio
          ? `${DEEP_ANALYST_FAST_PROMPT}\n${AUDIO_DECODER_ADDENDUM}`
          : DEEP_ANALYST_FAST_PROMPT;

      return await generateJsonWithFallback<Record<string, unknown>>(
        DEEP_ANALYST_MODELS,
        {
          contents: [{ role: "user", parts }],
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: "application/json",
            responseSchema: activeSchema,
            temperature: hasUsableTailAudio && base64Audio ? 0.0 : 0.1,
            maxOutputTokens: 2800,
          },
        },
        18000
      );
    };

    // Speculative parallel 5-source evidence prefetch (PubMed + Europe PMC + StatPearls + FDA + MedlinePlus)
    // Runs AT THE SAME TIME as Gemini so peer-reviewed citations are ready in 0ms extra wait!
    const preQueryText = `${verifiedTranscriptText}\n${patientHistoryContext}`.trim();
    const speculativeEvidencePromise =
      preQueryText.length >= 20
        ? fetchMultiSourceMedicalEvidence(preQueryText).catch(() => null)
        : Promise.resolve(null);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let fastData: any;
    let modelUsed = "";
    try {
      const result = await runFastAnalyze(false);
      fastData = result.data;
      modelUsed = result.modelUsed;
      logAiUsage(doctor.id, "analyze", result.modelUsed, result.usage);
    } catch (firstErr) {
      console.warn(
        "[/api/analyze] Fast pass failed, retrying in ultra-compact mode:",
        firstErr instanceof Error ? firstErr.message : firstErr
      );
      const retryResult = await runFastAnalyze(true);
      fastData = retryResult.data;
      modelUsed = retryResult.modelUsed;
      logAiUsage(doctor.id, "analyze", retryResult.modelUsed, retryResult.usage);
    }

    // Build final transcript (prepending verified live transcript in Fast Tail Handoff mode)
    const modelTurns = Array.isArray(fastData?.transcript)
      ? fastData.transcript.map(
          (
            t: {
              speaker?: string;
              speakerLabel?: string;
              timestamp?: string;
              textAr?: string;
              hasImportantInfo?: boolean;
              isOverlap?: boolean;
            },
            idx: number
          ) => {
            const role: "doctor" | "patient" =
              t.speaker === "doctor" ? "doctor" : "patient";
            return {
              id: useFastTailHandoff ? `tail-${idx + 1}` : `t-${idx + 1}`,
              speaker: role,
              speakerLabelAr: defaultSpeakerLabel(role, "ar"),
              speakerLabelEn: defaultSpeakerLabel(role, "en"),
              timestamp: t.timestamp || "00:01",
              textAr: t.textAr || "",
              hasImportantInfo: Boolean(t.hasImportantInfo),
              isOverlap: Boolean(t.isOverlap),
            };
          }
        )
      : [];

    const earlierFormatted = useFastTailHandoff
      ? rawTurns.map((t, idx) => ({
          id: `live-${idx + 1}`,
          speaker: t.speaker,
          speakerLabelAr:
            t.speakerLabelAr || defaultSpeakerLabel(t.speaker, "ar"),
          speakerLabelEn:
            t.speakerLabelEn || defaultSpeakerLabel(t.speaker, "en"),
          timestamp: t.timestamp || "00:01",
          textAr: t.text,
          hasImportantInfo: t.speaker !== "doctor",
          isOverlap: Boolean(t.isOverlap),
        }))
      : [];

    const earlierNormalized = new Set(
      earlierFormatted.map((l) => l.textAr.replace(/\s+/g, " ").trim())
    );
    const dedupedModelTurns = modelTurns.filter((l: { textAr: string }) => {
      const norm = l.textAr.replace(/\s+/g, " ").trim();
      return norm.length > 0 && !earlierNormalized.has(norm);
    });

    const finalTranscript = [...earlierFormatted, ...dedupedModelTurns];

    // Safety Lock check
    const rawAnalysis = fastData?.analysis ?? {};
    const rawDiseases = Array.isArray(rawAnalysis.diseases)
      ? rawAnalysis.diseases
      : [];

    if (
      fastData?.understoodClinicalConversation === false ||
      finalTranscript.length === 0 ||
      rawDiseases.length === 0
    ) {
      const reasonText =
        typeof fastData?.unclearReason === "string" &&
        fastData.unclearReason.trim()
          ? fastData.unclearReason.trim()
          : "";
      return NextResponse.json(
        buildUnclearSafetyPayload(
          finalTranscript.map((l) => ({ ...l, hasImportantInfo: false })),
          reasonText ||
            "No clear medical or psychological complaint was detected in this recording. For patient safety, Roomside did not guess any diseases or medications.",
          reasonText ||
            "لم يتم التقاط شكوى طبية واضحة في هذا التسجيل. حفاظاً على سلامة المريض، لم يقم Roomside بتخمين أي أمراض أو أدوية."
        )
      );
    }

    // Expand active-language fast payload into the full ClinicalAnalysis UI shape (0.1 ms!)
    const seen = new Set<string>();
    const normalizedDiseases = rawDiseases
      .filter((d: { condition?: string }) => {
        const key = (d?.condition ?? "").trim().toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map(
        (d: {
          condition: string;
          confidenceRate?: number;
          guidelineSource?: string;
          reasoning?: string;
          matchingSymptoms?: string[];
          painPattern?: string;
          recommendedNextStep?: string;
        }) => {
          const clamped = Math.max(
            1,
            Math.min(95, Math.round(Number(d.confidenceRate) || 10))
          );
          const calibratedLikelihood: "High" | "Moderate" | "Low" =
            clamped >= 65 ? "High" : clamped >= 30 ? "Moderate" : "Low";
          const syms = Array.isArray(d.matchingSymptoms)
            ? d.matchingSymptoms.map(String)
            : [];
          const reasoning = String(d.reasoning ?? "");
          const painPattern = String(d.painPattern ?? "");
          const nextStep = String(d.recommendedNextStep ?? "");
          return {
            condition: d.condition,
            confidenceRate: clamped,
            likelihood: calibratedLikelihood,
            guidelineSource: d.guidelineSource || "",
            reasoningEn: reasoning,
            reasoningAr: reasoning,
            matchingSymptomsEn: syms,
            matchingSymptomsAr: syms,
            painPatternEn: painPattern,
            painPatternAr: painPattern,
            recommendedNextStepEn: nextStep,
            recommendedNextStepAr: nextStep,
          };
        }
      )
      .sort(
        (a: { confidenceRate: number }, b: { confidenceRate: number }) =>
          b.confidenceRate - a.confidenceRate
      )
      .slice(0, 5);

    const rawInfo = Array.isArray(rawAnalysis.importantPatientInfo)
      ? rawAnalysis.importantPatientInfo
      : [];
    const normalizedInfo =
      rawInfo.length > 0
        ? rawInfo.map(
            (
              item: {
                summary?: string;
                quoteAr?: string;
                category?: string;
                timestamp?: string;
              },
              idx: number
            ) => ({
              id: `info-${idx + 1}`,
              summaryEn: String(item.summary ?? ""),
              summaryAr: String(item.summary ?? ""),
              quoteAr: String(item.quoteAr ?? ""),
              category: (["alarm", "symptom", "trigger", "relief"].includes(
                String(item.category)
              )
                ? item.category
                : "symptom") as "alarm" | "symptom" | "trigger" | "relief",
              timestamp: item.timestamp || "00:01",
              appearsAtLine: idx + 1,
            })
          )
        : preVerifiedImportantInfo;

    const isEmptyPlaceholder = (text: string): boolean => {
      const cleaned = text.trim();
      if (!cleaned) return true;
      return /^(none|no\s+(alarm|red\s*flag|imaging|labs?|alerts?|identified|significant)|n\/a|nil|لا\s*يوجد|مفيش|غير\s*مطلوب)\b/i.test(
        cleaned
      );
    };

    const rawAlarms = Array.isArray(rawAnalysis.alarmFlags)
      ? rawAnalysis.alarmFlags
          .map(String)
          .filter((s: string) => !isEmptyPlaceholder(s))
      : [];
    const rawFollowUps = Array.isArray(rawAnalysis.followUpQuestions)
      ? rawAnalysis.followUpQuestions.map(String).filter(Boolean)
      : [];

    const rawPlan = rawAnalysis.managementPlan ?? {};
    const safetyAlerts = Array.isArray(rawPlan.patientSafetyAlerts)
      ? rawPlan.patientSafetyAlerts
          .map(String)
          .filter((s: string) => !isEmptyPlaceholder(s))
      : [];
    const imagingAndProcedures = (
      Array.isArray(rawPlan.imagingAndProcedures)
        ? rawPlan.imagingAndProcedures
        : []
    )
      .filter((x: { name?: string }) => !isEmptyPlaceholder(String(x?.name ?? "")))
      .map(
      (x: {
        name?: string;
        urgency?: string;
        purpose?: string;
        prepNote?: string;
        guidelineBasis?: string;
      }) => ({
        name: String(x.name ?? ""),
        urgency: (x.urgency === "Urgent" ? "Urgent" : "Routine") as
          | "Urgent"
          | "Routine",
        purposeEn: String(x.purpose ?? ""),
        purposeAr: String(x.purpose ?? ""),
        prepNoteEn: String(x.prepNote ?? ""),
        prepNoteAr: String(x.prepNote ?? ""),
        guidelineBasis: String(x.guidelineBasis ?? ""),
      })
    );
    const labTests = (
      Array.isArray(rawPlan.labTests) ? rawPlan.labTests : []
    )
      .filter((x: { name?: string }) => !isEmptyPlaceholder(String(x?.name ?? "")))
      .map(
      (x: {
        name?: string;
        urgency?: string;
        purpose?: string;
        prepNote?: string;
        guidelineBasis?: string;
      }) => ({
        name: String(x.name ?? ""),
        urgency: (x.urgency === "Urgent" ? "Urgent" : "Routine") as
          | "Urgent"
          | "Routine",
        purposeEn: String(x.purpose ?? ""),
        purposeAr: String(x.purpose ?? ""),
        prepNoteEn: String(x.prepNote ?? ""),
        prepNoteAr: String(x.prepNote ?? ""),
        guidelineBasis: String(x.guidelineBasis ?? ""),
      })
    );
    // 0-ms Deterministic Clinical Safety Post-Guards (checks BOTH today's transcript AND saved read-only patient chart!)
    const fullTranscriptJoined = `${finalTranscript.map((l) => l.textAr).join(" ")} ${patientHistoryContext}`;
    const mentionsClopidogrel =
      /plavix|clopidogrel|بلافيكس|كلوبيدوجريل/i.test(fullTranscriptJoined);
    const mentionsPregnancy =
      /pregnant|pregnancy|حامل|الحمل|بأرضع|برضع/i.test(fullTranscriptJoined);
    const mentionsCkd =
      /فشل كلوي|قصور كلوي|غسيل كلى|chronic kidney|ckd|renal failure/i.test(
        fullTranscriptJoined
      );

    const medications: Array<{
      genericName: string;
      drugClass: string;
      typicalRegimenEn: string;
      typicalRegimenAr: string;
      indicationEn: string;
      indicationAr: string;
      safetyWarningEn: string;
      safetyWarningAr: string;
      guidelineBasis: string;
      fdaLabelUrl?: string;
    }> = (Array.isArray(rawPlan.medications) ? rawPlan.medications : [])
      .filter((m: { genericName?: string; typicalRegimen?: string }) => {
        const drugStr = `${m?.genericName ?? ""} ${m?.typicalRegimen ?? ""}`;
        if (containsWithdrawnDrug(drugStr)) return false;
        if (
          mentionsPregnancy &&
          /bismuth|tetracycline|doxycycline|levofloxacin|ciprofloxacin|misoprostol/i.test(
            drugStr
          )
        ) {
          return false;
        }
        if (
          mentionsCkd &&
          /bismuth|diclofenac|ibuprofen|ketoprofen|voltaren|cataflam|brufen/i.test(
            drugStr
          )
        ) {
          return false;
        }
        return true;
      })
      .map(
        (m: {
          genericName?: string;
          drugClass?: string;
          typicalRegimen?: string;
          indication?: string;
          safetyWarning?: string;
          guidelineBasis?: string;
        }) => {
          let genericName = String(m.genericName ?? "");
          const typicalRegimen = String(m.typicalRegimen ?? "");
          let safetyWarning = String(m.safetyWarning ?? "");

          // Deterministic Plavix/Clopidogrel CYP2C19 guard: never prescribe Omeprazole/Esomeprazole
          if (
            mentionsClopidogrel &&
            /\b(es)?omeprazole\b|nexium|esmopump|gasec|risek/i.test(
              `${genericName} ${typicalRegimen}`
            ) &&
            !/pantoprazole|rabeprazole/i.test(genericName)
          ) {
            genericName = "Pantoprazole (Controloc / Zurcal)";
            safetyWarning =
              activeLang === "ar"
                ? "تم اختيار Pantoprazole بدلاً من Omeprazole/Esomeprazole لتجنب تداخل CYP2C19 مع Clopidogrel (Plavix)."
                : "Pantoprazole selected over Omeprazole/Esomeprazole to avoid CYP2C19 interaction with Clopidogrel (Plavix).";
          }

          return {
            genericName,
            drugClass: String(m.drugClass ?? ""),
            typicalRegimenEn: typicalRegimen,
            typicalRegimenAr: typicalRegimen,
            indicationEn: String(m.indication ?? ""),
            indicationAr: String(m.indication ?? ""),
            safetyWarningEn: safetyWarning,
            safetyWarningAr: safetyWarning,
            guidelineBasis: String(m.guidelineBasis ?? ""),
          };
        }
      );
    const lifestyle = Array.isArray(rawPlan.lifestyleAndPrecautions)
      ? rawPlan.lifestyleAndPrecautions.map(String).filter(Boolean)
      : [];

    // Cap post-analysis NIH PubMed & U.S. FDA enrichment wait to 250ms!
    // Cached entries return in 0ms; cold misses never delay the doctor past 0.85s
    // while still warming the 6-hour in-memory cache in the background!
    const topPrimary = normalizedDiseases[0] as
      | ((typeof normalizedDiseases)[number] & {
          pubmedReferences?: unknown[];
        })
      | undefined;
    const topSecondary = normalizedDiseases[1] as
      | ((typeof normalizedDiseases)[number] & {
          pubmedReferences?: unknown[];
        })
      | undefined;

    const enrichPromise = Promise.all([
      topPrimary?.condition
        ? Promise.all([
            fetchPubMedEvidence(topPrimary.condition, {
              maxResults: 2,
              includeAbstracts: false,
              timeoutMs: 2200,
            }),
            fetchEuropePmcEvidence(topPrimary.condition, 2000),
          ]).then(([pm, epmc]) => [...pm, ...epmc].slice(0, 3))
        : Promise.resolve([]),
      topSecondary?.condition
        ? fetchPubMedEvidence(topSecondary.condition, {
            maxResults: 1,
            includeAbstracts: false,
            timeoutMs: 2200,
          })
        : Promise.resolve([]),
      Promise.all(
        medications.slice(0, 3).map(async (med) => {
          const rawName = med.genericName ?? "";
          const extracted =
            extractDrugNames(rawName)[0] ??
            rawName
              .replace(/\([^)]*\)/g, "")
              .split(/[\s+/,-]+/)[0]
              ?.trim()
              .toLowerCase() ??
            "";
          if (!extracted || extracted.length < 4) return null;
          return fetchOpenFdaDrugLabel(extracted, 2200);
        })
      ),
    ]);

    // Check speculative parallel evidence (already resolved while Gemini ran!) + 15ms warm cache check
    const [speculativeHit, timedEnrich] = await Promise.all([
      Promise.race([
        speculativeEvidencePromise,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 20)),
      ]),
      Promise.race([
        enrichPromise,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 15)),
      ]),
    ]);

    if (timedEnrich) {
      const [primaryRefs, secondaryRefs, fdaChecks] = timedEnrich;
      if (topPrimary && primaryRefs.length > 0) {
        topPrimary.pubmedReferences = primaryRefs;
      }
      if (topSecondary && secondaryRefs.length > 0) {
        topSecondary.pubmedReferences = secondaryRefs;
      }
      fdaChecks.forEach((fdaRef, idx) => {
        if (fdaRef?.url && medications[idx]) {
          medications[idx].fdaLabelUrl = fdaRef.url;
        }
      });
    } else {
      // Attach already-completed speculative 5-source citations with 0ms delay!
      if (speculativeHit && speculativeHit.references.length > 0) {
        const litRefs = speculativeHit.references.filter(
          (r) => r.source !== "FDA"
        );
        const fdaRefs = speculativeHit.references.filter(
          (r) => r.source === "FDA"
        );
        if (topPrimary && litRefs.length > 0) {
          topPrimary.pubmedReferences = litRefs.slice(0, 3);
        }
        if (fdaRefs[0]?.url && medications[0] && !medications[0].fdaLabelUrl) {
          medications[0].fdaLabelUrl = fdaRefs[0].url;
        }
      }
      void enrichPromise.catch(() => {});
    }

    return NextResponse.json({
      modelUsed,
      transcript: finalTranscript,
      analysis: {
        understoodClinicalConversation: true,
        unclearReasonEn: "",
        unclearReasonAr: "",
        chiefComplaintEn: String(rawAnalysis.chiefComplaint ?? ""),
        chiefComplaintAr: String(rawAnalysis.chiefComplaint ?? ""),
        conclusionEn: String(rawAnalysis.conclusion ?? ""),
        conclusionAr: String(rawAnalysis.conclusion ?? ""),
        importantPatientInfo: normalizedInfo,
        alarmFlagsEn: rawAlarms,
        alarmFlagsAr: rawAlarms,
        diseases: normalizedDiseases,
        followUpQuestionsEn: rawFollowUps,
        followUpQuestionsAr: rawFollowUps,
        managementPlan: {
          patientSafetyAlertsEn: safetyAlerts,
          patientSafetyAlertsAr: safetyAlerts,
          imagingAndProcedures,
          labTests,
          medications,
          lifestyleAndPrecautionsEn: lifestyle,
          lifestyleAndPrecautionsAr: lifestyle,
        },
      },
    });
  } catch (error) {
    console.error("[/api/analyze] Error:", error);
    return NextResponse.json(
      {
        error: formatFriendlyGeminiError(
          error,
          "Failed to analyze consultation audio."
        ),
      },
      { status: getGeminiErrorHttpStatus(error) }
    );
  }
}
