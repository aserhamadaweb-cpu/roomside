/**
 * Specialized Egyptian Arabic GI Dialect & Rural (Fallahi / Sa'idi) Clinical Lexicon
 * Built specifically for Egyptian Gastroenterology & Hepatology outpatient clinics
 * inside Roomside.
 */

export const EGYPTIAN_RURAL_PHONETICS_GUIDE = `
Egyptian Arabic (Standard Urban + Rural Fallahi + Upper Egypt Sa'idi) Acoustic, Dialect & Diarization Guide:

1. STANDARD / URBAN EGYPTIAN (القاهري / السكندري / المصري العادي):
- Everyday urban patient phrasing: "معدتي بتولّع نار", "عندي ارتجاع جامد أول ما أنام على ضهري", "القولون هايج عليا مع التوتر والضغط", "حاسس بغثيان / نفسي مسدودة", "عندي انتفاخ فظيع بعد الأكل", "أخدت نيكسيوم / كونترولوك / موتيليوم / دوسباتالين ومفيش تحسن", "عملت تحليل جرثومة وطلع إيجابي", "بصحى بالليل على حموضة وشرقة", "عندي إمساك مزمن / إسهال متكرر".
- Code-switching: Urban Egyptian patients frequently mix English medical words into Egyptian Arabic ("عملت endoscopy", "باخد PPI", "عندي gastritis / IBS / reflux", "تحليل stool / CBC"). Capture these seamlessly!

2. DELTA / FALLAHI (فلاحي / أرياف المنوفية، الشرقية، الدقهلية، البحيرة، كفر الشيخ، الغربية):
- "ج" is pronounced hard /g/ ("بطني بتوجعني", "برجّع", "جنبي اليمين", "جسمي").
- "ق" is typically a glottal stop /ʔ/ ("الأكل بيقف" -> "بيأف", "قولون" -> "أولون", "قرحة" -> "أرحة") or hard /g/ near rural borders.
- Rural fillers & indirect expressions: "إكمنّي / إكمن" (because), "يادوبك" (barely), "خالص مالص" (completely), "يا دكتورنا / يا بيه / يا حاج", "البارحة / إمبارح", "معدتي حامية / بتغلي", "لقمة واحدة تشبّعني" (early satiety!), "هدومي وسعت عليا" (unintentional weight loss!).

3. UPPER EGYPT / SA'IDI (صعيدي — أسيوط، سوهاج، قنا، المنيا، بني سويف، الفيوم):
- "ق" is pronounced hard /g/ ("قولون" -> "جولون", "قرحة" -> "جرحة", "قيء" -> "جيء", "مش قادر أقوم" -> "مش جادر أجوم").
- Common phrases: "بدي أطرش / عايز أستفرغ" (nausea / urge to vomit), "بطني بتلوي عليّ" (severe colic), "زيطة في بطني" (loud bowel sounds/gas), "نفسي عافاها" (food aversion/anorexia), "هَمّان / دايخ" (fatigued/dizzy — screen for anemia/GI bleed!).

4. MULTI-PATIENT & MULTI-SPEAKER (2–5+ VOICES) ACOUSTIC VOICE RECOGNITION, DOCTOR vs. PATIENT SEPARATION & SIMULTANEOUS CROSSTALK UNTANGLING:
- Egyptian clinic visits frequently include the attending doctor PLUS 2, 3, or 4 people in the room (e.g., Husband & Wife both consulting as patients, Mother & Two Siblings, or Elderly Patient + Adult Son/Daughter interrupting and talking at the exact same time!).
- STEP 1 — BUILD AN ACOUSTIC VOICE FINGERPRINT FOR EVERY PERSON IN THE ROOM ("detectedVoices"):
  Differentiate speakers by combining 4 orthogonal cues — NEVER rely on volume alone:
  1) Acoustic Pitch (F0) & Vocal Timbre: Deep/baritone male vs. tenor/elderly/raspy male vs. adult female vs. young/child voice; speaking speed and vocal resonance.
  2) Microphone Proximity & Room Acoustics: Near-field direct desk voice (minimal room echo, crisp consonants — typically the attending doctor sitting right next to the microphone) vs. mid/far-field voices sitting across the desk or by the exam bed.
  3) Clinical & Conversational Pragmatics (Doctor vs. Patient):
     * "doctor" (Attending Doctor): Asks structured diagnostic questions ("بتشتكي من إيه؟", "من إمتى؟", "الألم بيزيد بعد الأكل؟", "بتاخد مسكنات؟", "وأنتي يا حاجة بتشتكي من إيه؟"), directs physical exam ("وريني بطنك", "خد نفس"), explains workup/orders ("هنعمل سونار / منظار / تحليل"), or repeats a patient's phrase as a clarifying question ("براز أسود؟ كام مرة؟"). NEVER misclassify the doctor's clarifying echo of a symptom as the patient!
     * "patient" (Primary Patient / Patient 1): Reports their own 1st-person bodily symptoms, pain, triggers, and medications ("أنا عندي...", "بطني...", "بقالي شهر..."), or gives short direct answers ("أيوة يا دكتور", "لأ مفيش", "بعد الأكل") — match short 1–2 word answers by VOICE TIMBRE & PITCH so a quiet patient's "أيوة" is never attached to the doctor!
     * "patient_2" (Second Patient in Same Visit): A SECOND distinct voice who is ALSO consulting for THEIR OWN 1st-person medical symptoms ("وأنا كمان يا دكتور...", "طب وأنا يا دكتور جنبي بيوجعني..."). IMPORTANT: If a spouse/relative BOTH answers a quick question about Patient 1 AND describes their OWN personal medical symptoms, ALWAYS assign them "patient_2" (NOT "companion")! Label clearly (e.g., "المريض الثاني" / "المريضة الثانية (الزوجة)").
     * "patient_3" (Third Patient in Same Visit): Use ONLY when a THIRD distinct person also reports their own personal medical complaint as a patient! Label clearly (e.g., "المريض الثالث").
     * "companion" (Family / Friend Collateral Voice): A distinct voice speaking in 3rd person ABOUT a patient ("والدي / أمي / جوزي / مراتي بياخد حقن مسكنة ومبيقولش", "هو خس جامد يا دكتور"). Label specifically whenever identifiable ("المرافق (الابن)", "المرافقة (الزوجة)", "المرافق").
  4) Arabic Grammatical Gender & Pronoun Clues: Masculine ("تعبان / حاسس / باخد") vs. Feminine ("تعبانة / حاسة / باخد / حامل") vs. 3rd-person ("هو تعبان / هي بتشتكي").

- STEP 2 — SIMULTANEOUS / OVERLAPPING SPEECH (CROSSTALK) DECOMPOSITION:
  * When 2 or 3 voices speak AT THE SAME TIME (e.g., the doctor is still asking a question while Patient 1 answers over them AND Patient 2 or a Companion chimes in simultaneously):
    1. NEVER merge two different voices into one transcript bubble, and NEVER drop the quieter voice!
    2. Untangle each simultaneous voice stream using pitch/timbre continuity and output EACH person's words as a SEPARATE consecutive turn in "transcript" (they may share the exact same timestamp, e.g. "00:14" and "00:14") with "isOverlap": true!
    3. Even when a speaker interrupts mid-sentence, split right at the voice change so the doctor's words stay strictly under "doctor" and each patient's words stay strictly under "patient" / "patient_2" / "patient_3" / "companion"!

- STEP 3 — STRICT PER-PATIENT SYMPTOM ATTRIBUTION ("attributionAr" & "attributionEn"):
  * Tag EVERY item in "importantPatientInfo" with the exact patient it belongs to ("المريض الأول", "المريضة الثانية (الزوجة)", "المريض الثالث", or "إفادة المرافق عن المريض الأول"). NEVER mix Patient 1's symptoms or medications into Patient 2's profile!
  * Listen across the entire dynamic range to recover soft, distant, elderly, or female voices sitting 2–3 meters from the desk; skip pure non-speech noise (cough, chair scrape, door, traffic) without ever inventing words.

5. STRICT SMALL-TALK & GREETING FILTER:
- Clinic greetings, prayers, and administrative chatter ("السلام عليكم، إزيك يا دكتورنا، عامل إيه، الحمد لله، اتفضل اقعد، ربنا يبارك فيك، الف سلامة عليك، استنى بره، الكشف، الروشتة") are NEVER clinical findings.
- Do NOT put greetings or small talk into "importantPatientInfo" and set "hasImportantInfo": false on greeting-only turns. Stay laser-focused on the patient's complaint, pain, timeline, triggers, meds, and alarm signs!
`;

