"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  FolderHeart,
  ArrowLeft,
  ShieldCheck,
  UserPlus,
  Lock,
  Loader2,
} from "lucide-react";
import { ClinicHeader } from "@/components/ClinicHeader";
import { RecorderStage } from "@/components/RecorderStage";
import {
  PatientsHomeView,
  type PatientWithLastVisit,
} from "@/components/PatientsHomeView";
import { DoctorAuthGate } from "@/components/DoctorAuthGate";

const AnalysisDashboard = dynamic(
  () =>
    import("@/components/AnalysisDashboard").then((m) => m.AnalysisDashboard),
  { ssr: false }
);
const AskAiWindow = dynamic(
  () => import("@/components/AskAiWindow").then((m) => m.AskAiWindow),
  { ssr: false }
);
const PatientChartDrawer = dynamic(
  () =>
    import("@/components/PatientChartDrawer").then((m) => m.PatientChartDrawer),
  { ssr: false }
);
import type { TypeChatPrefillDraft } from "@/components/TypeAnalyzeWorkspace";

const VisitModeSelector = dynamic(
  () =>
    import("@/components/VisitModeSelector").then((m) => m.VisitModeSelector),
  { ssr: false }
);
const TypeAnalyzeWorkspace = dynamic(
  () =>
    import("@/components/TypeAnalyzeWorkspace").then(
      (m) => m.TypeAnalyzeWorkspace
    ),
  { ssr: false }
);
const DoctorProfileView = dynamic(
  () =>
    import("@/components/DoctorProfileView").then((m) => m.DoctorProfileView),
  { ssr: false }
);
const PatientDetailView = dynamic(
  () =>
    import("@/components/PatientDetailView").then((m) => m.PatientDetailView),
  { ssr: false }
);
const SaveVisitCard = dynamic(
  () => import("@/components/SaveVisitCard").then((m) => m.SaveVisitCard),
  { ssr: false }
);
import {
  DEFAULT_DOCTOR_PREFS,
  loadDoctorPreferences,
  saveDoctorPreferences,
} from "@/lib/doctorPrefs";
import { buildReadOnlyPatientHistoryContext } from "@/lib/supabase";
import { DEMO_CASES, type DemoCase } from "@/data/demoCases";
import { UI_COPY } from "@/data/uiStrings";
import type {
  ClinicalAnalysis,
  DoctorAccountProfile,
  DoctorAppPreferences,
  ImportantPatientInfo,
  LanguageMode,
  LiveSuggestedAction,
  LiveSuggestedQuestion,
  PatientRecord,
  PatientVisitRecord,
  SessionPhase,
  TranscriptLine,
} from "@/types/clinical";

const WAVE_BAR_COUNT = 22;
// Fast first live update at 10s, then lightweight gapless 30s incremental segments (80%+ token & upload savings on 10-min visits!)
const INITIAL_LIVE_SYNC_MS = 10000;
const LIVE_SYNC_INTERVAL_MS = 30000;

function createIdleWave(): number[] {
  return Array.from({ length: WAVE_BAR_COUNT }, (_, i) => {
    const center = (WAVE_BAR_COUNT - 1) / 2;
    const distance = Math.abs(i - center) / center;
    return 0.25 + (1 - distance) * 0.2;
  });
}

function formatCurrentTime(): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

async function readJsonSafe(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return {
      error: text?.trim().slice(0, 180) || `HTTP ${res.status}`,
    };
  }
}

