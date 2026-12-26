#!/usr/bin/env node
/**
 * Roomside Hackathon Demo Seed Script (@genhacks)
 *
 * Standalone, 100% idempotent Node.js script that populates 5 realistic,
 * 100% English fictional patients with multi-visit histories and structured
 * 46-field LAST LAB JSONB panels strictly for the `@genhacks` doctor account.
 *
 * Safety & Tenant Isolation:
 * - Strictly targets username = "genhacks" in public.doctor_accounts.
 * - Exits with non-zero error if "genhacks" does not exist.
 * - NEVER reads, modifies, or deletes any other doctor's rows.
 * - Deduplicates via (doctor_id, source_file) keys ("demo-genhacks-1".."demo-genhacks-5").
 *
 * Usage:
 *   node scripts/seed-genhacks-demo.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();

const DEMO_PATIENTS = [
  {
    source_file: "demo-genhacks-1",
    patient: {
      full_name: "Ahmed Mahmoud",
      age: 54,
      gender: "male",
      address: "Maadi, Cairo",
      occupation: "Civil Engineer",
      marital_status: "Married",
      special_habits: "Ex-smoker (quit 4 years ago), 2 cups of coffee daily",
      phone: "+20 100 555 0101",
      past_hx:
        "Chronic Hepatitis C (treated with Sofosbuvir/Daclatasvir in 2019, SVR achieved), Compensated Liver Cirrhosis (Child-Pugh Class A), Mild Portal Hypertension",
      chronic_conditions: "Compensated Post-HCV Liver Cirrhosis, Portal Hypertension",
      allergies: "No known drug allergies",
      current_medications: "Carvedilol 6.25 mg PO OD, Ursodeoxycholic Acid 250 mg PO TID",
      surgical_history: "Appendectomy (2004)",
      diagnosis: "Compensated Post-HCV Liver Cirrhosis with Portal Hypertension",
      next_visit: "After 3 months (with repeat AFP & AUS)",
      notes: "Compliant with 6-month HCC surveillance schedule; no history of variceal bleeding or encephalopathy.",
    },
    visits: [
      {
        visit_date: "2026-04-12",
        chief_complaint: "Mild right upper quadrant heaviness and fatigue for 3 weeks",
        conclusion:
          "Compensated Child-Pugh A post-HCV cirrhosis with mild transaminitis and hypersplenism-related thrombocytopenia; no ascites.",
        diagnosis: "Compensated Post-HCV Liver Cirrhosis",
        blood_pressure: "128/82 mmHg",
        temperature: "36.8 C",
        weight: "83 kg",
        previous_inv: "Upper GI Endoscopy (2024): Small Grade I esophageal varices without red wale signs",
        aus: "Coarse shrunken liver with regular borders, no focal hepatic lesions, portal vein 13.5 mm patent, spleen 15.2 cm, no free intraperitoneal fluid",
        echo: "Normal LV systolic function (EF 62%), no pulmonary hypertension",
        other_imaging: "",
        lab: "Mild transaminitis, stable synthetic function, thrombocytopenia (Plt 102k), AFP within normal range",
        lab_panel: {
          hcv_ab: "Positive",
          hbs_ag: "Negative",
          hcv_pcr: "Undetectable (SVR)",
          alt: "74 U/L",
          ast: "86 U/L",
          alb: "3.6 g/dL",
          bil: "1.6 mg/dL",
          direct: "0.7 mg/dL",
          indirect: "0.9 mg/dL",
          inr: "1.22",
          ap: "118 U/L",
          afp: "7.8 ng/mL",
          cbc: "Hb 12.6 / WBC 4.4 / Plt 102",
          cr: "0.95 mg/dL",
          bun: "16 mg/dL",
        },
        previous_ttt: "Propranolol 10 mg [Inderal] PO BID, Silymarin 140 mg PO TID",
        prescribed_medications:
          "Carvedilol 6.25 mg [Dilatrend] PO OD\nUrsodeoxycholic Acid 250 mg [Ursofalk] PO TID\nVitamin D3 5000 IU PO OD",
        requested_inv: "Repeat CBC, LFTs, INR, AFP, and Abdominal Ultrasound in 4 months",
        next_visit: "After 4 months",
        doctor_notes:
          "Switched from Propranolol to Carvedilol for superior portal pressure reduction. Counseled to avoid all NSAIDs and herbal remedies.",
      },
      {
        visit_date: "2026-08-19",
        chief_complaint: "Routine cirrhosis surveillance follow-up; mild ankle puffiness in the evening",
        conclusion:
          "Stable compensated cirrhosis with slight rise in AFP (11.4 ng/mL) and persistent mild thrombocytopenia; warrants close imaging surveillance.",
        diagnosis: "Compensated Post-HCV Liver Cirrhosis with Portal Hypertension",
        blood_pressure: "124/78 mmHg",
        temperature: "36.7 C",
        weight: "84 kg",
        previous_inv: "April 2026 AUS: Coarse liver, no focal lesions, portal vein 13.5 mm",
        aus: "Coarse cirrhotic liver, borderline 1.1 cm hypoechoic area in segment VI, spleen 15.4 cm, minimal pelvic rim of fluid",
        echo: "",
        other_imaging: "Triphasic CT Liver ordered to characterize segment VI finding",
        lab: "ALT/AST improved slightly; Albumin 3.4 g/dL; INR 1.28; AFP 11.4 ng/mL",
        lab_panel: {
          hcv_ab: "Positive",
          hbs_ag: "Negative",
          alt: "68 U/L",
          ast: "79 U/L",
          alb: "3.4 g/dL",
          bil: "1.8 mg/dL",
          direct: "0.8 mg/dL",
          indirect: "1.0 mg/dL",
          inr: "1.28",
          ap: "124 U/L",
          afp: "11.4 ng/mL",
          cbc: "Hb 12.2 / WBC 4.1 / Plt 96",
          cr: "1.0 mg/dL",
          na: "137 mEq/L",
          k: "4.2 mEq/L",
        },
        previous_ttt: "Carvedilol 6.25 mg [Dilatrend] PO OD, Ursodeoxycholic Acid 250 mg [Ursofalk] PO TID",
        prescribed_medications:
          "Carvedilol 6.25 mg [Dilatrend] PO OD\nUrsodeoxycholic Acid 250 mg [Ursofalk] PO TID\nSpironolactone 50 mg [Aldactone] PO OD (for mild pedal edema)",
        requested_inv: "Triphasic CT Liver, repeat AFP, Serum Electrolytes & Creatinine in 4 weeks",
        next_visit: "After 4 weeks with Triphasic CT",
        doctor_notes:
          "Low-salt diet (<2 g/day) reinforced. Patient educated on red-flag symptoms (melena, hematemesis, confusion, worsening abdominal distension).",
      },
      {
        visit_date: "2026-11-28",
        chief_complaint: "Follow-up with Triphasic CT Liver result; feeling well with resolved ankle edema",
        conclusion:
          "Triphasic CT confirms benign regenerative nodule (LI-RADS 2); stable Child-Pugh A cirrhosis on Carvedilol and low-dose Spironolactone.",
        diagnosis: "Compensated Post-HCV Liver Cirrhosis with Benign Regenerative Nodule",
        blood_pressure: "120/76 mmHg",
        temperature: "36.8 C",
        weight: "82 kg",
        previous_inv: "August 2026 AUS: 1.1 cm hypoechoic area in segment VI",
        aus: "Coarse cirrhotic liver, stable splenomegaly 15.2 cm, no ascites",
        echo: "",
        other_imaging: "Triphasic CT Liver (Oct 2026): 1.1 cm regenerative nodule in segment VI (LI-RADS 2), no arterial enhancement or washout, patent portal vein",
        lab: "ALT 58, AST 66, Albumin 3.5, Bilirubin 1.5, INR 1.24, AFP normalized to 8.2 ng/mL",
        lab_panel: {
          hcv_ab: "Positive",
          hbs_ag: "Negative",
          alt: "58 U/L",
          ast: "66 U/L",
          alb: "3.5 g/dL",
          bil: "1.5 mg/dL",
          direct: "0.6 mg/dL",
          indirect: "0.9 mg/dL",
          inr: "1.24",
          afp: "8.2 ng/mL",
          cbc: "Hb 12.5 / WBC 4.3 / Plt 98",
          cr: "0.98 mg/dL",
          na: "138 mEq/L",
          k: "4.3 mEq/L",
        },
        previous_ttt: "Carvedilol 6.25 mg OD, Ursofalk 250 mg TID, Spironolactone 50 mg OD",
        prescribed_medications:
          "Carvedilol 6.25 mg [Dilatrend] PO OD\nUrsodeoxycholic Acid 250 mg [Ursofalk] PO TID\nSpironolactone 25 mg [Aldactone] PO OD",
        requested_inv: "Routine 6-month HCC surveillance (AUS + AFP) and repeat Upper GI Endoscopy in 6 months",
        next_visit: "After 3 months",
        doctor_notes:
          "Reassured patient regarding benign LI-RADS 2 nodule. Maintained strict 6-month surveillance plan.",
      },
    ],
  },
  {
    source_file: "demo-genhacks-2",
    patient: {
      full_name: "Sarah Abdelrahman",
      age: 32,
      gender: "female",
      address: "Heliopolis, Cairo",
      occupation: "Graphic Designer",
      marital_status: "Married",
      special_habits: "Non-smoker, frequent spicy meals and iced coffee on empty stomach",
      phone: "+20 100 555 0102",
      past_hx: "Recurrent epigastric dyspepsia for 2 years, Heavy menstrual bleeding (menorrhagia), History of incomplete H. pylori triple therapy 1 year ago",
      chronic_conditions: "H. pylori Gastritis, Iron-Deficiency Anemia",
      allergies: "Penicillin (maculopapular rash)",
      current_medications: "Esomeprazole 40 mg PO OD (self-medicated)",
      surgical_history: "Cesarean section (2022)",
      diagnosis: "Helicobacter pylori Gastritis & Iron-Deficiency Anemia",
      next_visit: "After 6 weeks (test-of-cure HP Stool Ag off PPI for 2 weeks)",
      notes: "Penicillin allergy documented — avoid Amoxicillin-based regimens; use Bismuth Quadruple Therapy.",
    },
    visits: [
      {
        visit_date: "2026-09-10",
        chief_complaint: "Burning epigastric pain worse on empty stomach, postprandial bloating, fatigue, and hair loss for 2 months",
        conclusion:
          "Active H. pylori gastritis with significant microcytic iron-deficiency anemia (Hb 9.6 g/dL, Ferritin 7 ng/mL) in a penicillin-allergic patient.",
        diagnosis: "Helicobacter pylori Gastritis & Iron-Deficiency Anemia",
        blood_pressure: "110/70 mmHg",
        temperature: "36.9 C",
        weight: "64 kg",
        previous_inv: "Incomplete Clarithromycin triple therapy 1 year ago; no prior endoscopy",
        aus: "Normal liver, gallbladder, biliary tree, pancreas, and spleen; no free fluid",
        echo: "",
        other_imaging: "",
        lab: "Positive HP Stool Ag; microcytic hypochromic anemia (Hb 9.6, MCV 71); severely depleted iron stores (Ferritin 7, Fe 28, TS 8%)",
        lab_panel: {
          hp_stool_ag: "Positive",
          cbc: "Hb 9.6 / MCV 71 / WBC 6.2 / Plt 345",
          fe: "28 ug/dL",
          ts: "8%",
          ferritin: "7 ng/mL",
          stool_a: "No ova or parasites, occult blood negative",
          tsh: "2.1 mIU/L",
          crp: "3.2 mg/L",
          alt: "19 U/L",
          ast: "21 U/L",
          cr: "0.7 mg/dL",
        },
        previous_ttt: "Omeprazole 20 mg [Gasec] PO OD intermittently, Clarithromycin + Metronidazole (stopped early last year due to nausea)",
        prescribed_medications:
          "Esomeprazole 40 mg [Nexium] PO BID (30 min before meals) x 14 days\nBismuth Subcitrate 240 mg PO BID x 14 days\nTetracycline 500 mg PO QID x 14 days\nMetronidazole 500 mg [Flagyl] PO TID x 14 days\nFerric Carboxymaltose [Ferinject] 500 mg IV infusion (single dose) followed by Lactoferrin [Pravotin] sachet BID",
        requested_inv: "Repeat CBC & Serum Ferritin in 6 weeks; H. pylori Stool Antigen test-of-cure 4 weeks after finishing antibiotics (off PPI >= 2 weeks)",
        next_visit: "After 6 weeks",
        doctor_notes:
          "Selected 14-day Bismuth Quadruple Therapy due to Penicillin allergy and high Clarithromycin resistance in Egypt. Referred to Gynecology to evaluate menorrhagia.",
      },
      {
        visit_date: "2026-11-14",
        chief_complaint: "Follow-up after completing 14-day H. pylori eradication and IV iron; epigastric pain markedly improved",
        conclusion:
          "Confirmed H. pylori eradication (negative test-of-cure) with robust hemoglobin and ferritin recovery (Hb 11.8 g/dL, Ferritin 42 ng/mL).",
        diagnosis: "Resolved Helicobacter pylori Gastritis & Recovering Iron-Deficiency Anemia",
        blood_pressure: "114/72 mmHg",
        temperature: "36.8 C",
        weight: "65 kg",
        previous_inv: "Sept 2026: Positive HP Stool Ag, Hb 9.6, Ferritin 7",
        aus: "",
        echo: "",
        other_imaging: "",
        lab: "HP Stool Ag Negative (off PPI 18 days); Hb rose from 9.6 to 11.8 g/dL; Ferritin 42 ng/mL; TS 24%",
        lab_panel: {
          hp_stool_ag: "Negative (Eradicated)",
          cbc: "Hb 11.8 / MCV 82 / WBC 6.0 / Plt 280",
          fe: "78 ug/dL",
          ts: "24%",
          ferritin: "42 ng/mL",
        },
        previous_ttt: "14-day Bismuth Quadruple Therapy (completed), IV Ferinject 500 mg, Pravotin BID",
        prescribed_medications:
          "Ferrous Bisglycinate [Ferrotron] 1 cap PO OD for 2 months\nAlginate [Gaviscon Advance] 10 mL PO PRN for occasional reflux",
        requested_inv: "Repeat CBC & Ferritin in 3 months",
        next_visit: "After 3 months",
        doctor_notes:
          "Full symptom resolution achieved. Advised dietary moderation (avoid NSAIDs and excessive caffeine on an empty stomach).",
      },
    ],
  },
  {
    source_file: "demo-genhacks-3",
    patient: {
      full_name: "Omar Hassan",
      age: 46,
      gender: "male",
      address: "Smouha, Alexandria",
      occupation: "Commercial Banker",
      marital_status: "Married",
      special_habits: "Sedentary desk job, 1 pack/day cigarette smoker, high-carbohydrate diet",
      phone: "+20 100 555 0103",
      past_hx:
        "Type 2 Diabetes Mellitus (6 years), Coronary Artery Disease (LAD drug-eluting stent placed 10 months ago — on dual antiplatelet therapy with Clopidogrel + Aspirin), Mixed Dyslipidemia, MASLD/NAFLD",
      chronic_conditions: "Type 2 Diabetes Mellitus, Coronary Artery Disease (on Clopidogrel), NAFLD/MASLD, Dyslipidemia",
      allergies: "No known drug allergies",
      current_medications:
        "Clopidogrel 75 mg [Plavix] PO OD, Aspirin 75 mg PO OD, Metformin 1000 mg [Cidophage] PO BID, Empagliflozin 10 mg PO OD, Rosuvastatin 20 mg PO OD",
      surgical_history: "Coronary angioplasty with DES stent (Feb 2026)",
      diagnosis: "Type 2 Diabetes Mellitus, NAFLD (MASLD) & Dyslipidemia (High-Risk CAD on Clopidogrel)",
      next_visit: "After 2 months with repeat HbA1c, Lipid Profile & ALT/AST",
      notes:
        "CRITICAL DRUG SAFETY NOTE: Patient is on Clopidogrel 75 mg [Plavix] after recent coronary stent — NEVER prescribe Omeprazole or Esomeprazole (strong CYP2C19 inhibitors); use Pantoprazole if gastroprotection is needed.",
    },
    visits: [
      {
        visit_date: "2026-05-15",
        chief_complaint: "Mild right upper abdominal fullness and intermittent postprandial heartburn while on Plavix + Aspirin",
        conclusion:
          "Suboptimally controlled Type 2 DM (HbA1c 8.6%), severe mixed dyslipidemia, and Grade II-III NAFLD/MASLD in a post-stent CAD patient on Clopidogrel.",
        diagnosis: "NAFLD (MASLD), Uncontrolled Type 2 Diabetes Mellitus & Dyslipidemia",
        blood_pressure: "138/86 mmHg",
        temperature: "36.9 C",
        weight: "102 kg",
        previous_inv: "Coronary Angiography (Feb 2026): Single-vessel LAD stenting; Echo EF 58%",
        aus: "Enlarged bright echogenic liver (Grade II-III fatty infiltration), normal biliary ducts, no focal lesions, normal spleen",
        echo: "EF 58%, Grade I diastolic dysfunction, no wall motion abnormality",
        other_imaging: "",
        lab: "FBS 178, PPBS 246, HbA1c 8.6%, Total Cholesterol 258, TG 312, LDL 162, HDL 34, ALT 64, AST 52, Alb/Cr Ratio 48 mg/g",
        lab_panel: {
          fbs: "178 mg/dL",
          ppbs: "246 mg/dL",
          hba1c: "8.6%",
          choles: "258 mg/dL",
          tg: "312 mg/dL",
          ldl: "162 mg/dL",
          hdl: "34 mg/dL",
          alt: "64 U/L",
          ast: "52 U/L",
          alb: "4.3 g/dL",
          bil: "0.8 mg/dL",
          cr: "1.05 mg/dL",
          bun: "18 mg/dL",
          uric_a: "7.6 mg/dL",
          alb_cr_ratio: "48 mg/g",
          cbc: "Hb 14.8 / WBC 7.4 / Plt 242",
          ecg: "Normal sinus rhythm, old anterior T-wave flattening",
        },
        previous_ttt:
          "Clopidogrel 75 mg [Plavix] PO OD, Aspirin 75 mg [Aspocid] PO OD, Metformin 850 mg PO BID, Atorvastatin 20 mg PO OD",
        prescribed_medications:
          "Pantoprazole 40 mg [Controloc] PO OD (safe CYP2C19 gastroprotection with Clopidogrel)\nClopidogrel 75 mg [Plavix] PO OD (continue — do NOT stop)\nAspirin 75 mg PO OD\nMetformin 1000 mg [Cidophage] PO BID\nEmpagliflozin 10 mg [Jardiance / Empacoza] PO OD\nRosuvastatin 20 mg [Crestor] PO OD",
        requested_inv: "Repeat FBS, PPBS, HbA1c, Full Lipid Profile, ALT/AST, and FIB-4 calculation in 3 months",
        next_visit: "After 3 months",
        doctor_notes:
          "Strictly avoided Omeprazole/Esomeprazole due to Clopidogrel CYP2C19 interaction; prescribed Pantoprazole 40 mg OD for dual-antiplatelet GI protection. Targeted 7-10% weight reduction.",
      },
      {
        visit_date: "2026-08-22",
        chief_complaint: "3-month metabolic follow-up; lost 4 kg and heartburn resolved on Pantoprazole",
        conclusion:
          "Improving glycemic and lipid control (HbA1c down to 7.8%, LDL down to 112) with declining transaminases; continue aggressive risk-factor control.",
        diagnosis: "NAFLD (MASLD), Improving Type 2 Diabetes Mellitus & Dyslipidemia",
        blood_pressure: "132/82 mmHg",
        temperature: "36.8 C",
        weight: "98 kg",
        previous_inv: "May 2026 AUS: Grade II-III fatty liver",
        aus: "Bright liver (Grade II fatty infiltration), improved echogenicity compared to May 2026",
        echo: "",
        other_imaging: "FibroScan (Aug 2026): CAP 310 dB/m (S3 steatosis), LSM 6.4 kPa (F1 mild fibrosis)",
        lab: "FBS 142, PPBS 196, HbA1c 7.8%, Cholesterol 198, TG 228, LDL 112, HDL 38, ALT 48, AST 39",
        lab_panel: {
          fbs: "142 mg/dL",
          ppbs: "196 mg/dL",
          hba1c: "7.8%",
          choles: "198 mg/dL",
          tg: "228 mg/dL",
          ldl: "112 mg/dL",
          hdl: "38 mg/dL",
          alt: "48 U/L",
          ast: "39 U/L",
          cr: "1.02 mg/dL",
          alb_cr_ratio: "32 mg/g",
        },
        previous_ttt:
          "Clopidogrel 75 mg [Plavix] PO OD, Aspirin 75 mg PO OD, Pantoprazole 40 mg [Controloc] PO OD, Metformin 1000 mg BID, Empagliflozin 10 mg OD, Rosuvastatin 20 mg OD",
        prescribed_medications:
          "Continue Clopidogrel 75 mg [Plavix] PO OD + Aspirin 75 mg PO OD\nContinue Pantoprazole 40 mg [Controloc] PO OD\nMetformin 1000 mg PO BID + Empagliflozin 10 mg PO OD\nRosuvastatin 20 mg + Ezetimibe 10 mg [Rosuvast-E] PO OD (to push LDL < 70 mg/dL)",
        requested_inv: "Repeat HbA1c, Lipid Profile, ALT, AST, and Uric Acid in 3 months",
        next_visit: "After 3 months",
        doctor_notes:
          "Encouraged continued weight loss (target < 90 kg) and smoking cessation. FibroScan confirms low fibrosis stage (F1).",
      },
      {
        visit_date: "2026-11-30",
        chief_complaint: "Routine follow-up; occasional mild epigastric discomfort after heavy dinners, still taking Plavix daily",
        conclusion:
          "Good metabolic response (HbA1c 7.2%, LDL 74 mg/dL, ALT 36 U/L); keep Pantoprazole 40 mg OD while on dual antiplatelet therapy.",
        diagnosis: "NAFLD (MASLD), Controlled Type 2 Diabetes Mellitus & Dyslipidemia (On Clopidogrel)",
        blood_pressure: "126/80 mmHg",
        temperature: "36.7 C",
        weight: "95 kg",
        previous_inv: "Aug 2026 FibroScan: LSM 6.4 kPa (F1), CAP 310 dB/m",
        aus: "Grade I-II fatty liver, no focal lesions, normal biliary tree",
        echo: "",
        other_imaging: "",
        lab: "FBS 124, PPBS 168, HbA1c 7.2%, Cholesterol 158, TG 174, LDL 74, HDL 42, ALT 36, AST 31",
        lab_panel: {
          fbs: "124 mg/dL",
          ppbs: "168 mg/dL",
          hba1c: "7.2%",
          choles: "158 mg/dL",
          tg: "174 mg/dL",
          ldl: "74 mg/dL",
          hdl: "42 mg/dL",
          alt: "36 U/L",
          ast: "31 U/L",
          cr: "0.99 mg/dL",
          uric_a: "6.4 mg/dL",
        },
        previous_ttt:
          "Clopidogrel 75 mg [Plavix] PO OD, Aspirin 75 mg PO OD, Pantoprazole 40 mg [Controloc] PO OD, Metformin 1000 mg BID, Empagliflozin 10 mg OD, Rosuvastatin/Ezetimibe 20/10 mg OD",
        prescribed_medications:
          "Continue Clopidogrel 75 mg [Plavix] PO OD + Aspirin 75 mg PO OD\nContinue Pantoprazole 40 mg [Controloc] PO OD (CYP2C19-safe)\nContinue Metformin 1000 mg BID + Empagliflozin 10 mg OD\nContinue Rosuvastatin/Ezetimibe 20/10 mg PO OD",
        requested_inv: "Cardiology review at 12 months post-stent; repeat HbA1c & Lipids in 3 months",
        next_visit: "After 3 months",
        doctor_notes:
          "Total 7 kg weight loss achieved. Transaminases normalized. Maintain strict CYP2C19 safety alert on chart.",
      },
    ],
  },
  {
    source_file: "demo-genhacks-4",
    patient: {
      full_name: "Mona Ibrahim",
      age: 28,
      gender: "female",
      address: "Nasr City, Cairo",
      occupation: "Secondary School Teacher",
      marital_status: "Single",
      special_habits: "Non-smoker, high work stress, 3-4 cups of strong tea daily, poor sleep (4-5 hrs/night)",
      phone: "+20 100 555 0104",
      past_hx: "No chronic organic medical illness; recurrent ER visits over the past 6 months for sudden palpitations, sweating, and stomach cramps — all cardiac and GI workups normal",
      chronic_conditions: "Recurrent Autonomic Panic Episodes / Somatization",
      allergies: "No known drug allergies",
      current_medications: "Occasional Mebeverine 135 mg PRN (minimal relief)",
      surgical_history: "None",
      diagnosis: "Panic Disorder with Somatic GI Symptoms (Organic Causes Excluded)",
      next_visit: "After 4 weeks (alongside Psychiatry/CBT follow-up)",
      notes:
        "Classic psychosomatic / autonomic panic presentation (headache, stomach ache, hot/cold flashes, profuse sweating, impending sense of doom) with completely normal ECG, TSH, RBS, CBC, and AUS.",
    },
    visits: [
      {
        visit_date: "2026-10-05",
        chief_complaint:
          "Recurrent sudden 15-minute episodes of stomach ache, throbbing headache, hot and cold flashes, heavy sweating, racing heart, and intense fear of dying",
        conclusion:
          "Classic autonomic panic cluster with somatic GI symptoms; initial organic rule-out (ECG, TSH, Free T4, RBS, CBC, AUS) completely normal.",
        diagnosis: "Panic Disorder with Somatic Symptoms (Rule-Out Hyperthyroidism / Arrhythmia Complete)",
        blood_pressure: "122/78 mmHg",
        temperature: "36.8 C",
        weight: "61 kg",
        previous_inv: "Two ER visits in Aug-Sep 2026: Normal serial troponins and normal chest X-ray",
        aus: "Completely normal abdominal ultrasound (liver, gallbladder, pancreas, kidneys, spleen normal)",
        echo: "Normal echocardiogram (EF 66%, no mitral valve prolapse or structural heart disease)",
        other_imaging: "",
        lab: "All organic screening labs strictly normal: ECG normal sinus rhythm, TSH 1.85, Free T4 1.2, RBS 94, CBC normal, CRP/ESR normal, HP Stool Ag negative",
        lab_panel: {
          ecg: "Normal sinus rhythm (HR 78 bpm, normal QTc)",
          tsh: "1.85 mIU/L",
          free_t4: "1.2 ng/dL",
          free_t3: "3.1 pg/mL",
          rbs: "94 mg/dL",
          cbc: "Hb 12.8 / WBC 6.5 / Plt 260",
          crp: "1.4 mg/L",
          esr: "8 mm/hr",
          hp_stool_ag: "Negative",
          cr: "0.68 mg/dL",
          na: "140 mEq/L",
          k: "4.1 mEq/L",
        },
        previous_ttt: "Pantoprazole 40 mg OD and Mebeverine 135 mg TID prescribed at outside clinic without improvement",
        prescribed_medications:
          "Escitalopram 5 mg [Cipralex] PO OD for 1 week then 10 mg PO OD\nPropranolol 10 mg [Inderal] PO PRN for acute palpitations (no asthma or bradycardia)\nStructured CBT & Psychiatry referral",
        requested_inv: "No further invasive GI imaging needed; monitor symptom diary",
        next_visit: "After 4 weeks",
        doctor_notes:
          "Spent 15 minutes validating symptoms and explaining the brain-gut autonomic axis clearly so patient felt reassured rather than dismissed.",
      },
      {
        visit_date: "2026-11-18",
        chief_complaint:
          "Follow-up after 6 weeks of Escitalopram + CBT; panic attacks reduced from 4/week to 1 mild episode in the past month",
        conclusion:
          "Excellent clinical response to SSRI + CBT confirming primary Panic Disorder / somatization; abdominal pain and hot/cold sweats largely resolved.",
        diagnosis: "Panic Disorder with Somatic GI Symptoms — Responding Well to Therapy",
        blood_pressure: "116/74 mmHg",
        temperature: "36.7 C",
        weight: "61.5 kg",
        previous_inv: "Oct 2026: Normal ECG, Echo, AUS, TSH, Free T4, RBS, CBC",
        aus: "",
        echo: "",
        other_imaging: "",
        lab: "No new labs indicated; prior full organic workup negative",
        lab_panel: {
          ecg: "Normal sinus rhythm (HR 72 bpm)",
          tsh: "1.85 mIU/L",
          rbs: "92 mg/dL",
        },
        previous_ttt: "Escitalopram 10 mg [Cipralex] PO OD, Propranolol 10 mg [Inderal] PRN, CBT",
        prescribed_medications:
          "Continue Escitalopram 10 mg [Cipralex] PO OD (minimum 6-12 months)\nContinue CBT sessions & sleep hygiene; reduce caffeine intake",
        requested_inv: "Routine follow-up only",
        next_visit: "After 2 months",
        doctor_notes:
          "Patient sleeping 7 hours/night with zero ER visits since starting therapy. Strongly advised against abrupt SSRI discontinuation.",
      },
    ],
  },
  {
    source_file: "demo-genhacks-5",
    patient: {
      full_name: "Khaled Mansour",
      age: 61,
      gender: "male",
      address: "Dokki, Giza",
      occupation: "Retired Accountant",
      marital_status: "Married",
      special_habits: "Ex-smoker (quit 8 years ago — UC flared 1 year after smoking cessation)",
      phone: "+20 100 555 0105",
      past_hx: "Left-sided Ulcerative Colitis diagnosed in 2019 (biopsy-proven), Mild Hypertension",
      chronic_conditions: "Ulcerative Colitis (Montreal E2 Left-Sided), Hypertension",
      allergies: "Sulfasalazine (severe headache and nausea — tolerates 5-ASA Mesalamine well)",
      current_medications: "Mesalamine 4 g/day [Pentasa] PO + Mesalamine 1 g rectal suppository PRN, Amlodipine 5 mg OD",
      surgical_history: "None",
      diagnosis: "Ulcerative Colitis (Left-Sided E2) — Mild-to-Moderate Flare / Maintenance Follow-Up",
      next_visit: "After 6 weeks with repeat Fecal Calprotectin, CRP & CBC",
      notes: "Due for surveillance colonoscopy next year (8 years since UC diagnosis).",
    },
    visits: [
      {
        visit_date: "2026-06-08",
        chief_complaint: "5-6 bloody loose stools/day with urgency, tenesmus, and left lower quadrant cramping for 10 days",
        conclusion:
          "Moderate flare of left-sided Ulcerative Colitis (elevated CRP 42 mg/L, ESR 54 mm/hr, fecal RBCs/pus > 50/HPF, mild anemia Hb 11.1 g/dL); stool infection excluded.",
        diagnosis: "Ulcerative Colitis — Moderate Left-Sided Flare (E2)",
        blood_pressure: "132/80 mmHg",
        temperature: "37.4 C",
        weight: "76 kg",
        previous_inv: "Colonoscopy (2023): Continuous erythema, friability, and loss of vascular pattern up to splenic flexure (Mayo 2)",
        aus: "Mild wall thickening of descending and sigmoid colon (4.8 mm); normal liver, gallbladder, and spleen",
        echo: "",
        other_imaging: "Flexible Sigmoidoscopy (June 2026): Mayo Endoscopic Subscore 2 (marked erythema, absent vascular pattern, friability, erosions); CMV biopsies negative",
        lab: "CRP 42 mg/L, ESR 54 mm/hr, Hb 11.1 g/dL, Albumin 3.5 g/dL, Stool Analysis: RBCs >50/HPF, Pus >40/HPF, mucus +++, C. difficile toxin negative, CEA normal",
        lab_panel: {
          crp: "42 mg/L",
          esr: "54 mm/hr",
          stool_a: "Loose bloody, RBCs >50/HPF, Pus >40/HPF, Mucus +++, no ova/parasites",
          cbc: "Hb 11.1 / WBC 10.8 / Plt 410",
          ferritin: "22 ng/mL",
          alb: "3.5 g/dL",
          na: "136 mEq/L",
          k: "3.7 mEq/L",
          cr: "0.92 mg/dL",
          cea: "1.9 ng/mL",
          alt: "24 U/L",
          ast: "22 U/L",
        },
        previous_ttt: "Mesalamine 2 g/day [Pentasa] PO OD (under-dosed maintenance), Amlodipine 5 mg PO OD",
        prescribed_medications:
          "Mesalamine 4 g/day [Pentasa / Salofalk] PO (2 g BID)\nMesalamine 4 g [Salofalk] rectal enema PR QHS x 4 weeks\nPrednisolone 40 mg [Solupred] PO OD for 1 week then taper by 5 mg/week\nCalcium + Vitamin D3 PO OD during steroid taper",
        requested_inv: "Repeat CRP, ESR, CBC, Electrolytes, and Stool Analysis in 4 weeks",
        next_visit: "After 4 weeks",
        doctor_notes:
          "Ruled out infectious colitis & C. difficile before initiating oral Prednisolone taper. Optimized both oral and topical 5-ASA therapy.",
      },
      {
        visit_date: "2026-07-14",
        chief_complaint: "4-week flare follow-up; stools down to 2 formed non-bloody motions/day, no urgency or cramps",
        conclusion:
          "Rapid clinical and biochemical improvement on combined oral/topical Mesalamine + steroid taper (CRP dropped from 42 to 9.5 mg/L).",
        diagnosis: "Ulcerative Colitis (Left-Sided E2) — Improving on Steroid Taper",
        blood_pressure: "128/78 mmHg",
        temperature: "36.8 C",
        weight: "77 kg",
        previous_inv: "June 2026 Sigmoidoscopy: Mayo 2 left-sided UC",
        aus: "",
        echo: "",
        other_imaging: "",
        lab: "CRP 9.5 mg/L, ESR 24 mm/hr, Hb 11.9 g/dL, Stool Analysis: RBCs 2-4/HPF, Pus 4-6/HPF",
        lab_panel: {
          crp: "9.5 mg/L",
          esr: "24 mm/hr",
          stool_a: "Formed, RBCs 2-4/HPF, Pus 4-6/HPF, no mucus",
          cbc: "Hb 11.9 / WBC 8.2 / Plt 320",
          alb: "3.9 g/dL",
          k: "4.1 mEq/L",
          cr: "0.90 mg/dL",
        },
        previous_ttt: "Mesalamine 4 g/day PO, Salofalk enema QHS, Prednisolone tapering (currently 20 mg OD)",
        prescribed_medications:
          "Continue Mesalamine 4 g/day [Pentasa] PO\nMesalamine 1 g [Salofalk] suppository PR 3x/week\nContinue Prednisolone taper by 5 mg/week until off\nContinue Calcium + Vitamin D3",
        requested_inv: "Repeat CRP, ESR, CBC, Ferritin, and Fecal Calprotectin in 8 weeks (off steroids)",
        next_visit: "After 8 weeks",
        doctor_notes:
          "Steroid-sparing plan discussed (Azathioprine or Vedolizumab/Ustekinumab if patient relapses upon steroid withdrawal).",
      },
      {
        visit_date: "2026-10-10",
        chief_complaint: "Maintenance follow-up (6 weeks off Prednisolone); 1-2 formed stools/day, zero rectal bleeding",
        conclusion:
          "Steroid-free clinical and biochemical remission on optimized oral + topical Mesalamine (CRP 2.8 mg/L, ESR 12 mm/hr, Hb 13.1 g/dL).",
        diagnosis: "Ulcerative Colitis (Left-Sided E2) — Steroid-Free Remission",
        blood_pressure: "126/78 mmHg",
        temperature: "36.7 C",
        weight: "78 kg",
        previous_inv: "July 2026: CRP 9.5, ESR 24, Hb 11.9",
        aus: "Normal colonic wall thickness (<3 mm), normal liver and biliary tree",
        echo: "",
        other_imaging: "",
        lab: "CRP 2.8 mg/L, ESR 12 mm/hr, Hb 13.1 g/dL, Ferritin 68 ng/mL, Stool Analysis completely normal, CEA 1.7 ng/mL",
        lab_panel: {
          crp: "2.8 mg/L",
          esr: "12 mm/hr",
          stool_a: "Formed brown, RBCs 0-1/HPF, Pus 0-2/HPF, no mucus",
          cbc: "Hb 13.1 / WBC 6.9 / Plt 265",
          ferritin: "68 ng/mL",
          alb: "4.2 g/dL",
          cr: "0.88 mg/dL",
          cea: "1.7 ng/mL",
        },
        previous_ttt: "Mesalamine 4 g/day PO, Salofalk suppository 3x/week, Prednisolone (completed)",
        prescribed_medications:
          "Mesalamine 3 g/day [Pentasa] PO maintenance\nMesalamine 1 g [Salofalk] suppository PR twice weekly\nAmlodipine 5 mg PO OD",
        requested_inv: "Schedule surveillance colonoscopy in Q2 2027 (8-year dysplasia screening); repeat CRP & CBC in 3 months",
        next_visit: "After 3 months",
        doctor_notes:
          "Sustained steroid-free remission. Emphasized daily adherence to maintenance Mesalamine and annual renal function monitoring.",
      },
    ],
  },
];

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !supabaseKey) {
    console.error("ERROR: Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Strictly look up @genhacks doctor account — abort if missing!
  const { data: doctor, error: docErr } = await supabase
    .from("doctor_accounts")
    .select("id, username, full_name_en, is_active")
    .eq("username", "genhacks")
    .maybeSingle();

  if (docErr || !doctor) {
    console.error(
      'ERROR: Doctor account with username "genhacks" was not found in public.doctor_accounts. Create it first in /admin, then re-run this script.'
    );
    process.exit(1);
  }

  console.log(`Target Demo Account: @${doctor.username} (id=${doctor.id}, active=${doctor.is_active})`);

  // 2. Check existing source_file keys strictly for @genhacks (idempotency guard)
  const demoKeys = DEMO_PATIENTS.map((d) => d.source_file);
  const { data: existingRows, error: exErr } = await supabase
    .from("patients")
    .select("id, source_file, full_name")
    .eq("doctor_id", doctor.id)
    .in("source_file", demoKeys);

  if (exErr) {
    console.error("ERROR: Failed to check existing demo patients:", exErr.message);
    process.exit(1);
  }

  const existingSet = new Set((existingRows ?? []).map((r) => r.source_file));
  let createdPatients = 0;
  let createdVisits = 0;
  let skippedPatients = 0;

  for (const item of DEMO_PATIENTS) {
    if (existingSet.has(item.source_file)) {
      skippedPatients++;
      console.log(`  [SKIP] ${item.source_file} (${item.patient.full_name}) — already exists`);
      continue;
    }

    const { data: insertedPatient, error: pErr } = await supabase
      .from("patients")
      .insert({
        doctor_id: doctor.id,
        source_file: item.source_file,
        ...item.patient,
      })
      .select("id, full_name")
      .single();

    if (pErr || !insertedPatient) {
      console.error(`ERROR inserting patient ${item.patient.full_name}:`, pErr?.message);
      process.exit(1);
    }

    const visitRows = item.visits.map((v) => ({
      patient_id: insertedPatient.id,
      doctor_id: doctor.id,
      visit_date: v.visit_date,
      chief_complaint: v.chief_complaint,
      conclusion: v.conclusion,
      diagnosis: v.diagnosis,
      blood_pressure: v.blood_pressure,
      temperature: v.temperature,
      weight: v.weight,
      previous_inv: v.previous_inv,
      aus: v.aus,
      echo: v.echo,
      other_imaging: v.other_imaging,
      lab: v.lab,
      lab_panel: v.lab_panel,
      labs_and_imaging: v.lab || v.requested_inv,
      previous_ttt: v.previous_ttt,
      prescribed_medications: v.prescribed_medications,
      requested_inv: v.requested_inv,
      next_visit: v.next_visit,
      doctor_notes: v.doctor_notes,
    }));

    const { error: vErr } = await supabase.from("visits").insert(visitRows);
    if (vErr) {
      console.error(`ERROR inserting visits for ${item.patient.full_name}:`, vErr.message);
      process.exit(1);
    }

    createdPatients++;
    createdVisits += visitRows.length;
    console.log(
      `  [SEEDED] ${item.source_file} — ${insertedPatient.full_name} (${visitRows.length} visits)`
    );
  }

  console.log("\n=== @genhacks DEMO SEED SUMMARY ===");
  console.log(`Patients Created: ${createdPatients}`);
  console.log(`Visits Created:   ${createdVisits}`);
  console.log(`Skipped Existing: ${skippedPatients}`);
}

main().catch((err) => {
  console.error("SEED FAILED:", err);
  process.exit(1);
});
