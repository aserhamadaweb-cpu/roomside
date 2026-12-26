import { NextResponse } from "next/server";
import { Type, type Schema } from "@google/genai";
import { getAuthenticatedDoctor, logAiUsage } from "@/lib/auth";
import {
  formatFriendlyGeminiError,
  generateJsonWithFallback,
  getGeminiErrorHttpStatus,
  LIVE_LISTENER_MODELS,
} from "@/lib/gemini";
import { ALL_LAB_FIELDS, sanitizeLabPanel } from "@/lib/labPanel";
import type { LanguageMode } from "@/types/clinical";

const LAB_KEY_ENUM = ALL_LAB_FIELDS.map((f) => f.key);

const extractVisitSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    // Fixed Patient Profile fields (only fill if mentioned)
    full_name: { type: Type.STRING },
    address: { type: Type.STRING },
    age: { type: Type.STRING },
    occupation: { type: Type.STRING },
    marital_status: { type: Type.STRING },
    special_habits: { type: Type.STRING },
    past_hx: { type: Type.STRING },
    gender: { type: Type.STRING },
    phone: { type: Type.STRING },
    allergies: { type: Type.STRING },
    // Per-Visit clinical sheet fields (Page 1 + Req)
    chief_complaint: { type: Type.STRING },
    conclusion: { type: Type.STRING },
    blood_pressure: { type: Type.STRING },
    temperature: { type: Type.STRING },
    weight: { type: Type.STRING },
    previous_inv: { type: Type.STRING },
    aus: { type: Type.STRING },
    echo: { type: Type.STRING },
    other_imaging: { type: Type.STRING },
    lab: { type: Type.STRING },
    diagnosis: { type: Type.STRING },
    previous_ttt: { type: Type.STRING },
    prescribed_medications: { type: Type.STRING },
    requested_inv: { type: Type.STRING },
    next_visit: { type: Type.STRING },
    doctor_notes: { type: Type.STRING },
    // Structured LAST LAB panel items (Pages 2 & 3) — emit ONLY tests actually mentioned!
    lab_panel_items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING, enum: LAB_KEY_ENUM },
          value: { type: Type.STRING },
        },
        required: ["key", "value"],
      },
    },
  },
  required: [
    "full_name",
    "address",
    "age",
    "occupation",
    "marital_status",
    "special_habits",
    "past_hx",
    "gender",
    "phone",
    "allergies",
    "chief_complaint",
    "conclusion",
    "blood_pressure",
    "temperature",
    "weight",
    "previous_inv",
    "aus",
    "echo",
    "other_imaging",
    "lab",
    "diagnosis",
    "previous_ttt",
    "prescribed_medications",
    "requested_inv",
    "next_visit",
    "doctor_notes",
    "lab_panel_items",
  ],
};

interface ExtractVisitResult {
  full_name: string;
  address: string;
  age: string;
  occupation: string;
  marital_status: string;
  special_habits: string;
  past_hx: string;
  gender: string;
  phone: string;
  allergies: string;
  chief_complaint: string;
  conclusion: string;
  blood_pressure: string;
  temperature: string;
  weight: string;
  previous_inv: string;
  aus: string;
  echo: string;
  other_imaging: string;
  lab: string;
  diagnosis: string;
  previous_ttt: string;
  prescribed_medications: string;
  requested_inv: string;
  next_visit: string;
  doctor_notes: string;
  lab_panel_items?: Array<{ key: string; value: string }>;
}

