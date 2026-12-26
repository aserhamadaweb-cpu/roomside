import { NextResponse } from "next/server";
import { Type, type Schema } from "@google/genai";
import { getAuthenticatedDoctor, logAiUsage } from "@/lib/auth";
import {
  formatFriendlyGeminiError,
  generateJsonWithFallback,
  getGeminiErrorHttpStatus,
  LIVE_LISTENER_MODELS,
} from "@/lib/gemini";
import { LIVE_LISTENER_FAST_PROMPT } from "@/lib/giPrompt";

const liveResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    hasAudibleHumanSpeech: {
      type: Type.BOOLEAN,
      description:
        "True ONLY if intelligible human words are actually spoken in the audio. False if silent, room tone, static, or unintelligible noise.",
    },
    detectedVoices: {
      type: Type.ARRAY,
      description:
        "Acoustic speaker registry of every distinct human voice heard in the room (pitch, timbre, mic distance, and clinical role). Empty [] if hasAudibleHumanSpeech is false.",
      items: {
        type: Type.OBJECT,
        properties: {
          voiceId: { type: Type.STRING },
          acousticSignature: { type: Type.STRING },
          role: {
            type: Type.STRING,
            enum: ["doctor", "patient"],
          },
          speakerLabelAr: { type: Type.STRING },
          speakerLabelEn: { type: Type.STRING },
        },
        required: [
          "voiceId",
          "acousticSignature",
          "role",
          "speakerLabelAr",
          "speakerLabelEn",
        ],
      },
    },
    transcript: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          voiceId: { type: Type.STRING },
          speaker: {
            type: Type.STRING,
            enum: ["doctor", "patient"],
          },
          speakerLabelAr: { type: Type.STRING },
          speakerLabelEn: { type: Type.STRING },
          timestamp: { type: Type.STRING },
          textAr: { type: Type.STRING },
          hasImportantInfo: { type: Type.BOOLEAN },
          isOverlap: { type: Type.BOOLEAN },
        },
        required: [
          "id",
          "voiceId",
          "speaker",
          "speakerLabelAr",
          "speakerLabelEn",
          "timestamp",
          "textAr",
          "hasImportantInfo",
          "isOverlap",
        ],
      },
    },
    importantPatientInfo: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          summaryEn: { type: Type.STRING },
          summaryAr: { type: Type.STRING },
          quoteAr: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ["alarm", "symptom", "trigger", "relief"],
          },
          timestamp: { type: Type.STRING },
          appearsAtLine: { type: Type.INTEGER },
        },
        required: [
          "id",
          "summaryEn",
          "summaryAr",
          "quoteAr",
          "category",
          "timestamp",
          "appearsAtLine",
        ],
      },
    },
    liveQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          questionEn: { type: Type.STRING },
          questionAr: { type: Type.STRING },
          rationaleEn: { type: Type.STRING },
          rationaleAr: { type: Type.STRING },
          triggeredByAr: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ["urgent", "standard"] },
        },
        required: [
          "id",
          "questionEn",
          "questionAr",
          "rationaleEn",
          "rationaleAr",
          "triggeredByAr",
          "priority",
        ],
      },
    },
    liveActions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ["exam", "lab", "imaging", "endoscopy", "urgent"],
          },
          actionEn: { type: Type.STRING },
          actionAr: { type: Type.STRING },
          rationaleEn: { type: Type.STRING },
          rationaleAr: { type: Type.STRING },
          triggeredByAr: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ["urgent", "standard"] },
        },
        required: [
          "id",
          "category",
          "actionEn",
          "actionAr",
          "rationaleEn",
          "rationaleAr",
          "triggeredByAr",
          "priority",
        ],
      },
    },
  },
  required: [
    "hasAudibleHumanSpeech",
    "detectedVoices",
    "transcript",
    "importantPatientInfo",
    "liveQuestions",
    "liveActions",
  ],
};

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
    const durationRaw = Number(formData.get("durationSeconds") ?? 0);
    const durationSeconds =
      Number.isFinite(durationRaw) && durationRaw > 0 ? durationRaw : 0;
    const isIncrementalSegment =
      String(formData.get("isIncrementalSegment") ?? "") === "true";
    const segmentOffsetRaw = Number(formData.get("segmentOffsetSeconds") ?? 0);
    const segmentOffsetSeconds =
      Number.isFinite(segmentOffsetRaw) && segmentOffsetRaw >= 0
        ? Math.floor(segmentOffsetRaw)
        : 0;
    const formatMmSs = (sec: number) =>
      `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
    const alreadyAskedRaw = formData.get("alreadyAsked");
    const alreadyPlannedRaw = formData.get("alreadyPlanned");
    const alreadyAskedNote =
      typeof alreadyAskedRaw === "string" && alreadyAskedRaw.trim().length > 0
        ? `\n\nDo not repeat these already-checked doctor questions:\n${alreadyAskedRaw}`
        : "";
    const alreadyPlannedNote =
      typeof alreadyPlannedRaw === "string" &&
      alreadyPlannedRaw.trim().length > 0
        ? `\n\nDo not repeat these already-checked clinical actions:\n${alreadyPlannedRaw}`
        : "";

    if (!(audioFile instanceof Blob) || audioFile.size === 0) {
      return NextResponse.json(
        { error: "No audio received for live transcription." },
        { status: 400 }
      );
    }

    // Read strictly in temporary memory; strip ";codecs=..." so Gemini accepts browser MediaRecorder MIME cleanly
    const arrayBuffer = await audioFile.arrayBuffer();
    const audioBuf = Buffer.from(arrayBuffer);

    // Instant 0ms digital-silence guard for PCM WAV clips (prevents wasting tokens or hallucinating on pure silence)
    if (
      audioBuf.length > 44 &&
      audioBuf.toString("ascii", 0, 4) === "RIFF" &&
      audioBuf.toString("ascii", 8, 12) === "WAVE"
    ) {
      let maxAbs = 0;
      for (let i = 44; i + 1 < audioBuf.length; i += 8) {
        const s = Math.abs(audioBuf.readInt16LE(i));
        if (s > maxAbs) {
          maxAbs = s;
          if (maxAbs >= 250) break;
        }
      }
      if (maxAbs < 250) {
        return NextResponse.json({
          detectedVoices: [],
          transcript: [],
          importantPatientInfo: [],
          liveQuestions: [],
          liveActions: [],
        });
      }
    }

    const base64Audio = audioBuf.toString("base64");
    const mimeType =
      (audioFile.type || "audio/webm").split(";")[0]?.trim() || "audio/webm";

    const segmentInstruction = isIncrementalSegment
      ? ` INCREMENTAL AUDIO SEGMENT: This audio clip is ONLY a ${durationSeconds > 0 ? `${durationSeconds.toFixed(1)}s` : "~30s"} audio window starting at ${formatMmSs(segmentOffsetSeconds)}. Transcribe STRICTLY what is physically spoken in THIS audio clip (timestamps starting from ${formatMmSs(segmentOffsetSeconds)}). If nobody speaks clearly in THIS clip, set hasAudibleHumanSpeech=false and return [] for transcript, importantPatientInfo, liveQuestions, and liveActions.`
      : "";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: parsed, modelUsed, usage } = await generateJsonWithFallback<any>(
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
                text: `Listen STRICTLY to the attached audio waveform${durationSeconds > 0 ? ` (duration: ${durationSeconds.toFixed(1)}s)` : ""}.${segmentInstruction} FIRST check if real, intelligible human words are physically audible in THIS audio clip: if it is silence, pause, fan/AC hum, static, breathing, clicks, or unintelligible noise, you MUST set hasAudibleHumanSpeech=false and return [] for transcript, importantPatientInfo, liveQuestions, and liveActions. ZERO guessing and ZERO fabrication! When real human speech IS clearly audible: transcribe ONLY the literal words spoken (separating "doctor" and "patient", with isOverlap=true if both speak at once), extract ONLY clinical facts actually spoken in THIS clip into importantPatientInfo, and suggest 2-3 dialogue-anchored liveQuestions + 1-3 strictly justified liveActions ([] if only greetings were spoken).${alreadyAskedNote}${alreadyPlannedNote}`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: LIVE_LISTENER_FAST_PROMPT,
          responseMimeType: "application/json",
          responseSchema: liveResponseSchema,
          temperature: 0.0,
          maxOutputTokens: 4096,
        },
      },
      22000
    );
    logAiUsage(doctor.id, "live", modelUsed, usage);
    const totalWords = Array.isArray(parsed?.transcript)
      ? parsed.transcript.reduce(
          (sum: number, t: { textAr?: string }) =>
            sum +
            (t?.textAr ?? "")
              .trim()
              .split(/\s+/)
              .filter(Boolean).length,
          0
        )
      : 0;
    const hasOverlap =
      Array.isArray(parsed?.transcript) &&
      parsed.transcript.some((t: { isOverlap?: boolean }) => t?.isOverlap);
    const maxWordsPerSec = hasOverlap ? 7.0 : 5.2;
    const exceedsPhysicalSpeechRate =
      durationSeconds > 0 &&
      durationSeconds <= 20 &&
      totalWords > Math.ceil(durationSeconds * maxWordsPerSec) + 5;

    if (
      parsed?.hasAudibleHumanSpeech === false ||
      !Array.isArray(parsed?.transcript) ||
      parsed.transcript.length === 0 ||
      exceedsPhysicalSpeechRate
    ) {
      return NextResponse.json({
        hasAudibleHumanSpeech: false,
        detectedVoices: [],
        transcript: [],
        importantPatientInfo: [],
        liveQuestions: [],
        liveActions: [],
      });
    }
    // Deterministically bind every transcript turn's speaker role & labels to its Acoustic Voice Fingerprint (voiceId)
    if (Array.isArray(parsed.detectedVoices)) {
      const voiceMap = new Map<
        string,
        {
          role: string;
          speakerLabelAr?: string;
          speakerLabelEn?: string;
        }
      >();
      for (const v of parsed.detectedVoices) {
        if (v?.voiceId && v?.role) {
          voiceMap.set(String(v.voiceId).trim(), v);
        }
      }
      for (const line of parsed.transcript) {
        const matchedVoice = line?.voiceId
          ? voiceMap.get(String(line.voiceId).trim())
          : undefined;
        if (matchedVoice) {
          line.speaker = matchedVoice.role === "doctor" ? "doctor" : "patient";
          line.speakerLabelAr =
            line.speaker === "doctor" ? "د. محمد صلاح حمادة" : "المريض";
          line.speakerLabelEn =
            line.speaker === "doctor" ? "Dr. Mohamed Salah Hamada" : "Patient";
        } else {
          line.speaker = line.speaker === "doctor" ? "doctor" : "patient";
        }
      }
    }

    if (
      !Array.isArray(parsed.importantPatientInfo) ||
      parsed.importantPatientInfo.length === 0
    ) {
      parsed.liveQuestions = [];
      parsed.liveActions = [];
    }
    return NextResponse.json(parsed);
  } catch (error) {
    console.error("[/api/live] Error:", error);
    return NextResponse.json(
      {
        error: formatFriendlyGeminiError(
          error,
          "Live audio processing failed."
        ),
      },
      { status: getGeminiErrorHttpStatus(error) }
    );
  }
}
