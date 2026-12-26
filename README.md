# Roomside — Ambient Clinical Decision-Support Copilot & Clinic EMR

> **Live Production App:** [https://roomside.vercel.app](https://roomside.vercel.app)  
> **Judge Demo Login:** Username `genhacks` · Password `genhacks` *(multi-device enabled · 5 pre-seeded English patients)*  
> **Powered by ASER HAMADA**

> [!IMPORTANT]
> **Timeline & Originality Note:** **Roomside** (the full web application, AI clinical pipeline, PostgreSQL architecture, and Node.js migration script) was built entirely from scratch in **December 2026** (after the November 1 cutoff). The **47,309 patients and 92,430 visits** represent 12 years of a real clinic's legacy Microsoft Word documents that I migrated into Roomside using a custom parser built during this hackathon.

**Roomside** is a closed-access, multi-doctor **Ambient Clinical Decision-Support Copilot & Electronic Medical Record (EMR)** platform built for modern clinics in Egypt. It listens to live Egyptian Arabic doctor–patient consultations (or clinical chat), separates Doctor vs. Patient voices, produces evidence-backed differential diagnoses and Egyptian-pharmacy management plans in **~3–5 seconds**, and helps doctors fill a complete **3-page clinic sheet with 46 structured laboratory fields** — while keeping the AI strictly **read-only** on patient records.

---

## Why Roomside?

Clinics in Egypt face four daily bottlenecks:
1. **Heavy documentation overhead** — doctors spend valuable consultation time copying vitals, ultrasound/echo findings, and dozens of lab values into Word files or paper charts.
2. **Messy, fast Egyptian Arabic dialogue** — patients frequently mix dialects, jump between complaints, or present with non-GI / psychosomatic autonomic symptoms (e.g., headache, stomach ache, hot/cold flashes, sweating, and fear of dying) inside internal medicine and GI clinics.
3. **Fragmented patient history** — legacy Word-file archives make searching tens of thousands of patients slow and prevent clinical AI tools from seeing longitudinal lab trends.
4. **Drug safety & local formulary gaps** — generic AI chatbots suggest drugs unavailable in Egypt or miss critical interactions (such as `Omeprazole` + `Clopidogrel` CYP2C19 inhibition, pregnancy, or CKD contraindications).

Roomside solves all four in one fast, bilingual (**English / Arabic RTL**) clinical workspace.

---

## Core Features

### 1. Three Flexible Visit Workflows
Every time a doctor opens a new or returning patient, they choose the mode that fits the visit:
- **Record & Analyze (Ambient Voice AI):**
  - Captures live Egyptian Arabic consultations with **Doctor vs. Patient voice diarization**.
  - **100% audio-pure transcription** with a `0ms` PCM WAV digital-silence guard to prevent hallucinations on silent or noisy clips.
  - Highlights live **Marked Patient Cues**, **Alarm Flags**, and **Suggested Questions / Actions** while recording.
  - On stop, runs **Fast Tail Handoff** analysis in **~3–5 seconds**, returning the **Top 5 Expected Diseases** with confidence scores, clinical reasoning, workup, and Egyptian-pharmacy medications, plus background auto-extraction of spoken vitals, imaging, and lab results into the Save Visit sheet.
- **Type & Analyze (AI Clinical Consultation Chat):**
  - Senior colleague AI chat (`~2–3s`) with full read-only longitudinal patient history awareness.
  - Returns structured **Clinical Cards** (guideline basis, imaging/procedures, labs, Egyptian-pharmacy medications, and clinical pearls) + 3 smart follow-up prompts.
  - 1-click **"Fill Visit Table & Proceed to Save"** auto-extracts the entire conversation into the patient profile and per-visit sheet.
- **Direct Save Visit (Zero-AI Fast Entry):**
  - Instant manual visit charting when no AI assistance is needed.

### 2. Whole-Patient Multispecialty & Psychosomatic Clinical Intelligence
- Deep mastery in **Gastroenterology & Hepatology** (Cirrhosis, Variceal Bleed, H. pylori, IBD, Microscopic Colitis, Biliary, NAFLD/MASLD) **without forcing GI diagnoses** when a patient's true condition lies in another specialty.
- Explicitly trained on **Egyptian psychosomatic & autonomic panic presentations** (*headache + stomach ache + hot/cold flashes + profuse sweating + fear of dying* → ranks **Panic Disorder** #1 decisively while still ordering safe organic rule-outs: `12-Lead ECG`, `TSH & Free T4`, `Random Blood Glucose`, `CBC`) and never misses life-threatening mimics like **Acute Coronary Syndrome** masquerading as epigastric pain.
- **On-Demand Bilingual Translation (EN ↔ AR):** Translates full 5-disease reports seamlessly while keeping all scientific disease names, drug names, lab tests, imaging, and guideline citations strictly in English.

### 3. Live 5-Source Verified Medical Evidence Engine
Runs **in parallel with Gemini (0ms extra wait)** with a 6-hour cache and in-flight request deduplication across 5 official databases:
1. **NIH PubMed** (peer-reviewed clinical studies & reviews)
2. **Europe PMC** (EASL, ESGE, ECCO, NICE, BMJ, Gut, Lancet guidelines)
3. **NIH StatPearls** (textbook diagnostic criteria & protocols)
4. **U.S. FDA Drug Labels (openFDA)** (official dosing & safety warnings)
5. **NIH MedlinePlus** (clinical reference summaries)

Includes Egyptian Arabic-to-English clinical topic and local brand-name mapping so 100% Arabic consultations still receive live verified citations automatically.

### 4. Complete 3-Page Clinic Sheet & 46-Field Structured `LAST LAB` Panel
Cleanly separated between **Fixed Patient Profile** (entered once) and **Per-Visit Clinical Sheet** (recorded per visit):
- **Fixed Patient Profile (`patients`):** `Name`, `Age`, `Gender`, `Residence`, `Occupation`, `Phone`, `Marital Status`, `Special Habits`, `P.H. (Past History)`, `Allergies`, `General Notes`.
- **Per-Visit Sheet (`visits`):** `Date`, `MAIN (Complaint)`, `Conclusion`, `Diagnosis`, `BP`, `Temp`, `Weight`, `F/P (Next Visit)`, `Previous Inv`, `AUS`, `ECHO`, `Other Imaging`, `LAB (Summary)`, `Previous TTT`, `TTT (Medications)`, `Req (Requested Investigations)`, `Doctor Notes`.
- **Structured 46-Field `LAST LAB` Panel (`lab_panel JSONB`):** Organized into 6 fast-scan clinical groups:
  - *Liver & Viral Hepatitis:* `HCV Ab`, `HBs Ag`, `HCV PCR`, `HBV PCR`, `ALT`, `AST`, `Alb`, `Bil`, `Direct`, `InDirect`, `INR`, `AP`, `AFP`
  - *CBC & Iron:* `CBC`, `FE`, `TS`, `FERRITIN`
  - *Renal & Electrolytes:* `CR`, `BUN`, `Uric A`, `Alb/Cr Ratio`, `NA`, `K`, `CA`
  - *Diabetes & Thyroid:* `RBS`, `FBS`, `PPBS`, `HBA1C`, `TSH`, `Free T4`, `Free T3`
  - *Lipids & Tumor Markers:* `Choles`, `TG`, `LDL`, `HDL`, `CA19.9`, `CEA`
  - *GI / Stool / Urine, Autoimmune & ECG:* `HP Stool Ag`, `AntiBil Ab`, `Stool A`, `Urine A`, `ESR`, `CRP`, `ANA`, `RF`, `ECG`

### 5. Sub-Millisecond Smart Arabic Search at 47,000+ Patient Scale
- Built with a PostgreSQL immutable `normalize_arabic_search()` function, a generated `search_text` column, and unified **GIN `pg_trgm` + prefix B-tree indexes**.
- Automatically normalizes **`أ / إ / آ / ا`**, **`ة / ه`**, **`ى / ي`**, and Arabic diacritics — and supports **multi-word smart search** (skipping middle names or combining name + city).
- **Verified `< 1 ms` (`0.818 ms`) PostgreSQL query time** across 47,300+ real patient records, paired with a prominent top search bar, **1-click `أ – ي` Arabic alphabet quick-jump tabs**, and 50-per-page server-side pagination.

### 6. Closed-Access Multi-Doctor Security & Executive Admin Dashboard (`/admin`)
- **Strict Tenant Isolation:** Every patient, visit, and AI call is scoped to `doctor_id` with PostgreSQL **Row Level Security (RLS)** enabled and `REVOKE ALL` from `anon`/`authenticated`.
- **Signed `HttpOnly` Secure Cookies** (HMAC-SHA256) + `scrypt` salted password hashing + constant-time comparisons.
- **Optional Single-Device Lock:** Configurable via `ENFORCE_SINGLE_DEVICE_LOCK` (`true`/`false`), with permanent multi-device exemption for demo/judge accounts (`@genhacks`).
- **Owner Admin Dashboard (`/admin`):**
  - **Today / 7-Day / 30-Day / All-Time** token consumption and estimated **USD + EGP** spend cards
  - Top AI Consumers leaderboard, Usage by AI Feature (`live`, `analyze`, `ask`, `translate`), and 14-day bar chart
  - Per-doctor exact patient/visit counts (`get_doctor_record_counts()` SQL RPC), active calendar days, day-by-day logs, and instant controls (**Create Doctor**, **Reset Device**, **Reset Password**, **Suspend / Activate**, **Delete Cascade**).
- **Doctor Profile & Preferences:** Doctors manage their own EN/AR name, specialty, clinic name, avatar photo, default language, default visit mode, text size, and live sync interval (`20s`/`30s`).

---

## Clinical Safety & Guardrails

- **Doctor-Only Database Writes:** The AI has strictly **read-only** access to patient history; only the doctor can review, edit, and save charts.
- **Egyptian Formulary & Contraindication Guards:** Suggests real Egyptian-pharmacy medications with local brand names, blocks withdrawn drugs (`Ranitidine`, `Cisapride`), and enforces safety checks for **CYP2C19 (`Clopidogrel` + `Omeprazole` → `Pantoprazole`)**, **pregnancy**, **CKD**, and **beta-blocker asthma/bradycardia** contraindications.
- **Zero-Retention Audio Privacy:** Consultation audio is processed strictly in temporary server memory and never written to disk or stored in the database.

---

## System Architecture

```mermaid
flowchart LR
  UI["Next.js 16 React 19 UI\n(EN / AR RTL)"] --> API["Next.js App Router APIs\n(Vercel fra1 · 60s maxDuration)"]
  API --> AUTH["HMAC-SHA256 Auth\n& Tenant Guard"]
  API --> DB["Supabase PostgreSQL\n(RLS + pg_trgm GIN + JSONB)"]
  API --> AI["Google GenAI SDK\n(Flash-Lite Fast Routing + Failover)"]
  API --> MED["5-Source Medical Evidence\n(PubMed · Europe PMC · StatPearls · FDA · MedlinePlus)"]
  API -. "after() 0ms telemetry" .-> DB
```

### API Routes Overview

| Endpoint | Purpose |
| --- | --- |
| `POST /api/auth/login` · `POST /api/auth/logout` · `GET/PATCH /api/auth/me` | Doctor authentication, single-trip profile + page-1 preload, profile updates |
| `GET/POST /api/patients` · `PATCH/DELETE /api/patients/[id]` | Paginated smart Arabic search (`?q=&letter=&page=`), fixed patient profile CRUD |
| `GET/POST /api/patients/[id]/visits` · `PATCH/DELETE /api/visits/[id]` | Per-visit clinical sheet & 46-field `lab_panel` JSONB CRUD |
| `POST /api/live` | Audio-pure Egyptian Arabic live transcription, diarization & cues |
| `POST /api/analyze` | Deep 5-disease clinical analysis + parallel 5-source medical citations |
| `POST /api/ask` | Senior Assistant Doctor chat (`Type & Analyze`) + Clinical Cards |
| `POST /api/extract-visit` | AI chat/transcript-to-sheet extractor (Page 1 + 46-field `LAST LAB`) |
| `POST /api/translate` | On-demand full clinical report translation (EN ↔ AR) |
| `POST/DELETE /api/admin/auth` · `GET /api/admin/overview` · `POST/PATCH/DELETE /api/admin/doctors` | Owner dashboard authentication, token/cost telemetry & doctor management |

---

## Tech Stack

- **Frontend:** Next.js `16.5.1` (App Router, Turbopack), React `19`, TypeScript `5`, Tailwind CSS `4`, `lucide-react`
- **AI:** `@google/genai` (`gemini-3.1-flash-lite` primary with `thinkingBudget: 0` + instant failover to `gemini-3.5-flash-lite` & `gemini-3.5-flash`)
- **Database:** Supabase PostgreSQL (`@supabase/supabase-js` server-only admin client)
- **Hosting:** Vercel (`fra1` Frankfurt region, `maxDuration: 60`, `after()` background telemetry)

---

## Local Setup & Deployment

### 1. Clone & Install
```bash
git clone https://github.com/aserhamadaweb-cpu/roomside.git
cd roomside
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

Required variables:
- `GEMINI_API_KEY` — Google AI Studio API key
- `GEMINI_TIER` — `free` (default) or `paid`
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable key
- `SUPABASE_SECRET_KEY` — Supabase service-role secret key (server-side only)
- `SESSION_SECRET` — Long random string for HMAC cookie signing
- `ADMIN_PASSWORD` — Password for `/admin` owner dashboard
- `ENFORCE_SINGLE_DEVICE_LOCK` — Optional (`false` by default; set `true` for strict 1-device locking)

### 3. Initialize Supabase Schema
Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase SQL Editor to create all 5 tables, triggers, RLS policies, and GIN search indexes.

### 4. Seed Demo Data (Optional)
After creating a `genhacks` doctor account in `/admin`, populate 5 realistic 100%-English demo patients (13 visits with full `LAST LAB` panels):
```bash
node scripts/seed-genhacks-demo.mjs
```

### 5. Run Locally or Deploy to Vercel
```bash
npm run dev       # Local development (http://localhost:3000)
npm run build     # Production build check
npm start         # Local production server
```

---

## Project Structure

```text
roomside/
├── src/
│   ├── app/
│   │   ├── page.tsx                  # Main Doctor Clinic Workspace
│   │   ├── admin/page.tsx            # Owner Executive Admin Dashboard
│   │   └── api/                      # Auth, Admin, Patients, Visits & 5 AI Routes
│   ├── components/                   # Modular UI (PatientsHomeView, PatientDetailView,
│   │                                 # RecorderStage, AnalysisDashboard, TypeAnalyzeWorkspace,
│   │                                 # SaveVisitCard, LabPanelEditor, DoctorProfileView, etc.)
│   ├── lib/                          # Auth, Gemini routing, Clinical Prompts, Egyptian Formulary,
│   │                                 # 5-Source Medical Evidence, 46-Field Lab Panel, Supabase
│   ├── data/                         # Bilingual EN/AR UI strings & demo preview cases
│   └── types/                        # Shared TypeScript clinical & EMR interfaces
├── scripts/
│   ├── seed-genhacks-demo.mjs        # Idempotent 5-patient English hackathon demo seeder
│   └── import-word-patients.mjs      # Lossless read-only RTL Word (.docx) clinic archive importer
├── supabase/schema.sql               # Full PostgreSQL schema, indexes & RLS policies
├── vercel.json                       # Vercel fra1 region & 60s API function timeout config
└── .env.example                      # Environment variable template (zero secrets)
```

---

*Built with care for clinicians — **Powered by ASER HAMADA**.*
