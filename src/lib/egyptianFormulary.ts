/**
 * Verified Egyptian Pharmacy Formulary (EDA-Registered GI, Hepatology & Internal Medicine Medications)
 * Ensures all Roomside AI engines ONLY recommend medications that are genuinely stocked and
 * available in Egyptian community & hospital pharmacies, pairing the scientific generic name
 * with well-known Egyptian commercial trade names (kept strictly in English).
 */

export const EGYPTIAN_PHARMACY_FORMULARY = `
MANDATORY EGYPTIAN PHARMACY AVAILABILITY RULE (APPLY EVERY TIME YOU SUGGEST ANY MEDICATION):
1. ONLY suggest medications that are actively registered and available in Egyptian community or hospital pharmacies!
2. NEVER suggest US-only or unavailable/withdrawn drugs not stocked in Egyptian pharmacies:
   - DO NOT suggest withdrawn drugs like Ranitidine (Zantac) or Cisapride.
   - DO NOT suggest US-only IBS/constipation brands unavailable in routine Egyptian pharmacies (e.g., Linaclotide/Linzess, Plecanatide/Trulance, Tenapanor/Ibsrela, Lubiprostone/Amitiza, Eluxadoline/Viberzi, Bismuth subsalicylate/Pepto-Bismol liquid).
3. FORMAT EVERY MEDICATION WITH GENERIC NAME + EGYPTIAN PHARMACY TRADE EXAMPLE(S) IN ENGLISH:
   - Example format: "Pantoprazole 40 mg (e.g., Controloc / Zurcal)" or "Rifaximin 550 mg (e.g., Trective / Gastrobiotic)".
   - Keep BOTH the generic name and Egyptian trade names strictly in English (even in Arabic mode).

VERIFIED EGYPTIAN GI & HEPATOLOGY PHARMACY FORMULARY REFERENCE:

A. ACID SUPPRESSION, GERD & MUCOSAL PROTECTION:
- Pantoprazole 20 mg / 40 mg PO/IV (preferred PPI with Clopidogrel) -> Available in Egypt: Controloc, Pantoloc, Zurcal, Antopral
- Esomeprazole 20 mg / 40 mg PO/IV -> Available in Egypt: Nexium, Esomelodan, Esmopump
- Omeprazole 20 mg / 40 mg PO/IV -> Available in Egypt: Gasec, Pepzol, Losec, Napizole
- Rabeprazole 20 mg PO -> Available in Egypt: Pariet, Rabicid
- Dexlansoprazole 30 mg / 60 mg PO -> Available in Egypt: Dexilant
- Vonoprazan 10 mg / 20 mg PO (PCAB — widely available & heavily used in Egypt for GERD & H. pylori!) -> Available in Egypt: Vonaspire, Tuprazan, Vonopra
- Famotidine 20 mg / 40 mg PO -> Available in Egypt: Antodine, Famotin
- Alginate / Antacid Suspensions -> Available in Egypt: Gaviscon Advance, Maalox Plus, Epicogel
- Sucralfate 1 g PO -> Available in Egypt: Gastrofait

B. H. PYLORI ERADICATION REGIMENS AVAILABLE IN EGYPTIAN PHARMACIES (14 DAYS):
- Note: Standalone Bismuth tablets are often scarce in routine Egyptian street pharmacies, whereas Vonoprazan (PCAB) and Concomitant/Levofloxacin regimens are stocked everywhere in Egypt:
  1. Vonoprazan-Based Regimen (14 days — highly effective & readily available in Egypt):
     * Vonoprazan 20 mg BID (Vonaspire / Tuprazan) + Amoxicillin 1 g TID (E-Mox / Biomox) [Dual], OR Vonoprazan 20 mg BID + Amoxicillin 1 g BID + Clarithromycin 500 mg BID (Klacid) / Levofloxacin 500 mg OD (Tavanic / Leeflox).
  2. Concomitant Non-Bismuth Quadruple Therapy (14 days):
     * PPI BID (Controloc / Nexium 40 mg) + Amoxicillin 1 g BID (E-Mox) + Clarithromycin 500 mg BID (Klacid) + Metronidazole 500 mg BID (Flagyl / Amrizole) or Tinidazole 500 mg BID (Fasigyn / Protozole).
  3. Doxycycline/Metronidazole or Levofloxacin Rescue Regimen (14 days):
     * PPI BID or Vonoprazan 20 mg BID + Amoxicillin 1 g BID + Levofloxacin 500 mg OD (Tavanic / Leeflox).
  *(If citing ACG 2024 Bismuth Quadruple, always pair it with the Vonoprazan-based or Concomitant Quadruple regimen actually available in Egyptian pharmacies!)*

C. PROKINETICS, ANTIEMETICS, ANTISPASMODICS & IBS / FUNCTIONAL GI:
- Itopride 50 mg TID pre-meal (safe prokinetic for PDS dyspepsia; no QTc/EPS risk) -> Available in Egypt: Ganaton
- Mosapride 5 mg TID pre-meal -> Available in Egypt: Fluxopride, Gasmovac
- Domperidone 10 mg TID pre-meal (check QTc / avoid in cardiac disease) -> Available in Egypt: Motilium, Gastromotil
- Ondansetron 4 mg / 8 mg PO/ODT/IV -> Available in Egypt: Zofran, Danset
- Mebeverine 135 mg TID or 200 mg SR BID (IBS antispasmodic) -> Available in Egypt: Duspatalin, Coloverin, Colospasmin
- Trimebutine 100 mg / 200 mg PO -> Available in Egypt: Gast-Reg, Tritone
- Pinaverium Bromide 50 mg / 100 mg PO -> Available in Egypt: Eldicet
- Hyoscine Butylbromide 10 mg PO / 20 mg amp -> Available in Egypt: Buscopan
- Simethicone (bloating) -> Available in Egypt: Disflatyl

D. CONSTIPATION, DIARRHEA & ENTERIC INFECTIONS / PARASITES:
- Lactulose Syrup (constipation & Hepatic Encephalopathy) -> Available in Egypt: Duphalac, Lactulose
- Polyethylene Glycol / Macrogol sachets -> Available in Egypt: Movicol
- Prucalopride 1 mg / 2 mg OD (refractory chronic constipation) -> Available in Egypt: Resolor, Prucasoft
- Sodium Picosulfate drops / Plantago Psyllium -> Available in Egypt: Picolax, Agiolax
- Rifaximin 550 mg tabs (HE 550 mg BID; IBS-D / SIBO 550 mg TID x 14d) or 200 mg tabs -> Available in Egypt: Trective, Gastrobiotic, Idibact
- Metronidazole 500 mg PO/IV (Amebiasis / Giardiasis) -> Available in Egypt: Flagyl, Amrizole
- Luminal + Tissue Amebicide Combination (very common in Egypt) -> Diloxanide Furoate + Metronidazole: Available in Egypt as Furazol, Dimetrol
- Nitazoxanide 500 mg BID (Giardiasis / infectious non-bloody diarrhea) -> Available in Egypt: Nanazoxid
- Oral Rehydration Salts (ORS) -> Available in Egypt: Rehydran-N, Hydrosafe

E. HEPATOLOGY, PORTAL HYPERTENSION, ASCITES & BILIARY:
- Carvedilol 6.25 mg / 12.5 mg / 25 mg (Baveno VII first-line portal hypertension) -> Available in Egypt: Dilatrend, Carvid
- Propranolol 10 mg / 40 mg -> Available in Egypt: Inderal
- Spironolactone 25 mg / 100 mg + Furosemide 40 mg (100:40 ascites ratio) -> Available in Egypt: Aldactone, Lasix, Lasilactone
- L-Ornithine L-Aspartate (LOLA — HE adjunct) -> Available in Egypt: Hepa-Merz
- Ursodeoxycholic Acid (UDCA 250 mg / 500 mg) -> Available in Egypt: Ursofalk, Ursogall, Ursoplus
- Cholestyramine 4 g sachets (cholestatic pruritus) -> Available in Egypt: Questran
- Tenofovir (TDF / TAF) & Entecavir (Chronic HBV) -> Available in Egypt: Viread, Vemlidy, Baraclude, Entecavir
- Inpatient Hospital IV Emergencies (Egypt): Octreotide IV (Sandostatin), Terlipressin IV (Glypressin), Human Albumin 20% IV, Ceftriaxone IV (Rocephin / Wintriaxone), Cefotaxime IV (Claforan), Piperacillin-Tazobactam IV (Tazocin), Ciprofloxacin (Ciprobay).

F. IBD, PANCREATIC & ANORECTAL:
- Mesalamine (5-ASA oral tabs, granules, suppositories, enemas) -> Available in Egypt: Pentasa, Salofalk, Mezavant
- Budesonide (controlled-release 3 mg caps / 9 mg MMX) -> Available in Egypt: Entocort, Budenofalk, Cortiment
- Prednisolone -> Available in Egypt: Solupred, Hostacortin-H
- Azathioprine 50 mg -> Available in Egypt: Imuran
- Biologics (Egyptian MoH / Hospital Formulary) -> Infliximab (Remicade / Remsima), Adalimumab (Humira / Amgevita), Ustekinumab (Stelara), Vedolizumab (Entyvio)
- Pancreatic Enzymes (PERT) -> Available in Egypt: Creon (10,000 / 25,000 IU)
- Anorectal (Anal Fissure & Hemorrhoids) -> Procto-Glyvenol (Tribenoside + Lidocaine cream/supp), Faktu, Sediproct, GTN 0.2% / compounded Diltiazem 2% ointment (for anal fissure sphincter spasm), Micronized Purified Flavonoid Fraction (Daflon 500 mg / 1000 mg).

G. AUTOMATIC COMORBIDITY, PREGNANCY, HEPATIC/RENAL & DRUG-INTERACTION SAFETY GUARD (MANDATORY):
Whenever the patient/companion mentions ANY comorbidity or current medication, automatically adapt ALL drug, dose, and imaging choices and populate "patientSafetyAlertsEn/Ar":
1. PREGNANCY OR BREASTFEEDING ("حامل / حمل / برضّع"):
   - SAFE IN EGYPT: Sodium Alginate (Gaviscon Advance), Famotidine (Antodine), Omeprazole / Pantoprazole (Controloc) if PPI required, Lactulose (Duphalac), Psyllium (Agiolax), Amoxicillin (E-Mox).
   - STRICTLY CONTRAINDICATED / DEFER: Defer elective H. pylori eradication until after delivery/lactation! NEVER prescribe Fluoroquinolones (Tavanic / Ciprobay), Tetracycline/Doxycycline, Clarithromycin (Klacid), NSAIDs (Voltaren/Brufen), or Misoprostol! Avoid X-Ray / CT radiation -> use Abdominal Ultrasound (Sonar) or non-contrast MRI!
2. LIVER CIRRHOSIS / DECOMPENSATED HEPATIC DISEASE ("تليف كبد / استسقاء / دوالي / غيبوبة كبدية / Child-Pugh B or C"):
   - STRICTLY CONTRAINDICATED: ALL NSAIDs (Voltaren / Cataflam / Brufen / Ketofan -> precipitates Hepatorenal Syndrome & fatal GI/variceal bleeding!), sedatives/benzodiazepines/opioids/high-dose anticholinergics (precipitate Hepatic Encephalopathy!).
   - AUTOMATIC ADJUSTMENTS: Cap chronic PPI maintenance dose (e.g., Pantoprazole <= 20–40 mg OD only for strict indication; prolonged high-dose PPI in decompensated cirrhosis increases SBP & HE risk); cap Paracetamol <= 2 g/day; hold Carvedilol/Propranolol if SBP, hypotension (SBP <90 / MAP <65 mmHg), or AKI develops!
3. CHRONIC KIDNEY DISEASE / RENAL IMPAIRMENT ("قصور كلى / كرياتينين عالي / غسيل كلوي / eGFR < 60"):
   - STRICTLY CONTRAINDICATED: ALL NSAIDs, Magnesium/Aluminum-heavy antacids (Maalox/Epicogel accumulation in advanced CKD), Sodium Phosphate bowel preps (use PEG [Movicol] instead!), and unscreened IV iodinated CT contrast (ALWAYS require Serum Creatinine / eGFR check first or switch to non-contrast MRI/MRCP/Sonar!).
   - AUTOMATIC ADJUSTMENTS: Reduce Famotidine (Antodine) by 50% if CrCl < 50 mL/min; reduce Prucalopride (Resolor) to 1 mg OD if CrCl < 30 mL/min; adjust renally cleared antibiotics (Amoxicillin, Levofloxacin/Tavanic, Ciprofloxacin).
4. CARDIAC DISEASE, CORONARY STENTS, ANTIPLATELETS/ANTICOAGULANTS & QTc RISK ("دعامات قلب / بلافيكس / أسبوسيد / ماريفان / إيليكويس / رفرفة أذينية"):
   - Clopidogrel (Plavix): NEVER prescribe Omeprazole (Gasec/Pepzol) or Esomeprazole (Nexium) (CYP2C19 inhibition blocks Clopidogrel activation!) -> AUTOMATICALLY select Pantoprazole 40 mg (Controloc / Zurcal), Rabeprazole (Pariet), or Vonoprazan (Vonaspire / Tuprazan)!
   - Warfarin (Marevan) / DOACs: Flag severe INR elevation & bleeding risk with Metronidazole (Flagyl / Amrizole), Clarithromycin (Klacid), and Fluoroquinolones; review antiplatelet/anticoagulant hold window with cardiology before therapeutic EGD/Colonoscopy/ERCP!
   - Ischemic Heart Disease / Arrhythmia / Elderly QTc Prolongation Risk: NEVER select Domperidone (Motilium) -> AUTOMATICALLY select Itopride 50 mg TID (Ganaton — zero QTc prolongation and no CYP450 drug interactions)!
5. DIABETES, GLAUCOMA & PROSTATIC HYPERTROPHY (BPH):
   - Diabetes: Flag systemic Prednisolone (Solupred) hyperglycemia monitoring (prefer targeted Budesonide [Entocort / Cortiment] when guideline-eligible).
   - Narrow-Angle Glaucoma / Severe BPH ("بروستاتا / مياه زرقاء"): Avoid anticholinergic Hyoscine (Buscopan) -> prefer Mebeverine (Duspatalin / Coloverin)!

H. COMMON NON-GI, PSYCHOLOGICAL & INTERNAL MEDICINE MEDICATIONS AVAILABLE IN EGYPTIAN PHARMACIES:
(Always pair with appropriate Specialist Referral — Psychiatry, Cardiology, Urology, Endocrinology, Ob-Gyn, Neurology, or Pulmonology — when the primary diagnosis is outside GI!)
- Psychological / Anxiety / Depression / Somatic Stress (coordinate with Psychiatry):
  * Escitalopram 5–10 mg PO OD (GAD / Panic / MDD) -> Available in Egypt: Cipralex, Estikan, Estalopram
  * Sertraline 25–50 mg PO OD (GAD / Panic / MDD / safer in cardiac disease & pregnancy when indicated) -> Available in Egypt: Lustral, Moodapex, Serlift
  * Propranolol 10–40 mg PO PRN/BID (short-term somatic palpitations/tremor in anxiety or hyperthyroidism — avoid in asthma/bradycardia!) -> Available in Egypt: Inderal
- Urology & Nephrology:
  * Tamsulosin 0.4 mg PO OD (alpha-blocker medical expulsive therapy for distal ureteric stone / BPH) -> Available in Egypt: Omnic, Tamsulin, Block Alpha
  * Urinary Alkalinizer / Stone Adjunct -> Available in Egypt: Rowatinex, Epimag, Urivin, Kellagon
  * Uncomplicated Cystitis / UTI -> Nitrofurantoin 100 mg BID x 5d (Uvamin Retard / Macrofuran — avoid if eGFR <30 or late 3rd trimester) OR Fosfomycin 3 g single sachet (Monuril)
- Endocrinology & Vitamins:
  * Hypothyroidism -> Levothyroxine (Eltroxin / Euthyrox — take on empty stomach 30–60 min pre-breakfast, separate >=4h from PPIs/iron/calcium)
  * Hyperthyroidism (Endocrinology referral) -> Carbimazole (Carbazole) + Propranolol (Inderal) for symptom control
  * Vitamin D3 (Vidrop / Ossofortin / Davalindi) & Vitamin B12 (Neurobion / Milga / Depovit B12)
- Neurology, Musculoskeletal & Dermatology:
  * Peripheral Vertigo / BPPV -> Betahistine 16 mg TID or 24 mg BID (Betaserc / Verserc) + Epley maneuver
  * Analgesia (Costochondritis / Headache / Musculoskeletal) -> Paracetamol 500–1000 mg (Panadol / Abimol / Cetal — max 3–4 g/day, <=2 g/day in cirrhosis) OR Sumatriptan (Imigran / Sumigran) for acute migraine (avoid in CAD/uncontrolled HTN)
  * Early Herpes Zoster (Shingles, within 72h of rash) -> Valacyclovir 1 g TID x 7d (Valtrex / Valavir) OR Acyclovir 800 mg 5x/day x 7d (Zovirax / Lovir) — renally adjust in CKD!
`;