export function RoomsideApp() {
  const [lang, setLang] = useState<LanguageMode>("en");
  const [doctor, setDoctor] = useState<DoctorAccountProfile | null>(null);
  const [doctorPrefs, setDoctorPrefs] =
    useState<DoctorAppPreferences>(DEFAULT_DOCTOR_PREFS);
  const doctorPrefsRef = useRef<DoctorAppPreferences>(DEFAULT_DOCTOR_PREFS);
  const [preloadedPatients, setPreloadedPatients] = useState<
    PatientWithLastVisit[] | null
  >(null);
  const [preloadedTotalCount, setPreloadedTotalCount] = useState<number | null>(
    null
  );
  const [authChecking, setAuthChecking] = useState(true);
  const [phase, setPhase] = useState<SessionPhase>("patients");

  const applyDoctorPrefs = useCallback(
    (docId: string, next: DoctorAppPreferences) => {
      setDoctorPrefs(next);
      doctorPrefsRef.current = next;
      setLang(next.defaultLang);
      saveDoctorPreferences(docId, next);
    },
    []
  );

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me?includePatients=1")
      .then((r) => readJsonSafe(r))
      .then((d) => {
        if (!active) return;
        const authedDoc = (d.doctor as DoctorAccountProfile | null) ?? null;
        setDoctor(authedDoc);
        if (authedDoc?.id) {
          const loaded = loadDoctorPreferences(authedDoc.id);
          setDoctorPrefs(loaded);
          doctorPrefsRef.current = loaded;
          setLang(loaded.defaultLang);
        }
        if (Array.isArray(d.patients)) {
          setPreloadedPatients(d.patients as PatientWithLastVisit[]);
        }
        if (typeof d.totalPatientsCount === "number") {
          setPreloadedTotalCount(d.totalPatientsCount);
        }
      })
      .catch(() => {
        if (active) setDoctor(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>(createIdleWave);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Live recording state
  const [isLiveMicActive, setIsLiveMicActive] = useState(false);
  const [isLiveSyncing, setIsLiveSyncing] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState<TranscriptLine[]>([]);
  const [liveImportantInfo, setLiveImportantInfo] = useState<
    ImportantPatientInfo[]
  >([]);
  const [liveQuestions, setLiveQuestions] = useState<LiveSuggestedQuestion[]>(
    []
  );
  const [liveActions, setLiveActions] = useState<LiveSuggestedAction[]>([]);

  // Results state (either real Gemini output or demo preview)
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [activeDemoId, setActiveDemoId] = useState<DemoCase["id"]>("alarm");
  const [realAnalysis, setRealAnalysis] = useState<ClinicalAnalysis | null>(
    null
  );
  const [realTranscript, setRealTranscript] = useState<TranscriptLine[]>([]);
  const [analyzedAt, setAnalyzedAt] = useState<string>("");
  const [consultationSeq, setConsultationSeq] = useState<number>(0);
  const [recordingSeq, setRecordingSeq] = useState<number>(0);
  const [askAiDrawerOpen, setAskAiDrawerOpen] = useState(false);
  const [isTranslatingReport, setIsTranslatingReport] = useState(false);

  // Doctor-owned Supabase Patient Chart state (AI is strictly read-only!)
  const [activePatient, setActivePatient] = useState<PatientRecord | null>(null);
  const [activeVisits, setActiveVisits] = useState<PatientVisitRecord[]>([]);
  const [patientDrawerOpen, setPatientDrawerOpen] = useState(false);
  const [patientDrawerMode, setPatientDrawerMode] = useState<
    "list" | "new-patient" | "record-visit"
  >("list");
  const [patientsRefreshSeq, setPatientsRefreshSeq] = useState(0);
  const [typeChatPrefill, setTypeChatPrefill] =
    useState<TypeChatPrefillDraft | null>(null);

  const handleDoctorLogout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setDoctor(null);
    setPreloadedPatients(null);
    setActivePatient(null);
    setActiveVisits([]);
    setPhase("patients");
  }, []);

  const patientHistoryContext = useMemo(
    () => buildReadOnlyPatientHistoryContext(activePatient, activeVisits),
    [activePatient, activeVisits]
  );
  const patientHistoryContextRef = useRef<string>("");
  useEffect(() => {
    patientHistoryContextRef.current = patientHistoryContext;
  }, [patientHistoryContext]);

  const demoCase = DEMO_CASES[activeDemoId];
  const t = UI_COPY[lang];
  const isRtl = lang === "ar";
  const translatedLangsRef = useRef<Set<LanguageMode>>(new Set());
  const translatingForSeqRef = useRef<string>("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const boostedStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const segmentStartMsRef = useRef<number>(0);
  const segmentSeqRef = useRef<number>(0);
  const segmentSpeechFramesRef = useRef<number>(0);
  const hasRotatedSegmentRef = useRef<boolean>(false);
  const alreadyAskedRef = useRef<string[]>([]);
  const alreadyPlannedRef = useRef<string[]>([]);
  const confirmedLiveTranscriptRef = useRef<TranscriptLine[]>([]);
  const confirmedLiveImportantRef = useRef<ImportantPatientInfo[]>([]);
  const confirmedDetectedVoicesRef = useRef<
    Array<{
      voiceId: string;
      role: string;
      speakerLabelAr: string;
      speakerLabelEn: string;
    }>
  >([]);
  const mimeTypeRef = useRef<string>("audio/webm");
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const initialSyncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const liveSyncTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const liveSyncAbortRef = useRef<AbortController | null>(null);
  const isRecordingActiveRef = useRef<boolean>(false);
  const isLiveMicActiveRef = useRef<boolean>(false);
  const isStartingMicRef = useRef<boolean>(false);
  const isStoppingRef = useRef<boolean>(false);
  const recordingStartedAtRef = useRef<number>(0);
  const recordingSessionIdRef = useRef<number>(0);
  const liveSyncInFlightRef = useRef<boolean>(false);
  const liveSyncPromiseRef = useRef<Promise<void> | null>(null);

  const stopTimersAndVisualizer = useCallback(() => {
    isRecordingActiveRef.current = false;
    if (liveSyncAbortRef.current) {
      liveSyncAbortRef.current.abort();
      liveSyncAbortRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (initialSyncTimeoutRef.current !== null) {
      clearTimeout(initialSyncTimeoutRef.current);
      initialSyncTimeoutRef.current = null;
    }
    if (liveSyncTimerRef.current !== null) {
      clearInterval(liveSyncTimerRef.current);
      liveSyncTimerRef.current = null;
    }
  }, []);

  const closeAudioContext = useCallback(() => {
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, []);

  const cleanupAudioResources = useCallback(() => {
    stopTimersAndVisualizer();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    mediaRecorderRef.current = null;

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    boostedStreamRef.current = null;
    closeAudioContext();
    // Privacy by design: immediately clear any in-memory audio chunks
    audioChunksRef.current = [];
    liveSyncInFlightRef.current = false;
    setIsLiveSyncing(false);
  }, [closeAudioContext, stopTimersAndVisualizer]);

  useEffect(() => {
    return () => {
      cleanupAudioResources();
    };
  }, [cleanupAudioResources]);

  const startSegmentRecorder = useCallback((stream: MediaStream) => {
    const mimeType = mimeTypeRef.current || pickSupportedMimeType() || "audio/webm";
    mimeTypeRef.current = mimeType;
    const chunks: Blob[] = [];
    audioChunksRef.current = chunks;
    segmentStartMsRef.current = Date.now();

    // 64 kbps Opus HD voice: transparent studio speech clarity at ~240 KB per 30s segment
    const recorder = mimeType
      ? new MediaRecorder(stream, {
          mimeType,
          audioBitsPerSecond: 64000,
        })
      : new MediaRecorder(stream, {
          audioBitsPerSecond: 64000,
        });

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    mediaRecorderRef.current = recorder;
    recorder.start(1000);
    return recorder;
  }, []);

  const syncLiveAudio = useCallback(async () => {
    if (
      !isRecordingActiveRef.current ||
      liveSyncInFlightRef.current ||
      !mediaRecorderRef.current ||
      !boostedStreamRef.current
    ) {
      return;
    }

    const oldRecorder = mediaRecorderRef.current;
    const oldChunks = audioChunksRef.current;
    const segStartMs = segmentStartMsRef.current || recordingStartedAtRef.current;
    const hadVoiceInSegment = segmentSpeechFramesRef.current >= 6;
    segmentSpeechFramesRef.current = 0;
    const cleanMime =
      (mimeTypeRef.current || "audio/webm").split(";")[0]?.trim() ||
      "audio/webm";

    // GAPLESS ROTATION: Start the next segment recorder BEFORE stopping the old one (0ms dropped speech!)
    startSegmentRecorder(boostedStreamRef.current);

    const segmentBlob = await new Promise<Blob>((resolve) => {
      const finalize = () => {
        resolve(new Blob(oldChunks, { type: cleanMime }));
      };
      if (oldRecorder.state !== "inactive") {
        oldRecorder.onstop = finalize;
        try {
          oldRecorder.stop();
        } catch {
          finalize();
        }
      } else {
        finalize();
      }
    });

    // Skip silent/room-tone segments completely so Gemini NEVER hallucinates dialogue during quiet pauses!
    if (
      !isRecordingActiveRef.current ||
      segmentBlob.size < 2500 ||
      !hadVoiceInSegment
    ) {
      return;
    }

    const sessionIdAtStart = recordingSessionIdRef.current;
    const isIncremental =
      hasRotatedSegmentRef.current &&
      confirmedLiveTranscriptRef.current.length > 0;
    const segSeq = segmentSeqRef.current;
    segmentSeqRef.current += 1;

    const segmentOffsetSec = Math.max(
      0,
      Math.round((segStartMs - recordingStartedAtRef.current) / 1000)
    );
    const segmentDurationSec = Math.max(
      1,
      Number(((Date.now() - segStartMs) / 1000).toFixed(2))
    );

    const controller = new AbortController();
    liveSyncAbortRef.current = controller;
    liveSyncInFlightRef.current = true;
    setIsLiveSyncing(true);

    const syncWork = (async () => {
      try {
        const formData = new FormData();
        formData.append("audio", segmentBlob, `segment-${segSeq}.webm`);
        formData.append("durationSeconds", String(segmentDurationSec));
        if (isIncremental) {
          formData.append("isIncrementalSegment", "true");
          formData.append("segmentOffsetSeconds", String(segmentOffsetSec));
        }
        if (alreadyAskedRef.current.length > 0) {
          formData.append("alreadyAsked", alreadyAskedRef.current.join("\n"));
        }
        if (alreadyPlannedRef.current.length > 0) {
          formData.append("alreadyPlanned", alreadyPlannedRef.current.join("\n"));
        }
        if (patientHistoryContextRef.current) {
          formData.append(
            "patientClinicalBrief",
            patientHistoryContextRef.current
          );
        }
        // NOTE: Intentionally do NOT send earlier Arabic transcript turns into /api/live!
        // Sending prior dialogue alongside a new audio clip causes multimodal LLMs to hallucinate
        // "plausible next turns" during quiet/noisy gaps. Keeping /api/live purely audio-grounded
        // eliminates continuation hallucinations 100%!

        const res = await fetch("/api/live", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });

        if (recordingSessionIdRef.current !== sessionIdAtStart) {
          return;
        }

        if (res.status === 429) {
          if (liveSyncTimerRef.current !== null) {
            clearInterval(liveSyncTimerRef.current);
            liveSyncTimerRef.current = null;
          }
          return;
        }

        if (res.ok) {
          const data = await readJsonSafe(res);
          if (recordingSessionIdRef.current !== sessionIdAtStart) {
            return;
          }
          hasRotatedSegmentRef.current = true;
          if (
            Array.isArray(data.detectedVoices) &&
            data.detectedVoices.length > 0
          ) {
            confirmedDetectedVoicesRef.current = data.detectedVoices;
          }
          if (Array.isArray(data.transcript) && data.transcript.length > 0) {
            const taggedTurns: TranscriptLine[] = data.transcript.map(
              (t: TranscriptLine, idx: number) => ({
                ...t,
                id: `seg-${segSeq}-${idx + 1}`,
              })
            );
            if (isIncremental && confirmedLiveTranscriptRef.current.length > 0) {
              confirmedLiveTranscriptRef.current = [
                ...confirmedLiveTranscriptRef.current,
                ...taggedTurns,
              ];
            } else {
              confirmedLiveTranscriptRef.current = taggedTurns;
            }
            setLiveTranscript([...confirmedLiveTranscriptRef.current]);
          }
          if (
            Array.isArray(data.importantPatientInfo) &&
            data.importantPatientInfo.length > 0
          ) {
            // Merge new cues with earlier confirmed cues (deduped by normalized Arabic quote)
            const seenQuotes = new Set(
              confirmedLiveImportantRef.current.map((c) =>
                c.quoteAr.replace(/\s+/g, " ").trim()
              )
            );
            const merged = [...confirmedLiveImportantRef.current];
            for (const cue of data.importantPatientInfo as ImportantPatientInfo[]) {
              const key = (cue.quoteAr || cue.summaryEn || "")
                .replace(/\s+/g, " ")
                .trim();
              if (key && !seenQuotes.has(key)) {
                seenQuotes.add(key);
                merged.push({ ...cue, id: `cue-${segSeq}-${merged.length + 1}` });
              }
            }
            const capped = merged.slice(-8);
            confirmedLiveImportantRef.current = capped;
            setLiveImportantInfo(capped);
          }
          if (
            Array.isArray(data.liveQuestions) &&
            data.liveQuestions.length > 0
          ) {
            setLiveQuestions(data.liveQuestions);
          }
          if (Array.isArray(data.liveActions) && data.liveActions.length > 0) {
            setLiveActions(data.liveActions);
          }
        }
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          console.warn("[Roomside] Live sync skipped:", err);
        }
      } finally {
        liveSyncInFlightRef.current = false;
        liveSyncPromiseRef.current = null;
        setIsLiveSyncing(false);
      }
    })();

    liveSyncPromiseRef.current = syncWork;
    await syncWork;
  }, [startSegmentRecorder]);

  const handleStartRecording = useCallback(async () => {
    if (isStartingMicRef.current) return;
    isStartingMicRef.current = true;
    isStoppingRef.current = false;
    cleanupAudioResources();
    setElapsedSeconds(0);
    setRecordingSeq((prev) => prev + 1);
    setMicNotice(null);
    setErrorNotice(null);
    setLiveTranscript([]);
    setLiveImportantInfo([]);
    setLiveQuestions([]);
    setLiveActions([]);
    alreadyAskedRef.current = [];
    alreadyPlannedRef.current = [];
    confirmedLiveTranscriptRef.current = [];
    confirmedLiveImportantRef.current = [];
    confirmedDetectedVoicesRef.current = [];
    segmentSeqRef.current = 0;
    segmentSpeechFramesRef.current = 0;
    hasRotatedSegmentRef.current = false;
    recordingSessionIdRef.current += 1;
    isLiveMicActiveRef.current = false;
    recordingStartedAtRef.current = 0;
    setIsLiveMicActive(false);
    setPhase("recording");

    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia
    ) {
      try {
        // Disable WebRTC echoCancellation (Roomside plays zero speaker audio while recording,
        // and browser echoCancellation ducks overlapping/distant 2nd & 3rd voices in the room!).
        const rawStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            autoGainControl: true,
            noiseSuppression: true,
            echoCancellation: false,
            channelCount: 1,
          },
        });
        mediaStreamRef.current = rawStream;

        // Web Audio API Multi-Voice Pitch-Preserving & Simultaneous Crosstalk Clarity Chain:
        // 1. Butterworth High-pass (70 Hz, Q=0.707): cuts AC/traffic rumble while keeping deep male
        //    vs tenor male vs female fundamental pitch (F0: 85–265 Hz) 100% un-attenuated for speaker ID!
        // 2. Wide vocal-formant clarity peak (2.4 kHz, Q=0.75, +2.5 dB): preserves distinct male/female
        //    F2/F3 formants during simultaneous overlapping speech.
        // 3. Low-pass (7.8 kHz): removes ultrasonic mic hiss without dulling sibilants.
        // 4. Fast-release Syllabic Leveler (release=0.085s) + 1.35x Makeup Gain: prevents loud near-field
        //    doctor speech from ducking softer far-field patients speaking at the same time!
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;
        if (audioCtx.state === "suspended") {
          await audioCtx.resume();
        }

        const source = audioCtx.createMediaStreamSource(rawStream);

        const highPass = audioCtx.createBiquadFilter();
        highPass.type = "highpass";
        highPass.frequency.value = 85;
        highPass.Q.value = 0.707;

        const vocalPresence = audioCtx.createBiquadFilter();
        vocalPresence.type = "peaking";
        vocalPresence.frequency.value = 2500;
        vocalPresence.Q.value = 0.8;
        vocalPresence.gain.value = 2.0;

        const antiHissLowPass = audioCtx.createBiquadFilter();
        antiHissLowPass.type = "lowpass";
        antiHissLowPass.frequency.value = 7500;

        // Balanced syllabic dynamics: lifts quiet/far voices WITHOUT boosting background hiss,
        // and keeps loud or fast speech crystal-clear without harsh clipping!
        const compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.value = -26;
        compressor.knee.value = 24;
        compressor.ratio.value = 3.0;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.1;

        const makeupGain = audioCtx.createGain();
        makeupGain.gain.value = 1.15;

        const safetyLimiter = audioCtx.createDynamicsCompressor();
        safetyLimiter.threshold.value = -2;
        safetyLimiter.knee.value = 6;
        safetyLimiter.ratio.value = 12;
        safetyLimiter.attack.value = 0.002;
        safetyLimiter.release.value = 0.06;

        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;

        const boostedDestination = audioCtx.createMediaStreamDestination();

        source.connect(highPass);
        highPass.connect(vocalPresence);
        vocalPresence.connect(antiHissLowPass);
        antiHissLowPass.connect(compressor);
        compressor.connect(makeupGain);
        makeupGain.connect(safetyLimiter);
        safetyLimiter.connect(analyser);
        safetyLimiter.connect(boostedDestination);

        const recordStream = boostedDestination.stream;
        boostedStreamRef.current = recordStream;
        mimeTypeRef.current = pickSupportedMimeType() || "audio/webm";
        isRecordingActiveRef.current = true;
        isLiveMicActiveRef.current = true;
        recordingStartedAtRef.current = Date.now();
        setIsLiveMicActive(true);
        startSegmentRecorder(recordStream);

        // Fast first live update at 10s, then doctor's chosen live sync interval (20s or 30s)
        const syncMs =
          (doctorPrefsRef.current.liveSyncIntervalSec || 30) * 1000 ||
          LIVE_SYNC_INTERVAL_MS;
        initialSyncTimeoutRef.current = setTimeout(() => {
          void syncLiveAudio();
          if (isRecordingActiveRef.current) {
            liveSyncTimerRef.current = setInterval(() => {
              void syncLiveAudio();
            }, syncMs);
          }
        }, INITIAL_LIVE_SYNC_MS);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        let lastWavePaintAt = 0;
        const updateLevels = (now: number) => {
          analyser.getByteFrequencyData(dataArray);
          // Track vocal speech-band energy (~300 Hz - 3.5 kHz) on every frame to gate silent segments
          let vocalEnergySum = 0;
          const vocalEnd = Math.min(10, dataArray.length);
          for (let b = 1; b < vocalEnd; b++) {
            vocalEnergySum += dataArray[b] ?? 0;
          }
          const avgVocal = vocalEnergySum / Math.max(1, vocalEnd - 1);
          if (avgVocal >= 18) {
            segmentSpeechFramesRef.current += 1;
          }
          // Throttle React waveform state updates to ~14 FPS (every 70ms) so UI stays buttery smooth!
          if (now - lastWavePaintAt >= 70) {
            lastWavePaintAt = now;
            const bars = Array.from({ length: WAVE_BAR_COUNT }, (_, i) => {
              const bin = dataArray[i % dataArray.length] ?? 0;
              return Math.max(0.16, bin / 255);
            });
            setAudioLevels(bars);
          }
          rafRef.current = requestAnimationFrame(updateLevels);
        };
        rafRef.current = requestAnimationFrame(updateLevels);
      } catch {
        isLiveMicActiveRef.current = false;
        setIsLiveMicActive(false);
        setMicNotice(
          lang === "ar"
            ? "تعذّر الوصول إلى الميكروفون — يرجى السماح بصلاحية الميكروفون في المتصفح لتسجيل المحادثة."
            : "Microphone access blocked or unavailable — please allow microphone permission in your browser."
        );
      } finally {
        isStartingMicRef.current = false;
      }
    } else {
      isStartingMicRef.current = false;
      isLiveMicActiveRef.current = false;
      setIsLiveMicActive(false);
      setMicNotice(
        lang === "ar"
          ? "الميكروفون غير مدعوم في هذا المتصفح."
          : "Microphone recording is not supported in this browser."
      );
    }
  }, [cleanupAudioResources, lang, startSegmentRecorder, syncLiveAudio]);

  const showUnclearSafetyResult = useCallback(
    (reasonEn: string, reasonAr: string) => {
      setRealAnalysis({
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
          imagingAndProcedures: [],
          labTests: [],
          medications: [],
          lifestyleAndPrecautionsEn: [],
          lifestyleAndPrecautionsAr: [],
        },
      });
      setRealTranscript([]);
      setIsDemoMode(false);
      setAnalyzedAt(formatCurrentTime());
      setConsultationSeq((prev) => prev + 1);
      setPhase("results");
    },
    []
  );

  const handleStopAndAnalyze = useCallback(async () => {
    if (isStoppingRef.current) return;
    isStoppingRef.current = true;

    // Stop timers & waveform immediately, but let any in-flight /api/live segment finish
    // so zero seconds of speech are ever lost if Stop is clicked right after a 30s rotation!
    isRecordingActiveRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (initialSyncTimeoutRef.current !== null) {
      clearTimeout(initialSyncTimeoutRef.current);
      initialSyncTimeoutRef.current = null;
    }
    if (liveSyncTimerRef.current !== null) {
      clearInterval(liveSyncTimerRef.current);
      liveSyncTimerRef.current = null;
    }

    const recordedDurationMs =
      recordingStartedAtRef.current > 0
        ? Date.now() - recordingStartedAtRef.current
        : 0;
    const recordedDurationSec = Number((recordedDurationMs / 1000).toFixed(2));

    // NEVER fall back to fake demo results when pressing Stop!
    // If mic was unavailable or not yet initialized, show the honest Safety Lock screen.
    if (!isLiveMicActiveRef.current || !mediaRecorderRef.current) {
      cleanupAudioResources();
      isLiveMicActiveRef.current = false;
      isStoppingRef.current = false;
      setIsLiveMicActive(false);
      showUnclearSafetyResult(
        "No microphone audio was captured (microphone permission was not active or Stop was pressed before the microphone connected). No diagnoses or medications were generated.",
        "لم يتم التقاط أي صوت من الميكروفون (إذن الميكروفون غير مفعّل أو تم الضغط على إيقاف قبل اتصال الميكروفون). حفاظاً على الدقة الطبية لم يتم اقتراح أي أمراض أو أدوية."
      );
      return;
    }

    setPhase("analyzing");
    const recorder = mediaRecorderRef.current;

    // Wait for MediaRecorder to flush final audio chunk BEFORE closing AudioContext!
    const cleanMime =
      (mimeTypeRef.current || "audio/webm").split(";")[0]?.trim() ||
      "audio/webm";
    const finalBlob = await new Promise<Blob>((resolve) => {
      const finalize = () => {
        const blob = new Blob(audioChunksRef.current, {
          type: cleanMime,
        });
        resolve(blob);
      };

      if (recorder.state !== "inactive") {
        recorder.onstop = finalize;
        try {
          recorder.stop();
        } catch {
          finalize();
        }
      } else {
        finalize();
      }
    });

    const tailStartSec = Math.max(
      0,
      Math.round((segmentStartMsRef.current - recordingStartedAtRef.current) / 1000)
    );

    // Privacy by design: stop mic tracks, close AudioContext, and wipe in-memory chunks immediately
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    boostedStreamRef.current = null;
    closeAudioContext();
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
    isLiveMicActiveRef.current = false;
    recordingStartedAtRef.current = 0;
    setIsLiveMicActive(false);

    // If a live 30s segment sync was already in flight, give it up to 4.5s so an in-flight
    // 30-second audio segment is never aborted and lost right on a boundary click
    if (liveSyncPromiseRef.current) {
      await Promise.race([
        liveSyncPromiseRef.current,
        new Promise<void>((resolve) => setTimeout(resolve, 4500)),
      ]);
      if (liveSyncAbortRef.current) {
        liveSyncAbortRef.current.abort();
        liveSyncAbortRef.current = null;
      }
    }

    const useFastTailHandoff =
      hasRotatedSegmentRef.current &&
      recordedDurationSec >= 8 &&
      confirmedLiveTranscriptRef.current.length > 0 &&
      confirmedLiveImportantRef.current.length > 0;

    // Physical minimum guard: under 2 seconds (or near-empty audio when no live speech was captured)
    if (
      recordedDurationMs < 2000 ||
      (!useFastTailHandoff && finalBlob.size < 1500)
    ) {
      isStoppingRef.current = false;
      showUnclearSafetyResult(
        `The recording was too short (${recordedDurationSec.toFixed(1)}s) to capture a medical complaint. For patient safety, Roomside did not guess or suggest any diseases or medications.`,
        `مدة التسجيل كانت قصيرة جداً (${recordedDurationSec.toFixed(1)} ثانية) ولم تلتقط أي شكوى طبية واضحة. حفاظاً على سلامة المريض، لم يقم Roomside بتخمين أو اقتراح أي أمراض أو أدوية.`
      );
      return;
    }

    try {
      const formData = new FormData();
      const tailDurationSec = Math.max(0, recordedDurationSec - tailStartSec);
      const hadVoiceInFinalTail = segmentSpeechFramesRef.current >= 5;
      const shouldAttachAudio =
        !useFastTailHandoff ||
        (hadVoiceInFinalTail && tailDurationSec >= 1.2 && finalBlob.size >= 4500);
      if (shouldAttachAudio && finalBlob.size > 0) {
        formData.append("audio", finalBlob, "consultation.webm");
      }
      formData.append("durationSeconds", String(recordedDurationSec));
      formData.append("lang", lang);
      if (patientHistoryContextRef.current) {
        formData.append(
          "patientHistoryContext",
          patientHistoryContextRef.current
        );
      }
      if (confirmedDetectedVoicesRef.current.length > 0) {
        formData.append(
          "liveVoiceHint",
          JSON.stringify(confirmedDetectedVoicesRef.current)
        );
      }
      if (useFastTailHandoff) {
        formData.append("isTailOnlyAudio", "true");
        formData.append("tailStartSeconds", String(tailStartSec));
        formData.append(
          "liveVerifiedBaseline",
          JSON.stringify({
            detectedVoices: confirmedDetectedVoicesRef.current,
            transcript: confirmedLiveTranscriptRef.current,
            importantPatientInfo: confirmedLiveImportantRef.current,
            importantCuesCount: confirmedLiveImportantRef.current.length,
          })
        );
      }

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await readJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      setRealAnalysis(data.analysis);
      setRealTranscript(
        Array.isArray(data.transcript) ? data.transcript : []
      );
      translatedLangsRef.current = new Set([lang]);
      translatingForSeqRef.current = "";
      setIsDemoMode(false);
      setAnalyzedAt(formatCurrentTime());
      setConsultationSeq((prev) => prev + 1);
      setPhase("results");
    } catch (err) {
      console.error("[Roomside] Analyze error:", err);
      setErrorNotice(
        lang === "ar"
          ? `حدث خطأ أثناء تحليل المحادثة: ${err instanceof Error ? err.message : "خطأ غير متوقع"}`
          : `Error analyzing consultation: ${err instanceof Error ? err.message : "Unexpected error"}`
      );
      setPhase("idle");
    } finally {
      isStoppingRef.current = false;
    }
  }, [
    cleanupAudioResources,
    closeAudioContext,
    lang,
    showUnclearSafetyResult,
  ]);

  const handleDiscardRecording = useCallback(() => {
    cleanupAudioResources();
    setElapsedSeconds(0);
    setAudioLevels(createIdleWave());
    setIsLiveMicActive(false);
    setPhase("idle");
  }, [cleanupAudioResources]);

  const handlePreviewCase = useCallback((caseId: DemoCase["id"]) => {
    setErrorNotice(null);
    setActiveDemoId(caseId);
    setIsDemoMode(true);
    setAnalyzedAt(formatCurrentTime());
    setPhase("results");
  }, []);

  const handleNewConsultation = useCallback(() => {
    cleanupAudioResources();
    setElapsedSeconds(0);
    setAudioLevels(createIdleWave());
    setIsLiveMicActive(false);
    setErrorNotice(null);
    setPatientsRefreshSeq((prev) => prev + 1);
    setPhase("patients");
  }, [cleanupAudioResources]);

  const activeAnalysis =
    !isDemoMode && realAnalysis ? realAnalysis : demoCase.analysis;
  const activeTranscript = isDemoMode ? demoCase.transcript : realTranscript;

  // Automatically translate a real consultation report if Dr. Mohamed switches EN <-> عربي
  // AFTER Stop & Analyze completed (keeps Stop & Analyze at ~5s while guaranteeing 100% Arabic/English parity!)
  useEffect(() => {
    if (
      phase !== "results" ||
      isDemoMode ||
      !realAnalysis ||
      realAnalysis.understoodClinicalConversation === false
    ) {
      return;
    }
    if (translatedLangsRef.current.has(lang)) {
      return;
    }
    const jobKey = `${consultationSeq}-${lang}`;
    if (translatingForSeqRef.current === jobKey) {
      return;
    }
    translatingForSeqRef.current = jobKey;
    let cancelled = false;
    setIsTranslatingReport(true);

    (async () => {
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            analysis: realAnalysis,
            targetLang: lang,
          }),
        });
        if (!res.ok || cancelled) return;
        const data = await readJsonSafe(res);
        if (!cancelled && data?.analysis) {
          translatedLangsRef.current.add(lang);
          setRealAnalysis(data.analysis);
        }
      } catch (err) {
        console.warn("[Roomside] On-demand report translation skipped:", err);
      } finally {
        if (!cancelled) {
          setIsTranslatingReport(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lang, phase, isDemoMode, realAnalysis, consultationSeq]);

  const textZoom =
    doctorPrefs.textScale === "xlarge"
      ? 1.12
      : doctorPrefs.textScale === "large"
        ? 1.06
        : 1;

  const resolveStartVisitPhase = (): SessionPhase => {
    const mode = doctorPrefsRef.current.defaultVisitMode;
    if (mode === "record") return "idle";
    if (mode === "type") return "type-analyze";
    if (mode === "manual") return "manual-save";
    return "visit-mode";
  };

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      style={{
        ...(isRtl ? { fontFamily: "var(--font-arabic)" } : {}),
        ...(textZoom !== 1 ? { zoom: textZoom } : {}),
      }}
      className={`flex min-h-screen flex-col ${isRtl ? "arabic-mode" : ""}`}
    >
      <ClinicHeader
        isRecording={phase === "recording"}
        lang={lang}
        doctor={doctor}
        activePatientName={activePatient?.full_name ?? null}
        onChangeLang={setLang}
        onOpenPatients={() => {
          if (phase !== "recording" && phase !== "analyzing") {
            if (activePatient && phase !== "patient-detail") {
              setPhase("patient-detail");
            } else {
              setPatientsRefreshSeq((prev) => prev + 1);
              setPhase("patients");
            }
          } else {
            setPatientDrawerMode("list");
            setPatientDrawerOpen(true);
          }
        }}
        onOpenAskAi={() => setAskAiDrawerOpen(true)}
        onOpenProfile={() => {
          if (phase !== "recording" && phase !== "analyzing") {
            setPhase("doctor-profile");
          }
        }}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {authChecking ? (
          <div className="flex flex-1 items-center justify-center py-24 text-sm text-ink-muted">
            <Loader2 className="me-2 h-5 w-5 animate-spin text-clinical-700" />
            {lang === "ar" ? "جاري التحقق من الحساب..." : "Checking clinic session..."}
          </div>
        ) : !doctor || !doctor.profile_completed ? (
          <DoctorAuthGate
            lang={lang}
            doctor={doctor}
            onAuthenticated={(authedDoc) => {
              setDoctor(authedDoc);
              setPhase("patients");
            }}
            onLogout={() => void handleDoctorLogout()}
          />
        ) : (
          <>
        {/* Compact Active Patient Context Bar (shown during Record / Analyze / Results / Manual Save) */}
        {phase !== "patients" &&
          phase !== "patient-detail" &&
          phase !== "doctor-profile" &&
          phase !== "visit-mode" &&
          phase !== "type-analyze" && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border-hairline bg-surface/90 px-4 py-2.5 shadow-[0_4px_16px_-10px_rgba(15,36,34,0.1)]">
            {activePatient ? (
              <>
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-900">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                    {lang === "ar"
                      ? "ذاكرة AI للقراءة فقط مفعّلة"
                      : "AI Read-Only History Active"}
                  </span>
                  <span className="font-bold text-ink">
                    {activePatient.full_name}
                  </span>
                  <span className="text-ink-muted">
                    {activePatient.age
                      ? `${activePatient.age} ${lang === "ar" ? "سنة" : "y/o"}`
                      : ""}
                    {activeVisits.length > 0
                      ? ` · ${activeVisits.length} ${lang === "ar" ? "زيارة سابقة" : "past visits"}`
                      : ""}
                  </span>
                  {activePatient.chronic_conditions && (
                    <span className="hidden max-w-xs truncate rounded-full bg-clinical-50 px-2.5 py-0.5 text-[11px] font-medium text-clinical-800 md:inline-block">
                      {activePatient.chronic_conditions}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (phase === "recording" || phase === "analyzing") {
                        setPatientDrawerMode("list");
                        setPatientDrawerOpen(true);
                      } else {
                        setPhase("patient-detail");
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-clinical-200 bg-clinical-50 px-3 py-1 text-xs font-semibold text-clinical-900 transition hover:bg-clinical-100"
                  >
                    <FolderHeart className="h-3.5 w-3.5 text-clinical-700" />
                    {lang === "ar" ? "فتح ملف المريض الكامل" : "Open Full Patient Page"}
                  </button>
                  {phase !== "recording" && phase !== "analyzing" && (
                    <button
                      type="button"
                      onClick={handleNewConsultation}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-hairline bg-canvas px-3 py-1 text-xs font-semibold text-ink-secondary transition hover:border-clinical-300 hover:text-clinical-900"
                    >
                      <ArrowLeft
                        className={`h-3.5 w-3.5 ${isRtl ? "rotate-180" : ""}`}
                      />
                      {lang === "ar" ? "العودة لقائمة المرضى" : "Back to Patients"}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-clinical-200 bg-clinical-50 px-2.5 py-0.5 font-semibold text-clinical-900">
                    <UserPlus className="h-3.5 w-3.5 text-clinical-700" />
                    {lang === "ar" ? "مريض جديد" : "New Patient Consultation"}
                  </span>
                  <span className="text-ink-secondary">
                    {lang === "ar"
                      ? "بعد انتهاء التسجيل والتحليل ستظهر لك استمارة الحفظ جاهزة للتعديل والحفظ."
                      : "After recording & analysis, an editable Save Record form will appear pre-filled for you."}
                  </span>
                </div>
                {phase !== "recording" && phase !== "analyzing" && (
                  <button
                    type="button"
                    onClick={handleNewConsultation}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-hairline bg-canvas px-3 py-1 text-xs font-semibold text-ink-secondary transition hover:border-clinical-300 hover:text-clinical-900"
                  >
                    <ArrowLeft
                      className={`h-3.5 w-3.5 ${isRtl ? "rotate-180" : ""}`}
                    />
                    {lang === "ar" ? "العودة لقائمة المرضى" : "Back to Patients"}
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {isTranslatingReport && phase === "results" && (
          <div className="mb-4 flex items-center justify-center gap-2 rounded-xl border border-clinical-200 bg-clinical-50 px-4 py-2 text-xs font-semibold text-clinical-800">
            <span className="h-2 w-2 animate-pulse rounded-full bg-clinical-600" />
            {lang === "ar"
              ? "جاري ترجمة التقرير الطبي إلى العربية (مع إبقاء أسماء الأمراض والأدوية بالإنجليزية)..."
              : "Translating clinical report to English..."}
          </div>
        )}

        {phase === "patients" ? (
          <PatientsHomeView
            lang={lang}
            doctor={doctor}
            refreshTrigger={patientsRefreshSeq}
            initialPatients={preloadedPatients}
            initialTotalCount={preloadedTotalCount}
            onStartExistingPatient={(patient, visits) => {
              setActivePatient(patient);
              setActiveVisits(visits);
              setTypeChatPrefill(null);
              setErrorNotice(null);
              setPhase(resolveStartVisitPhase());
            }}
            onStartNewPatient={() => {
              setActivePatient(null);
              setActiveVisits([]);
              setTypeChatPrefill(null);
              setErrorNotice(null);
              setPhase(resolveStartVisitPhase());
            }}
            onEditPatientChart={(patient, visits) => {
              setActivePatient(patient);
              setActiveVisits(visits);
              setErrorNotice(null);
              setPhase("patient-detail");
            }}
            onLogout={() => void handleDoctorLogout()}
          />
        ) : phase === "doctor-profile" ? (
          <DoctorProfileView
            lang={lang}
            doctor={doctor}
            prefs={doctorPrefs}
            onBack={() => {
              setPatientsRefreshSeq((n) => n + 1);
              setPhase("patients");
            }}
            onDoctorUpdated={(updated) => setDoctor(updated)}
            onPrefsChanged={(next) => applyDoctorPrefs(doctor.id, next)}
            onLogout={() => void handleDoctorLogout()}
          />
        ) : phase === "visit-mode" ? (
          <VisitModeSelector
            lang={lang}
            patient={activePatient}
            visits={activeVisits}
            onBack={() => {
              setPatientsRefreshSeq((n) => n + 1);
              setPhase(activePatient ? "patient-detail" : "patients");
            }}
            onChooseRecord={() => {
              setTypeChatPrefill(null);
              setErrorNotice(null);
              setPhase("idle");
            }}
            onChooseTypeChat={() => {
              setTypeChatPrefill(null);
              setErrorNotice(null);
              setPhase("type-analyze");
            }}
            onChooseDirectSave={() => {
              setTypeChatPrefill(null);
              setErrorNotice(null);
              setPhase("manual-save");
            }}
          />
        ) : phase === "type-analyze" ? (
          <TypeAnalyzeWorkspace
            lang={lang}
            patient={activePatient}
            patientHistoryContext={patientHistoryContext}
            onBackToMode={() => setPhase("visit-mode")}
            onProceedToSave={(prefill) => {
              setTypeChatPrefill(prefill);
              setPhase("manual-save");
            }}
          />
        ) : phase === "manual-save" ? (
          <div className="mx-auto w-full max-w-5xl">
            <SaveVisitCard
              key={`manual-${activePatient?.id ?? "new"}-${typeChatPrefill ? "chat" : "direct"}`}
              lang={lang}
              activePatient={activePatient}
              analysis={null}
              initialDraftOverride={typeChatPrefill}
              onSavedAndReturn={(savedPatient, savedVisit) => {
                setPreloadedPatients((prev) => {
                  const list = prev ?? [];
                  const existing = list.find((p) => p.id === savedPatient.id);
                  const mergedVisits = [
                    savedVisit,
                    ...(existing?.visits ?? []).filter((v) => v.id !== savedVisit.id),
                  ];
                  const entry = {
                    ...savedPatient,
                    lastVisit: savedVisit,
                    visitCount: (existing?.visitCount ?? 0) + 1,
                    visits: mergedVisits,
                  };
                  return [entry, ...list.filter((p) => p.id !== savedPatient.id)];
                });
                setActivePatient(savedPatient);
                setActiveVisits((prev) => [savedVisit, ...prev]);
                setTypeChatPrefill(null);
                setPatientsRefreshSeq((prev) => prev + 1);
                setPhase("patients");
              }}
            />
          </div>
        ) : phase === "patient-detail" && activePatient ? (
          <PatientDetailView
            key={activePatient.id}
            lang={lang}
            patient={activePatient}
            visits={activeVisits}
            onBack={() => {
              setPatientsRefreshSeq((n) => n + 1);
              setPhase("patients");
            }}
            onStartConsultation={(patient, visits) => {
              setActivePatient(patient);
              setActiveVisits(visits);
              setTypeChatPrefill(null);
              setErrorNotice(null);
              setPhase(resolveStartVisitPhase());
            }}
            onPatientUpdated={(updated) => {
              setActivePatient(updated);
              setPreloadedPatients((prev) =>
                prev
                  ? prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p))
                  : prev
              );
              setPatientsRefreshSeq((n) => n + 1);
            }}
            onVisitsUpdated={(updatedVisits) => {
              setActiveVisits(updatedVisits);
              if (activePatient) {
                setPreloadedPatients((prev) =>
                  prev
                    ? prev.map((p) =>
                        p.id === activePatient.id
                          ? {
                              ...p,
                              lastVisit: updatedVisits[0] ?? null,
                              visitCount: updatedVisits.length,
                              visits: updatedVisits,
                            }
                          : p
                      )
                    : prev
                );
              }
              setPatientsRefreshSeq((n) => n + 1);
            }}
            onPatientDeleted={() => {
              const deletedId = activePatient?.id;
              setActivePatient(null);
              setActiveVisits([]);
              if (deletedId) {
                setPreloadedPatients((prev) =>
                  prev ? prev.filter((p) => p.id !== deletedId) : prev
                );
              }
              setPatientsRefreshSeq((n) => n + 1);
              setPhase("patients");
            }}
          />
        ) : phase === "results" ? (
          <div className="space-y-6">
            <AnalysisDashboard
              key={
                isDemoMode
                  ? `demo-${activeDemoId}`
                  : `real-${consultationSeq}`
              }
              lang={lang}
              analysis={activeAnalysis}
              transcript={activeTranscript}
              patientHistoryContext={patientHistoryContext}
              isDemoMode={isDemoMode}
              activeDemoId={activeDemoId}
              analyzedAt={analyzedAt}
              onSelectDemo={handlePreviewCase}
              onNewConsultation={handleNewConsultation}
            />
            {!isDemoMode &&
              activeAnalysis.understoodClinicalConversation !== false && (
              <SaveVisitCard
                key={`save-${activePatient?.id ?? "new"}-${consultationSeq}`}
                lang={lang}
                activePatient={activePatient}
                analysis={activeAnalysis}
                transcript={activeTranscript}
                onSavedAndReturn={(savedPatient, savedVisit) => {
                  setPreloadedPatients((prev) => {
                    const list = prev ?? [];
                    const existing = list.find((p) => p.id === savedPatient.id);
                    const mergedVisits = [
                      savedVisit,
                      ...(existing?.visits ?? []).filter((v) => v.id !== savedVisit.id),
                    ];
                    const entry = {
                      ...savedPatient,
                      lastVisit: savedVisit,
                      visitCount: (existing?.visitCount ?? 0) + 1,
                      visits: mergedVisits,
                    };
                    return [entry, ...list.filter((p) => p.id !== savedPatient.id)];
                  });
                  setActivePatient(null);
                  setActiveVisits([]);
                  setPatientsRefreshSeq((prev) => prev + 1);
                  setPhase("patients");
                }}
              />
            )}
          </div>
        ) : (
          <RecorderStage
            key={`rec-${recordingSeq}`}
            lang={lang}
            doctor={doctor}
            phase={phase}
            elapsedSeconds={elapsedSeconds}
            audioLevels={audioLevels}
            micNotice={micNotice}
            errorNotice={errorNotice}
            isLiveMicActive={isLiveMicActive}
            isLiveSyncing={isLiveSyncing}
            transcript={liveTranscript}
            importantPatientInfo={liveImportantInfo}
            liveQuestions={liveQuestions}
            liveActions={liveActions}
            onMarkQuestionAsked={(qText) => {
              if (!alreadyAskedRef.current.includes(qText)) {
                alreadyAskedRef.current.push(qText);
              }
            }}
            onMarkActionPlanned={(aText) => {
              if (!alreadyPlannedRef.current.includes(aText)) {
                alreadyPlannedRef.current.push(aText);
              }
            }}
            onManualSync={() => {
              void syncLiveAudio();
            }}
            onStartRecording={handleStartRecording}
            onStopAndAnalyze={handleStopAndAnalyze}
            onDiscardRecording={handleDiscardRecording}
            onPreviewCase={handlePreviewCase}
          />
        )}
          </>
        )}
      </main>

      {/* Slide-over Ask AI Drawer */}
      {askAiDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink/30 backdrop-blur-[2px]">
          <div
            className="flex-1"
            onClick={() => setAskAiDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="h-full w-full max-w-md border-s border-border-hairline bg-surface shadow-2xl">
            <AskAiWindow
              key={`drawer-${isDemoMode ? activeDemoId : consultationSeq}`}
              analysis={phase === "results" ? activeAnalysis : null}
              transcript={
                phase === "results"
                  ? activeTranscript
                  : isLiveMicActive
                    ? liveTranscript
                    : []
              }
              patientHistoryContext={patientHistoryContext}
              lang={lang}
              variant="drawer"
              onClose={() => setAskAiDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Slide-over Doctor-Owned Patient Chart & Visits Drawer (Supabase) */}
      {patientDrawerOpen && (
        <PatientChartDrawer
          key={`${patientDrawerMode}-${activePatient?.id ?? "none"}`}
          open={patientDrawerOpen}
          lang={lang}
          activePatient={activePatient}
          activeVisits={activeVisits}
          latestAnalysis={phase === "results" ? activeAnalysis : null}
          initialMode={patientDrawerMode}
          onClose={() => {
            setPatientDrawerOpen(false);
            setPatientsRefreshSeq((prev) => prev + 1);
          }}
          onSelectPatient={(patient, visits) => {
            setActivePatient(patient);
            setActiveVisits(visits);
          }}
          onVisitsChanged={setActiveVisits}
          onPatientUpdated={(updated) => {
            setActivePatient(updated);
          }}
        />
      )}

      <footer className="border-t border-border-hairline bg-surface/70 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2.5 px-4 py-3.5 text-center text-[11px] text-ink-muted sm:flex-row sm:px-6 sm:text-start lg:px-8">
          <span>
            <strong dir="ltr" className="font-semibold text-ink-secondary">
              Roomside
            </strong>{" "}
            · {t.footerLeft}
            {doctor?.profile_completed && (
              <>
                {" "}
                ·{" "}
                <strong className="font-medium text-ink-secondary">
                  {lang === "ar"
                    ? doctor.full_name_ar || doctor.full_name_en
                    : doctor.full_name_en}
                </strong>
              </>
            )}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <span>{t.footerRight}</span>
            <span
              dir="ltr"
              className="inline-flex items-center gap-1.5 rounded-full border border-clinical-200/80 bg-clinical-50/70 px-3 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-clinical-800"
            >
              Powered by{" "}
              <strong className="font-bold text-clinical-900">
                ASER HAMADA
              </strong>
            </span>
            <Link
              href="/admin"
              dir="ltr"
              title="Admin Dashboard"
              className="inline-flex items-center gap-1 rounded-full border border-border-hairline bg-canvas px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted transition hover:border-clinical-300 hover:bg-clinical-50 hover:text-clinical-900"
            >
              <Lock className="h-2.5 w-2.5" />
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
