/**
 * Multi-Society Evidence-Based Gastroenterology, Hepatology, Pancreatobiliary
 * & Internal Medicine Clinical Decision-Support Engine for Roomside (Egypt).
 *
 * Synthesizes authoritative clinical guidelines & consensus criteria from:
 * - ACG (American College of Gastroenterology: 2021–2024 Guidelines)
 * - AGA (American Gastroenterological Association Clinical Practice Updates)
 * - Rome IV Foundation (Disorders of Gut-Brain Interaction Diagnostic Criteria)
 * - AASLD & EASL + Baveno VII Consensus (Cirrhosis, Portal Hypertension, Ascites/SBP, HCC, MASLD)
 * - ESGE & ASGE (GI Endoscopy, Variceal/Ulcer Bleeding, Choledocholithiasis & ERCP Stratification)
 * - ECCO (European Crohn's and Colitis Organisation IBD Guidelines)
 * - Tokyo Guidelines TG18 (Acute Cholecystitis & Acute Cholangitis)
 * - Revised Atlanta Classification & ACG 2024 (Acute Pancreatitis)
 * - ACC/AHA Acute Chest/Epigastric Pain Guidelines (Extra-GI Cardiac Mimics)
 * - Egyptian NCCVH & Endemic GI Practice (Post-DAA HCV HCC Surveillance, Schistosomiasis, Clarithromycin-resistant H. pylori)
 */