export async function POST(request: Request) {
  try {
    const doctor = await getAuthenticatedDoctor();
    if (!doctor) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    let body: {
      messages?: Array<{ role: string; content: string }>;
      lang?: LanguageMode;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (messages.length === 0) {
      return NextResponse.json(
        { error: "No chat messages to extract from." },
        { status: 400 }
      );
    }

    const lang: LanguageMode = body.lang === "ar" ? "ar" : "en";
    const transcriptText = messages
      .slice(-18)
      .map((m) => {
        const speakerLabel =
          m.role === "doctor"
            ? "Doctor"
            : m.role === "patient"
              ? "Patient"
              : "AI Assistant";
        return `${speakerLabel}: ${String(m.content || "").trim()}`;
      })
      .join("\n\n");

    const prompt = `Extract structured clinic chart fields from this medical consultation/chat so the doctor can review and save them cleanly into their Patient Profile & Per-Visit Sheet.

STRICT ZERO-INVENTION RULES:
- ONLY fill a field if it was explicitly stated in the dialogue (or clearly concluded/recommended in the AI's clinical guidance for diagnosis, conclusion, requested_inv, prescribed_medications, next_visit, doctor_notes).
- Leave ANY unmentioned field as an empty string "" and leave lab_panel_items as [] if no specific lab results/ECG were mentioned. NEVER guess or invent name, address, phone, age, BP, temperature, AUS, Echo, or lab numbers!
- For "gender": output strictly "male", "female", or "".
- For "age": digits only (e.g., "52") or "".
- For "marital_status": "Single", "Married", "Divorced", "Widowed", or "".
- Page 1 Clinic Sheet mappings (Egyptian Arabic & English):
  * "chief_complaint" (MAIN): main presenting complaint.
  * "past_hx" (P.H.): past medical/surgical history, chronic diseases (DM, HTN, HCV, cirrhosis, cardiac, etc.).
  * "conclusion": brief 1-sentence clinical conclusion / impression.
  * "diagnosis": primary expected/confirmed diagnosis in English.
  * "previous_inv": prior outside investigations/endoscopies/scans the patient already brought or did before this visit.
  * "aus": Abdominal Ultrasound / Sonar findings ("سونار" / "سونار بطن", e.g., "دهون على الكبد" -> "Fatty liver").
  * "echo": Echocardiography findings ("إيكو" / "موجات صوتية على القلب").
  * "other_imaging": CT, MRI, MRCP, X-Ray, Endoscopy findings ("أشعة مقطعية" / "رنين" / "منظار").
  * "previous_ttt": medications/treatments the patient was ALREADY taking before this visit ("بياخد إيه / العلاج القديم").
  * "prescribed_medications" (TTT): NEW medications prescribed/recommended for this visit (with Egyptian brand names in brackets).
  * "requested_inv" (Req): new labs/imaging/endoscopy REQUESTED to be done next.
  * "next_visit" (F/P): follow-up timing/date (e.g., "After 2 weeks").
  * "blood_pressure", "temperature", "weight": convert Arabic-Indic digits (١٤٠/٩٠ -> 140/90, ٩٢ -> 92 kg).
- Structured LAST LAB panel ("lab_panel_items") — emit {key, value} ONLY for tests with actual reported results (convert Arabic-Indic digits):
  * Liver/Viral: hcv_ab ("فيروس سي"), hbs_ag ("فيروس بي"), hcv_pcr, hbv_pcr, alt, ast ("أنزيمات كبد"), alb ("ألبومين"), bil ("صفرا كلية"), direct ("صفرا مباشر"), indirect ("غير مباشر"), inr ("سيولة"), ap ("فوسفاتاز قلوي"), afp.
  * CBC & Iron: cbc ("صورة دم / هيموجلوبين / صفائح"), fe ("حديد"), ts ("تشبع حديد"), ferritin ("مخزون حديد").
  * Renal/Electrolytes: cr ("كرياتينين"), bun ("يوريا/بولينا"), uric_a ("حمض بوليك/نقرس"), alb_cr_ratio ("زلال بول"), na, k, ca.
  * Diabetes/Thyroid: rbs ("سكر عشوائي"), fbs ("سكر صائم"), ppbs ("سكر فاطر"), hba1c ("تراكمي"), tsh, free_t4, free_t3 ("غدة درقية").
  * Lipids/Markers: choles ("كوليسترول"), tg ("دهون ثلاثية"), ldl, hdl, ca19_9, cea.
  * GI/Autoimmune/ECG: hp_stool_ag ("جرثومة المعدة في البراز"), antibil_ab ("بلهارسيا"), stool_a ("تحليل براز"), urine_a ("تحليل بول"), esr ("سرعة ترسيب"), crp, ana, rf ("روماتويد"), ecg ("رسم قلب").
- Keep all medical/scientific terms, drug names, lab results, imaging findings, and diagnosis in English even if the dialogue is in Arabic. For "doctor_notes", "conclusion", and "chief_complaint", match the doctor's language (${lang === "ar" ? "Arabic with English medical terms" : "English"}).

DIALOGUE / CHAT:
${transcriptText}`;

    const { data, modelUsed, usage } =
      await generateJsonWithFallback<ExtractVisitResult>(
        LIVE_LISTENER_MODELS,
        {
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          config: {
            responseMimeType: "application/json",
            responseSchema: extractVisitSchema,
            temperature: 0.0,
            maxOutputTokens: 2048,
          },
        },
        15000
      );

    logAiUsage(doctor.id, "ask", modelUsed, usage);

    const normalizedGender = String(data.gender ?? "").trim().toLowerCase();
    const cleanAge = String(data.age ?? "").replace(/[^\d]/g, "").slice(0, 3);
    const rawPanelObj: Record<string, string> = {};
    if (Array.isArray(data.lab_panel_items)) {
      for (const item of data.lab_panel_items) {
        if (item && typeof item.key === "string" && typeof item.value === "string") {
          rawPanelObj[item.key] = item.value;
        }
      }
    }
    const lab_panel = sanitizeLabPanel(rawPanelObj);

    const { lab_panel_items: _omit, ...restData } = data;
    void _omit;

    return NextResponse.json({
      draft: {
        ...restData,
        age: cleanAge,
        gender:
          normalizedGender === "male" || normalizedGender === "female"
            ? normalizedGender
            : "",
        lab_panel,
      },
    });
  } catch (err) {
    console.error("[/api/extract-visit] Error:", err);
    return NextResponse.json(
      { error: formatFriendlyGeminiError(err, "en") },
      { status: getGeminiErrorHttpStatus(err) }
    );
  }
}