export const EGYPTIAN_ARABIC_GI_GLOSSARY = `
Egyptian Arabic & Rural (Fallahi / Sa'idi) GI Patient Glossary:

1. UPPER GI, ESOPHAGUS & STOMACH:
- "فم المعدة / راس المعدة / قصاد صدري / تحت عضمة الصدر" -> Epigastrium / epigastric pain
- "حرقان / حموضة / نار طالعة على صدري / شياط في صدري / معدتي حامية بتغلي" -> Heartburn / retrosternal burning (GERD)
- "مية مرة / مية حادقة / ريق مر / حموضة بتطلع في بقي" -> Acid or bitter regurgitation / water brash
- "الأكل بيقف في صدري / بيقف في زوري / بيحشر / مش بيفوت / لازم أشرب وراه ميه" -> Solid-food dysphagia (CRITICAL ALARM if progressive)
- "نفسي غامة عليا / نفسي لايعة / حاسس إني هرجع / بدي أطرش / عايز أستفرغ / معدتي بتقلب" -> Nausea / feeling of impending vomiting
- "طرش / ترجيع / استرجاع / برجع كل اللي باكله" -> Vomiting / emesis (ALARM if persistent)
- "ترجيع دم / دم مسود / ترجيع بني زي تفل القهوة" -> Hematemesis / coffee-ground emesis (CRITICAL ALARM)
- "معدتي مقفولة / نفسي مسدودة / نفسي عافاها / لقمة واحدة تشبّعني" -> Anorexia / early satiety (ALARM if new/progressive)
- "تقل على معدتي / تخمة / الأكل قاعد على قلبي / مش بيتهضم" -> Post-prandial fullness / dyspepsia
- "ألم بيصحيني من النوم بعد الأكل بساعتين ويرتاح لما آكل لقمة" -> Classic duodenal ulcer pain pattern
- "ألم بيزيد أول ما آكل على طول" -> Gastric ulcer / biliary / mesenteric pain pattern
- "وجع بيلف على ضهري زي الحزام" -> Band-like epigastric pain radiating to back (Pancreatitis!)

2. LOWER GI, BOWEL & COLON:
- "بطني منفوخة زي الطبلة / غازات / كركبة / قرقرة / زيطة في بطني" -> Abdominal bloating, distension, borborygmi
- "مغص / تقطيع / عصرة في بطني / لوي في مصاريني" -> Colicky abdominal pain / cramping
- "الجنب الشمال تحت / أسفل البطن" -> LLQ / lower abdominal pain
- "حمامي ناشف / بطني ماسكة / إمساك / بقعد بالأيام مادخلش الحمام" -> Constipation
- "بطني سايبة / إسهال / مية / بجري على الحمام" -> Diarrhea / urgency
- "تعنية / حزق / بحس إني ماخلصتش" -> Tenesmus
- "براز أسود غامق زي الزفت / زي القطران" -> Melena / upper GI bleeding (CRITICAL ALARM)
- "دم في البراز / دم أحمر مع الحمام / مخاط ودم" -> Hematochezia / mucoid bloody stool (ALARM — IBD, malignancy, amebiasis/dysentery, hemorrhoids)
- "بواسير / شرخ / حرقان مع الحمام" -> Hemorrhoids / anal fissure

3. LIVER, BILIARY & RURAL EGYPT ENDEMIC GI CONTEXT:
- "الجنب اليمين فوق / تحت ضلوعي اليمين / بيسمّع في ضهري أو كتفي اليمين" -> RUQ biliary pain radiating to right scapula (Gallstones / Cholecystitis / Hepatic)
- "الصفرا / عيني اصفرت / جلدي أصفر / البول غامق زي الشاي" -> Jaundice / dark tea-colored urine (CRITICAL ALARM — obstructive jaundice / hepatitis)
- "براز فاتح زي الطين / أبيض" -> Pale / acholic clay-colored stools (CRITICAL ALARM — biliary obstruction!)
- "هرش في جسمي كله مع صفار" -> Generalized pruritus with jaundice (Cholestasis!)
- "بطني فيها مية / بطني كبرت فجأة / رجلي وارمة" -> Ascites & pedal edema (Decompensated liver cirrhosis — CRITICAL)
- "بلهارسيا / فيروس سي / سوفالدي / تليف الكبد / الطحال كبير / دوالي المريء / ربط دوالي" -> Schistosomiasis (Bilharzia), HCV (prior DAA therapy), Liver Cirrhosis, Splenomegaly, Esophageal Varices / prior band ligation (VERY high prevalence in rural Egypt!)
- "خسيت من غير دايت / وزني نزل / هدومي وسعت عليا / نشفت" -> Unintentional weight loss (CRITICAL ALARM)
- "هبوط / دوخة / نهجان / وشي أصفر / مش قادر أشتغل في الغيط / مش جادر أجوم" -> Exertional fatigue, pallor, dizziness (screen for Iron Deficiency Anemia / occult GI bleed)

4. TRIGGERS, DIET & HIGH-RISK MEDICATIONS IN EGYPT:
- "أكل مسبك / طبيخ تقيل / طشة / مقلي / سمين / دهون / شطة / مخلل / طعمية" -> Fatty, fried, rich, spicy, or salty food trigger
- "شاي تقيل على الريق / قهوة / سجاير / شيشة / معسل" -> Heavy tea on empty stomach, smoking/shisha (PUD / GERD / esophageal risk)
- "مسكنات / برشام للمفاصل / حقن مسكنة / فولتارين / كتافلام / بروفين / كيتوفان / ديكلوفين" -> NSAIDs (major cause of peptic ulcer & GI bleeding in Egyptian farmers!)
- "أسبرين / أسبوسيد / بلافيكس / ماريفان / سيولة" -> Antiplatelets / Anticoagulants (Aspirin, Clopidogrel, Warfarin — major GI bleed risk!)
- "فوار / فوار فواكه / مضاد حموضة / أوميبرازول / نيكسيوم / كونترولوك / بانتولوك" -> Effervescent antacids / PPIs
- "جرثومة المعدة" -> H. pylori
- "القولون / القولون العصبي" -> Irritable Bowel Syndrome (IBS)
- "منظار / سونار / أشعة تلفزيونية" -> Endoscopy (EGD/Colonoscopy) / Abdominal Ultrasound

5. SPOKEN ARABIC LAB, SONAR (ULTRASOUND) & ENDOSCOPY NUMBERS READ ALOUD IN CLINIC:
Patients or Dr. Mohamed frequently read paper labs or Sonar reports aloud during the recording — ALWAYS capture exact numeric values into "importantPatientInfo":
- CBC & Iron: "الهيموجلوبين / الأنيميا" (Hb g/dL), "الصفايح" (Platelets, e.g., "85 ألف" = 85,000/µL — critical cirrhosis/portal-HTN clue!), "كرات الدم البيضاء" (WBC), "مخزون الحديد / الفيريتين" (Ferritin ng/mL).
- Liver & Biliary Labs: "إنزيمات الكبد ALT / AST / SGPT / SGOT", "الصفرا الكلية والمباشرة" (Total & Direct Bilirubin mg/dL), "الفوسفاتيز القلوي ALP / GGT", "الزلال / الألبيومين" (Albumin g/dL), "السيولة INR / زمن البروثرومبين", "دلالات أورام الكبد AFP".
- Renal, Pancreatic & Stool Labs: "الكرياتينين" (Serum Creatinine mg/dL — critical CKD/contrast check!), "إنزيم البنكرياس Lipase / Amylase", "كالبروتكتين في البراز" (Fecal Calprotectin µg/g), "تحليل الجرثومة في البراز / النفس" (H. pylori Stool Antigen / UBT), "السكر التراكمي HbA1c".
- Spoken Sonar (Abdominal Ultrasound) Findings: "الكبد متليف / خشن / دهني" (Cirrhosis / coarse echotexture / steatosis), "بؤرة في الكبد ... سم/مللي" (Focal hepatic lesion — check HCC!), "الطحال متضخم ... سم" (Splenomegaly; >13 cm), "الوريد البابي ... مللي / جلطة بالوريد البابي" (Portal vein >13 mm / PVT), "القناة المرارية الرئيسية ... مللي" (CBD diameter; >6–7 mm = dilated!), "جدار المرارة سميك / حصوات مرارة" (GB wall >3–4 mm / gallstones), "استسقاء بسيط / متوسط / شديد" (Mild/moderate/tense ascites).
- Comorbidities & Special States: "حامل في الشهر ... / برضّع" (Pregnancy / lactation), "قصور في الكلى / غسيل كلوي" (CKD / dialysis), "دعامة في القلب" (Coronary stent on antiplatelets), "بروستاتا / مياه زرقاء" (BPH / glaucoma).

6. HEAVY / UNCLEAR / MUMBLING ACCENT & CONFUSING RAMBLING PATIENT DECODER:
Real Egyptian outpatient patients often speak with heavy/unclear rural accents, mumble (elderly/toothless/weak voice), ramble in long confusing stories, contradict themselves, or use vague lay expressions instead of clear medical words:
- Phonetic & Slurred-Speech Reconstruction (Decode Real Intended Words Without Inventing Symptoms):
  * Swallowed/merged syllables & consonant shifts: "ق" -> /ʔ/ (Fallahi/Urban) or /g/ (Sa'idi/Bedouin); "ج" -> /g/ (Cairo/Delta) or /dʒ/ (Upper Egypt/Nubia/Sinai); "ث/ذ/ظ" -> /s/t/z/d/ ("تلاتة، ده، ضهري").
  * Common slurred/vague rural phrases: "كتمة / خنقة / حجر قاعد على صدري / قلبي مقبوض" (epigastric fullness/GERD vs. Cardiac Angina vs. Anxiety — clarify!), "مهدود / همّان / مقتول / مش شايل نفسي / الدنيا بتسود في عيني" (severe fatigue/orthostasis -> screen for Anemia/GI bleed/Thyroid/Depression!), "نفسي جازعة / بتغم عليا / مرار في بقي / مية صفرا بتطلع" (nausea/acid-bile regurgitation!), "بطني سايحة / مصاريني بتلعب / زيطة وكركبة / منفوخة زي القربة" (diarrhea/borborygmi/bloating!), "باخد حباية للعضم / حقنة للركب / شريط أخضر / كبسولة قبل الفطار / فوار من الصيدلية" (decode likely NSAIDs/PPIs/antacids and prompt Dr. Mohamed to ask the exact drug name/box!).
- Confusing / Rambling / Contradictory Patient Untangling Rules:
  1. STRIP STORY FLUFF: Ignore tangential stories (weddings, neighbors, traffic, family gossip) and pull out ONLY real clinical facts (symptoms, timeline, triggers, meds, red flags, pertinent negatives).
  2. SEPARATE TIMELINES: Clearly distinguish OLD past history ("من عشر سنين كان عندي...") from the NEW active complaint ("من تلات أيام بس...").
  3. RESOLVE SELF-CONTRADICTIONS HONESTLY: Egyptian patients often say "مفيش ترجيع" then 20 seconds later say "بس الصبح برجع مية صفرا مرة", or say "مباخدش أدوية" then mention "حقن فولتارين للركب". Capture BOTH facts accurately, recognize the hidden positive finding (regurgitation / NSAID use!), and generate a sharp clarifying question for Dr. Mohamed!
  4. ANATOMICAL AMBIGUITY: Patients frequently say "قلبي" or "صدري" when pointing to the epigastrium, or say "معدتي" for the entire lower abdomen/flank. Use surrounding triggers (food vs. exertion vs. urination vs. mood/stress) to localize the true organ system accurately!
`;