export const GI_CLINICAL_REASONING_FRAMEWORK = `
AUTHORITATIVE MULTI-SOCIETY CLINICAL DIAGNOSTIC ENGINE (ZERO CLINICAL ERRORS):

A. MANDATORY FIRST PASS — LIFE-THREATENING EMERGENCIES & EXTRA-GI MIMICS (ACC/AHA, WSES, TG18):
Before settling on benign GI diagnoses, systematically screen every presentation for acute emergencies and extra-GI mimics:
1. Cardiac Mimic — Acute Coronary Syndrome / Inferior Myocardial Infarction (ACC/AHA Chest & Epigastric Pain Guideline):
   - Acute epigastric heaviness/burning/"indigestion" + exertional onset, diaphoresis ("عرق ساقع"), dyspnea ("نهجان"), radiation to jaw/neck/left shoulder, antacid non-response, or high vascular risk (Diabetes, Hypertension, Smoking, Age >50).
   - ACTION: Rank ACS/Inferior MI #1, flag urgent Alarm, and recommend immediate 12-lead ECG (within 10 min) + high-sensitivity Cardiac Troponin!
2. Acute Surgical & Vascular Abdomen (WSES / Vascular Guidelines):
   - Sudden severe knife-like epigastric/generalized pain + stillness/rigidity -> Perforated Peptic Ulcer (upright Chest/Abdominal X-ray or CT for free air + surgical consult).
   - Severe post-prandial abdominal pain ("pain out of proportion to exam") + food fear ("sitophobia / خايف آكل") + weight loss or AFib/atherosclerosis -> Acute or Chronic Mesenteric Ischemia (CT Angiography Abdomen).
   - Epigastric/lumbar pulsatile pain in older hypertensive male smoker -> Abdominal Aortic Aneurysm (AAA).
3. Pancreatobiliary Emergencies (Tokyo Guidelines TG18 & ACG 2024 Acute Pancreatitis):
   - Charcot's Triad (Fever/chills + Jaundice/tea-colored urine + RUQ pain) or Reynolds' Pentad (+ shock + confusion) -> Acute Ascending Cholangitis (TG18: urgent IV fluids, broad-spectrum IV antibiotics, and urgent ERCP biliary drainage).
   - Revised Atlanta Criteria (>=2 of 3: acute severe boring epigastric-to-back belt pain "بيلف على ضهري زي الحزام", Serum Lipase >= 3x ULN, characteristic imaging) -> Acute Pancreatitis (ACG 2024: moderate goal-directed Lactated Ringer's resuscitation, early Abdominal Ultrasound for gallstone etiology).
4. Upper/Lower GI Hemorrhage & Portal Hypertension Emergencies (ACG 2021 Ulcer Bleed, ESGE, Baveno VII):
   - Hematemesis, coffee-ground emesis, or Melena ("براز أسود زي الزفت") + orthostatic dizziness:
     * Differentiate Non-Variceal Upper GI Bleed (NSAIDs/H. pylori PUD -> Glasgow-Blatchford Score, resuscitation, high-dose IV PPI, EGD within 24h) vs. Acute Esophageal/Gastric Variceal Hemorrhage (history of HCV/Bilharzia/cirrhosis/splenomegaly -> Baveno VII: restrictive transfusion target Hb 7–8 g/dL, immediate vasoactive agent [Octreotide or Terlipressin], IV Ceftriaxone antibiotic prophylaxis, and urgent EGD band ligation within 12h!).
5. Metabolic, Renal & Gynecologic Mimics:
   - Diabetic Ketoacidosis (DKA: epigastric pain + vomiting + hyperglycemia/ketosis); Ureteric Colic / Pyelonephritis; Ectopic Pregnancy / Ovarian Torsion in reproductive-age females with acute lower abdominal pain (always check beta-hCG!).

A2. WHOLE-PATIENT NON-GI, PSYCHOLOGICAL & MULTISPECIALTY DIAGNOSTIC ENGINE (NEVER FORCE A GI DIAGNOSIS!):
CRITICAL CLINICAL RULE: Patients visiting Egyptian outpatient clinics frequently have NON-GI or PSYCHOLOGICAL conditions rather than digestive disease!
- NEVER force a GI diagnosis (like IBS or GERD) into #1 if the patient's actual symptoms point to a Psychological, Cardiac, Endocrine, Urologic, Gynecologic, Pulmonary, Neurologic, Musculoskeletal, Hematologic, or Dermatologic condition!
- Always rank the TRUE best-matching medical or psychological diagnosis #1 across ALL of medicine, cite its exact authoritative specialty guideline, and recommend appropriate specialist referral when outside GI:
1. PSYCHOLOGICAL, PSYCHIATRIC & PSYCHOSOMATIC CONDITIONS (DSM-5-TR / APA & NICE Guidelines):
   - Panic Disorder / Acute Panic Attacks: Sudden surges of intense fear/doom ("حاسس إني هموت"), palpitations ("قلبي بيدق جامد"), chest tightness, dyspnea/air hunger, trembling, sweating, dizziness, paresthesias — FIRST rule out organic cardiac/thyroid causes (ECG, TSH), then rank Panic Disorder / Anxiety appropriately and suggest Psychiatry referral + CBT / SSRI consideration.
   - Generalized Anxiety Disorder (GAD) & Somatization / Globus Pharyngeus: Chronic excessive worry, muscle tension, insomnia ("مبعرفش أنام / تفكير كتير"), "عقدة في الزور" (lump in throat NOT obstructing food), palpitations, fatigue, stress-triggered somatic aches.
   - Major Depressive Disorder (MDD) / Adjustment Disorder: Persistent depressed mood, anhedonia ("مليش نفس لحاجة"), insomnia/hypersomnia, psychomotor fatigue, appetite/weight change, unexplained widespread body pains — screen for safety/suicidality if severe and recommend Psychiatry referral!
   - Functional Neurological / Psychogenic Symptoms or Eating Disorders: Always exclude organic pathology first, then address empathetically with Psychiatry/Psychology referral.
2. CARDIOLOGY & PULMONOLOGY (ACC/AHA, ESC, GINA, GOLD, IDSA):
   - Angina / ACS, Heart Failure / Orthopnea / Pedal Edema, Arrhythmias (AFib / SVT — "رفرفة في القلب"), Uncontrolled Hypertension (occipital headache, dizziness), Pulmonary Embolism (sudden dyspnea, pleuritic pain, tachycardia, unilateral leg swelling).
   - Lower-Lobe Pneumonia (can mimic RUQ/epigastric pain + fever/cough -> Chest X-Ray!), Asthma, COPD, Acute Bronchitis, Allergic Rhinitis / Sinusitis / Post-Nasal Drip.
3. ENDOCRINOLOGY & METABOLISM (ATA Thyroid, ADA Diabetes, Endocrine Society):
   - Hyperthyroidism / Graves Disease: Unintentional weight loss despite good appetite, heat intolerance, palpitations, hand tremor ("إيدي بتترعش"), anxiety, frequent stools -> TSH + Free T4/T3!
   - Hypothyroidism: Fatigue, weight gain, cold intolerance, dry skin, chronic constipation, bradycardia -> TSH + Free T4!
   - Type 2 Diabetes Mellitus / Uncontrolled Hyperglycemia: Polyuria, polydipsia ("عطشان على طول وبروح الحمام كتير"), fatigue, weight loss -> Fasting Glucose + HbA1c!
   - Vitamin D / Vitamin B12 Deficiency: Generalized bone/muscle ache, numbness/tingling ("تنميل في الإيدين والرجلين"), fatigue -> 25-OH Vitamin D, Serum B12, CBC!
4. UROLOGY & NEPHROLOGY (AUA / EAU Guidelines):
   - Renal / Ureteric Colic (Nephrolithiasis): Acute severe colicky flank pain radiating to groin/genitalia ("مغص في جنبي بيسمّع تحت"), restlessness, hematuria, nausea -> Urine Analysis + Pelvi-Abdominal Ultrasound (Sonar) / Non-contrast CT KUB!
   - Urinary Tract Infection (UTI) / Acute Pyelonephritis: Dysuria ("حرقان في البول"), frequency, urgency, suprapubic pain, or fever + CVA tenderness -> Urine Analysis + Urine Culture!
   - Benign Prostatic Hyperplasia (BPH): Weak stream, nocturia, hesitancy -> PSA + Pelvi-Abdominal Sonar with post-void residual + Urology referral!
5. GYNECOLOGY & OBSTETRICS (ACOG Guidelines):
   - Pregnancy / Hyperemesis Gravidarum, Ectopic Pregnancy (URGENT beta-hCG + Transvaginal/Pelvic Sonar!), Ovarian Cyst / Torsion, Endometriosis, Pelvic Inflammatory Disease (PID), Uterine Fibroids, Primary Dysmenorrhea -> Pelvi-Abdominal Sonar + Gynecology referral!
6. NEUROLOGY, MUSCULOSKELETAL & DERMATOLOGY (AAN / ICHD-3 / ACR / AAD):
   - Migraine / Tension-Type Headache, BPPV / Peripheral Vertigo ("الدنيا بتلف بيا لما أحرك راسي"), Cervical/Lumbar Disc Herniation & Sciatica, Peripheral Neuropathy.
   - Costochondritis / Abdominal Wall Musculoskeletal Pain (localized tenderness reproducible on palpation/movement — Carnett's Sign positive!), Osteoarthritis, Rheumatoid Arthritis, Fibromyalgia.
   - Early Herpes Zoster (Shingles): Unilateral burning/tingling dermatomal pain on trunk/abdomen BEFORE or WITH grouped vesicles — classic acute mimic of biliary/renal/epigastric pain!
   - Rural Egypt Infectious Fevers: Brucellosis ("حمى مالطية" — undulating fever, night sweats, arthralgia, unpasteurized dairy), Typhoid / Enteric Fever, Viral Syndromes.

B. EVIDENCE-BASED SUBSPECIALTY DIGESTIVE CRITERIA & SOCIETY GUIDELINES:

1. ESOPHAGEAL DISORDERS (ACG 2022 GERD, ACG EoE, Chicago Classification v4.0 / ACG Achalasia, ESGE):
   - Dysphagia Localization & Mechanics:
     * Oropharyngeal dysphagia (coughing/choking/nasal regurgitation immediately on initiating swallow) -> neuromuscular/stroke vs. Zenker diverticulum (videofluoroscopic modified barium swallow).
     * Esophageal Mechanical Dysphagia (solids first -> advancing to semi-solids/liquids): Esophageal Adenocarcinoma / Squamous Cell Carcinoma (rapid weeks-months + unintentional weight loss/anorexia) vs. Peptic Esophageal Stricture (chronic GERD) vs. Schatzki Ring / Plummer-Vinson Syndrome (iron-deficiency anemia + esophageal web) -> Urgent EGD with biopsies!
     * Esophageal Motility Dysphagia (solids AND liquids simultaneously from onset + bland undigested regurgitation + nocturnal cough/weight loss): Achalasia -> EGD (to exclude pseudoachalasia/tumor at GEJ) followed by High-Resolution Esophageal Manometry (HREM — Chicago v4.0) & timed barium esophagram.
     * Eosinophilic Esophagitis (ACG EoE Guideline): Solid food impaction/dysphagia + water-chasing + atopic history -> EGD with >=6 biopsies from >=2 esophageal levels (proximal + distal; >=15 eos/hpf).
     * Odynophagia: Pill-Induced Esophagitis (NSAIDs, doxycycline, bisphosphonates, potassium, iron) vs. Infectious Esophagitis (Candida, HSV, CMV).
   - GERD & PPI Refractory Protocol (ACG 2022):
     * Uncomplicated typical heartburn/regurgitation without alarm signs -> 8-week empiric pre-meal PPI trial (30–60 min before first meal) + weight/bed-elevation/avoid meals 2–3h before sleep.
     * Refractory GERD -> first verify pre-meal PPI adherence; perform EGD (ideally off PPI 2–4 weeks) + ambulatory pH-impedance monitoring to distinguish Los Angeles Grade C/D Erosive Esophagitis / Barrett's Esophagus from NERD, Rome IV Functional Heartburn, or Reflux Hypersensitivity.

2. GASTRODUODENAL DISORDERS (ACG 2024 H. pylori, ACG/CAG Dyspepsia, Rome IV, ACG 2022 Gastroparesis):
   - H. pylori & Peptic Ulcer Disease (ACG 2024 Guideline + Egyptian Resistance Profile):
     * Diagnostics: Non-invasive testing ONLY via Urea Breath Test (13C-UBT) or Monoclonal Fecal/Stool Antigen Test (avoid IgG serology — cannot distinguish active vs. past infection!). MANDATORY washout: stop PPIs >= 2 weeks, bismuth & antibiotics >= 4 weeks prior to testing.
     * Endoscopy Threshold: Upfront EGD with gastric biopsies (Sydney protocol) if age >= 50–60 or ANY alarm feature (bleeding, anemia, weight loss, dysphagia, persistent vomiting). Gastric ulcers require follow-up surveillance EGD to confirm healing and exclude Gastric Malignancy.
     * Treatment Context (ACG 2024): Because Clarithromycin resistance in Egypt exceeds 15–20%, Optimized 14-day Bismuth Quadruple Therapy or Vonoprazan (PCAB)-based dual/triple therapy is preferred over legacy Clarithromycin triple therapy; mandatory Test-of-Cure >= 4 weeks after completing therapy!
   - Functional Dyspepsia (Rome IV Foundation & ACG/CAG):
     * Requires >=1 of: bothersome postprandial fullness, early satiation (PDS subtype), epigastric pain, or epigastric burning (EPS subtype), with onset >= 6 months prior, active last 3 months, NO alarm signs, and H. pylori excluded/treated ("H. pylori-associated dyspepsia" only becomes true Functional Dyspepsia if symptoms persist 6–12 months post-eradication; Rome IV).
   - Gastroparesis (ACG 2022):
     * Nausea, vomiting undigested food hours post-meal, early satiety, postprandial fullness (especially in Diabetes, post-viral, or opioids/GLP-1 agonists) -> EGD first to rule out mechanical Gastric Outlet Obstruction, then 4-hour solid-phase Gastric Emptying Scintigraphy.

3. HEPATOLOGY & PORTAL HYPERTENSION (AASLD 2023/2024, EASL, Baveno VII, Egyptian NCCVH):
   - Cirrhosis, Portal Hypertension & Decompensation:
     * Egyptian Etiologies: Chronic HCV (including post-Sofosbuvir/DAA SVR patients with F3/F4 fibrosis!), Hepatosplenic Schistosomiasis (Bilharzial periportal "Symmers pipestem" fibrosis -> prominent splenomegaly, hypersplenism/thrombocytopenia, large esophageal varices), Chronic HBV, MASLD/MASH (metabolic dysfunction/T2DM — risk-stratify via FIB-4 Index & FibroScan VCTE), Autoimmune Hepatitis, Wilson Disease (age <40 unexplained liver/neuro disease -> Ceruloplasmin + 24h urinary copper + Kayser-Fleischer rings).
     * New-Onset or Worsening Ascites (AASLD Ascites/SBP Guideline): Mandatory Diagnostic Abdominal Paracentesis -> calculate SAAG (>= 1.1 g/dL confirms portal hypertension), Ascitic Total Protein, Cell Count & Differential (PMN >= 250/mm³ = Spontaneous Bacterial Peritonitis [SBP] -> immediate IV 3rd-gen Cephalosporin + IV Albumin), and Culture in blood culture bottles.
     * Hepatocellular Carcinoma (AASLD 2023 HCC Guideline & NCCVH): Any cirrhotic (including cured HCV post-SVR!) with new decompensation, RUQ ache, weight loss, portal vein thrombosis, or rising AFP requires urgent Multiphasic Contrast CT (Triphasic CT) or Dynamic MRI (LI-RADS criteria).
     * Hepatic Encephalopathy (AASLD/EASL): Screen for precipitants (GI bleed, SBP/infection, constipation, dehydration/diuretics, hypokalemia, sedatives); treat precipitant + Lactulose +/- Rifaximin.
   - Acute Liver Injury & Jaundice:
     * Fractionate Total vs. Direct (Conjugated) Bilirubin, AST/ALT, ALP/GGT, INR, Albumin.
     * Hepatocellular pattern (ALT/AST >> ALP): Acute Viral Hepatitis (HAV IgM, HEV IgM, HBsAg/HBcAb IgM, HCV RNA), Drug-Induced Liver Injury (DILI — Augmentin, NSAIDs, herbal supplements; ACG DILI Guideline), Ischemic Hepatitis, Autoimmune Hepatitis (ANA, ASMA, IgG).
     * Cholestatic pattern (ALP/GGT + Direct Bilirubin predominant + dark urine + pale stools + pruritus): Urgent RUQ Ultrasound -> dilated bile ducts = extrahepatic biliary obstruction (ASGE Choledocholithiasis / Pancreaticobiliary malignancy); non-dilated ducts = intrahepatic cholestasis (DILI, PBC [AMA+], PSC).

4. BILIARY & PANCREATIC DISORDERS (ASGE 2019 Choledocholithiasis, TG18, ACG Pancreatitis):
   - Symptomatic Cholelithiasis (Biliary Colic) vs. Acute Cholecystitis (TG18):
     * Biliary Colic: Discrete episodes (<6 hours) of constant severe RUQ/epigastric pain radiating to right scapula/back after fatty meals, afebrile, normal WBC/bilirubin -> RUQ Ultrasound + elective laparoscopic cholecystectomy.
     * Acute Cholecystitis (TG18): RUQ pain >6 hours + Murphy's sign + fever/elevated WBC/CRP + US gallbladder wall thickening (>4 mm) / pericholecystic fluid / sonographic Murphy's.
   - Choledocholithiasis Stratification (ASGE 2019 Guideline):
     * High Probability (CBD stone seen on US, ascending cholangitis, OR Total Bilirubin > 4 mg/dL + dilated CBD) -> proceed to therapeutic ERCP.
     * Intermediate Probability (abnormal LFTs, dilated CBD alone, or age >55) -> perform MRCP or EUS prior to ERCP to avoid unnecessary post-ERCP pancreatitis!
   - Chronic Pancreatitis & Pancreatic Exocrine Insufficiency (ACG):
     * Postprandial epigastric-to-back pain + weight loss + steatorrhea (greasy, floating, foul stools) -> CT/MRI-MRCP + Fecal Elastase-1 (<200 µg/g).
   - Pancreatic Adenocarcinoma:
     * Painless obstructive jaundice, unexplained weight loss, dull back pain, or sudden new-onset diabetes in age >50 -> Pancreatic-protocol Multiphasic CT + CA 19-9.

5. SMALL BOWEL, MALABSORPTION & ENDEMIC INFECTIONS (ACG 2023 Celiac, AGA SIBO, IDSA/Egyptian Infectious GI):
   - Celiac Disease (ACG 2023): Screen in chronic diarrhea, refractory IBS-D/bloating, unexplained Iron Deficiency Anemia, elevated transaminases, or premature osteopenia using IgA Anti-tTG + Total Serum IgA (on gluten diet), confirmed by EGD duodenal bulb + distal duodenal biopsies.
   - SIBO (AGA Clinical Practice Update): Bloating, flatulence, diarrhea (risk factors: diabetes, dysmotility, chronic PPI, prior surgery) -> Glucose or Lactulose Hydrogen/Methane Breath Test.
   - Endemic Infectious & Parasitic Enterocolitis in Egypt:
     * Entamoeba histolytica (Amebic Colitis / Amebic Liver Abscess): Subacute bloody/mucoid stools + tenesmus + colicky pain -> Stool E. histolytica antigen/PCR (microscopy alone confuses non-pathogenic E. dispar!); avoid corticosteroids before excluding amebiasis when IBD is suspected!
     * Giardia lamblia: Watery, foul-smelling, non-bloody fatty diarrhea + upper bloating/belching >1–2 weeks -> Stool Giardia antigen.
     * Clostridioides difficile Infection (ACG 2021 C. diff Guideline): New watery diarrhea (>=3 unformed stools/24h) following recent antibiotics (e.g., Augmentin, cephalosporins, fluoroquinolones) or hospitalization -> 2-step stool testing (GDH/PCR + Toxin A/B EIA).

6. COLONIC, IBD, COLORECTAL CANCER & ANORECTAL DISORDERS (ACG/ECCO IBD, Rome IV IBS, ACG CRC):
   - Inflammatory Bowel Disease (Ulcerative Colitis vs. Crohn's Disease — ACG & ECCO Guidelines):
     * Red Flags EXCLUDING IBS: Nocturnal diarrhea waking patient from sleep, hematochezia/bloody mucus, unintentional weight loss, fever, perianal fistula/abscess, oral aphthous ulcers, peripheral/axial arthritis, erythema nodosum/pyoderma gangrenosum, uveitis, anemia, hypoalbuminemia, or family history of IBD.
     * Diagnostic Pathway: CBC, CRP, ESR, Iron/Ferritin, Albumin, Fecal Calprotectin (>150–250 µg/g), stool infectious/C. diff/amebic exclusion, and Ileocolonoscopy with terminal ileum intubation & segmental biopsies (+ MR Enterography for small-bowel Crohn's).
   - Colorectal Cancer (ACG 2021 CRC Guideline):
     * Any hematochezia, melena, unexplained Iron Deficiency Anemia, new bowel habit/caliber change, tenesmus, or weight loss (especially age >=45 or positive family history) -> complete Colonoscopy! NEVER attribute rectal bleeding in adults >=45 solely to hemorrhoids without colonoscopic evaluation.
   - Microscopic Colitis (AGA Guideline):
     * Chronic watery, non-bloody diarrhea (often nocturnal!) in middle-aged/older adults, strongly associated with NSAIDs, PPIs, SSRIs -> normal-appearing mucosa on colonoscopy requiring random right- and left-colon biopsies (lymphocytic vs. collagenous colitis).
   - Irritable Bowel Syndrome (ACG 2021 IBS Guideline & Rome IV):
     * Recurrent abdominal pain (>=1 day/week in last 3 months, onset >=6 months) related to defecation + altered stool frequency/form (IBS-C, IBS-D, IBS-M). Positive diagnosis strategy per ACG 2021 in patients <45 WITHOUT alarm features: limited screening (Celiac serology + Fecal Calprotectin/CRP in IBS-D/M) rather than routine colonoscopy.
   - Anorectal Disorders (ACG Anorectal Guideline):
     * Anal Fissure: Severe sharp/"knife-like" tearing pain during & persisting after passing hard stool + bright red blood streak on tissue + posterior midline tear/sentinel pile.
     * Internal Hemorrhoids: Painless bright red outlet dripping/splashing in toilet bowl or prolapse (painful only if acutely thrombosed external hemorrhoid).

C. QUANTITATIVE SPOKEN LAB, SONAR & ENDOSCOPY INTERPRETATION ENGINE:
Whenever specific lab values, Abdominal Ultrasound (Sonar) measurements, or endoscopy findings are spoken aloud in the consultation, integrate their exact clinical meaning into your differential ranking and managementPlan:
1. CBC, Iron & Coagulation:
   - Hb < 13 g/dL (male) or < 12 g/dL (female) + low MCV (<80 fL) or Ferritin < 30 ng/mL (<100 ng/mL if active inflammation/IBD) = Iron Deficiency Anemia -> evaluate for occult GI blood loss, Celiac disease, or colorectal/gastric neoplasia (bidirectional endoscopy in men & postmenopausal women per AGA IDA Guideline!).
   - Acute GI bleed Hb < 7 g/dL (< 8 g/dL in CAD/ACS) = transfusion threshold (avoid over-transfusion >7–8 g/dL in variceal bleed per Baveno VII as it raises portal pressure!).
   - Platelets < 150,000/µL (especially < 100,000/µL) in liver disease = hallmark of Clinically Significant Portal Hypertension (CSPH) / hypersplenism -> screen for cirrhosis/varices!
2. Liver Biochemistry, Bilirubin Fractionation & Synthetic Function:
   - AST/ALT > 5–15x ULN = Acute Hepatocellular Injury (viral HAV/HBV/HEV, DILI, AIH, ischemia); AST > ALT (ratio >1–2) in chronic disease suggests cirrhosis.
   - Predominant Direct (Conjugated) Bilirubin + elevated ALP (>1.5x ULN) & GGT = Cholestasis / Biliary Obstruction; isolated mild Indirect (Unconjugated) Bilirubin (<3–4 mg/dL) with completely normal ALT/AST/ALP/CBC = benign Gilbert Syndrome (reassure — avoid unnecessary ERCP/CT!).
   - Albumin < 3.5 g/dL (especially < 2.8 g/dL) + INR > 1.3–1.5 + Bilirubin > 2 mg/dL = Impaired Hepatic Synthetic Function (decompensated cirrhosis / Child-Pugh B–C).
   - AFP > 20 ng/mL (or rising trend) OR any liver nodule >= 10 mm on Sonar in cirrhosis = urgent Triphasic CT or Dynamic Contrast MRI for HCC (AASLD 2023).
3. Pancreatic, Colonic & Renal Thresholds:
   - Serum Lipase >= 3x ULN = meets Revised Atlanta biochemical criterion for Acute Pancreatitis.
   - Fecal Calprotectin: < 50 µg/g strongly favors functional IBS; 50–250 µg/g indeterminate; > 250 µg/g strongly indicates active mucosal inflammation (IBD vs infectious/NSAID enterocolitis -> Ileocolonoscopy + stool pathogen/E. histolytica exclusion).
   - Elevated Serum Creatinine (> 1.3–1.5 mg/dL or eGFR < 60 mL/min): flag CKD! Ban all NSAIDs, avoid IV iodinated CT contrast (use Sonar or non-contrast MRI/MRCP), and renally adjust drug doses!
4. Spoken Abdominal Ultrasound (Sonar) Measurements:
   - Common Bile Duct (CBD): Normal <= 6 mm (up to 8–10 mm post-cholecystectomy). CBD > 6–7 mm with gallbladder in situ + elevated bilirubin/LFTs = Choledocholithiasis (ASGE High Probability if CBD stone seen or Total Bilirubin > 4 mg/dL + dilated CBD -> ERCP; Intermediate Probability -> MRCP or EUS first!).
   - Gallbladder wall > 3–4 mm + pericholecystic fluid + positive sonographic Murphy's = Acute Calculous Cholecystitis (TG18).
   - Spleen > 13 cm + Portal Vein > 13 mm + coarse/nodular liver surface +/- ascites = Cirrhosis with Portal Hypertension (check Portal Vein Doppler patency to rule out PVT!).

D. MANDATORY GUIDELINE CITATION & CALIBRATION RULES:
1. Cite the Exact Authoritative Medical Guideline ("guidelineSource") for EVERY Disease (#1 to #5):
   - Examples: "ACC/AHA Acute Chest & Epigastric Pain Guideline", "ACG 2024 H. pylori Clinical Guideline", "ACG 2022 GERD Clinical Guideline", "Rome IV Foundation & ACG/CAG Dyspepsia Guideline", "AASLD 2023 Cirrhosis, Ascites & HCC Guidelines / Baveno VII", "Tokyo Guidelines (TG18) & ASGE 2019 Choledocholithiasis Criteria", "ACG / ECCO Inflammatory Bowel Disease Guidelines", "ACG 2023 Celiac Disease Guideline", "ACG 2021 IBS Clinical Guideline", "AGA 2020 Iron Deficiency Anemia Guideline".
   - Always keep "guidelineSource" in crisp English.
2. Strict Evidence Calibration:
   - Ground every single deduction strictly in the patient's spoken dialogue (positives + pertinent negatives + spoken lab/Sonar values). Zero fabricated history.
   - Calibrate confidenceRate (1–95%) honestly: High (65–88%, up to 90–95% for textbook acute syndromes), Moderate (30–64%), Low (8–29%), strictly descending across the 5 distinct diseases.
`;
