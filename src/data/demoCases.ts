import type {
  ClinicalAnalysis,
  ImportantPatientInfo,
  LanguageMode,
  LiveSuggestedAction,
  LiveSuggestedQuestion,
  TranscriptLine,
} from "@/types/clinical";

export interface DemoCase {
  id: "alarm" | "routine";
  label: string;
  shortTag: string;
  transcript: TranscriptLine[];
  importantPatientInfo: ImportantPatientInfo[];
  liveQuestions: LiveSuggestedQuestion[];
  liveActions: LiveSuggestedAction[];
  analysis: ClinicalAnalysis;
}

const ALARM_IMPORTANT_INFO: ImportantPatientInfo[] = [
  {
    id: "ai-1",
    summaryEn: "Solid food feels stuck in chest for 3 months",
    summaryAr: "صعوبة بلع للأطعمة الصلبة (Solid-food dysphagia) منذ 3 أشهر",
    quoteAr: "بقالي ٣ شهور بحس إن الأكل الناشف بيقف في صدري ومش بينزل بسهولة",
    category: "alarm",
    timestamp: "00:08",
    appearsAtLine: 2,
  },
  {
    id: "ai-2",
    summaryEn: "Progressive worsening — now needs water even for soft foods",
    summaryAr: "تفاقم تدريجي في الأعراض مع الحاجة لشرب الماء مع الأطعمة اللينة",
    quoteAr: "بيزيد مع الوقت، دلوقتي حتى الأكل الطري لازم أشرب وراه ميه عشان ينزل",
    category: "alarm",
    timestamp: "00:22",
    appearsAtLine: 4,
  },
  {
    id: "ai-3",
    summaryEn: "Unintentional 7 kg weight loss over 3 months + reduced appetite",
    summaryAr: "فقدان وزن غير مبرر بمقدار 7 كجم خلال 3 أشهر مع فقدان شهية (Anorexia)",
    quoteAr: "خسيت حوالي ٧ كيلو في الـ ٣ شهور دول، ونفسي مسدودة شوية عن الأكل",
    category: "alarm",
    timestamp: "00:36",
    appearsAtLine: 6,
  },
  {
    id: "ai-4",
    summaryEn: "Longstanding history of chest heartburn",
    summaryAr: "تاريخ مرضي قديم من حرقة الصدر (Chronic heartburn)",
    quoteAr: "وكمان عندي حرقان قديم في صدري",
    category: "symptom",
    timestamp: "00:38",
    appearsAtLine: 6,
  },
];

const ROUTINE_IMPORTANT_INFO: ImportantPatientInfo[] = [
  {
    id: "ri-1",
    summaryEn:
      "Epigastric burning for >6 months with post-meal bloating & heaviness",
    summaryAr:
      "حرقة في فم المعدة (Epigastric burning) منذ أكثر من 6 أشهر مع انتفاخ وثقل بعد الأكل",
    quoteAr:
      "عندي حرقان في فم المعدة بقاله أكتر من ٦ شهور وبعد الأكل بحس بانتفاخ وتقل",
    category: "symptom",
    timestamp: "00:09",
    appearsAtLine: 2,
  },
  {
    id: "ri-2",
    summaryEn:
      "Feels like vomiting / sour reflux when lying down to sleep after fried meals",
    summaryAr:
      "إحساس بالرغبة في القيء مع ارتجاع حمضي (Nocturnal reflux) عند النوم بعد الأكل المقلي",
    quoteAr:
      "بحس إني هرجع وحموضة ومرارة لما أنام بعد الأكل خصوصاً لو أكل مسبك أو مقلي",
    category: "trigger",
    timestamp: "00:25",
    appearsAtLine: 4,
  },
  {
    id: "ri-3",
    summaryEn: "Temporary relief with effervescent antacids",
    summaryAr: "تحسّن مؤقت باستخدام مضادات الحموضة (Antacids)",
    quoteAr: "والفوار بيهديه شوية مؤقتاً",
    category: "relief",
    timestamp: "00:28",
    appearsAtLine: 4,
  },
  {
    id: "ri-4",
    summaryEn: "Stable weight; denies persistent vomiting or difficulty swallowing",
    summaryAr: "ثبات في الوزن مع نفي وجود قيء مستمر أو صعوبة بلع (No alarm signs)",
    quoteAr: "وزني ثابت، مفيش ترجيع مستمر ولا صعوبة بلع",
    category: "relief",
    timestamp: "00:39",
    appearsAtLine: 6,
  },
];

export const DEMO_CASES: Record<DemoCase["id"], DemoCase> = {
  alarm: {
    id: "alarm",
    label: "Red-Flag GI Case",
    shortTag: "Dysphagia & Weight Loss",
    transcript: [
      {
        id: "a1",
        speaker: "doctor",
        timestamp: "00:03",
        textAr: "أهلاً بك، إيه اللي تاعبك النهاردة وبيحصلك من إمتى؟",
      },
      {
        id: "a2",
        speaker: "patient",
        timestamp: "00:08",
        textAr:
          "بقالي حوالي ٣ شهور يا دكتور بحس إن الأكل الناشف بيقف في صدري ومش بينزل بسهولة.",
        hasImportantInfo: true,
      },
      {
        id: "a3",
        speaker: "doctor",
        timestamp: "00:16",
        textAr: "والموضوع ده بيزيد مع الوقت ولا ثابت؟ والميه والسوائل بتنزل عادي؟",
      },
      {
        id: "a4",
        speaker: "patient",
        timestamp: "00:22",
        textAr:
          "لأ بيزيد يا دكتور، الأول كان العيش واللحمة بس، دلوقتي حتى الأكل الطري لازم أشرب وراه ميه عشان ينزل.",
        hasImportantInfo: true,
      },
      {
        id: "a5",
        speaker: "doctor",
        timestamp: "00:31",
        textAr: "لاحظت إن وزنك نزل الفترة الأخيرة من غير ما تعمل دايت؟",
      },
      {
        id: "a6",
        speaker: "patient",
        timestamp: "00:36",
        textAr:
          "أيوة يا دكتور، خسيت حوالي ٧ كيلو في الـ ٣ شهور دول، ونفسي مسدودة شوية عن الأكل، وكمان عندي حرقان قديم في صدري.",
        hasImportantInfo: true,
      },
    ],
    importantPatientInfo: ALARM_IMPORTANT_INFO,
    liveQuestions: [
      {
        id: "lq-1",
        questionEn:
          "Since food is sticking and appetite dropped, have you noticed black tarry stools (melena) or vomiting blood?",
        questionAr: "مع وقوف الأكل وسدة النفس دي، لاحظت براز لونه أسود غامق أو ترجيع فيه دم؟",
        rationaleEn: "Directly screens for upper GI bleeding from an obstructing esophageal lesion.",
        rationaleAr: "لفحص احتمالية نزيف علوي (Melena / Hematemesis) مرتبط بضيق المريء.",
        triggeredByAr: "الأكل الناشف بيقف في صدري... ونفسي مسدودة",
        priority: "urgent",
      },
      {
        id: "lq-2",
        questionEn:
          "Regarding your old chest heartburn — were you taking regular PPIs or NSAID painkillers, or ever had an EGD?",
        questionAr: "بالنسبة للحرقان القديم اللي في صدرك — كنت بتاخدله علاج معدة بانتظام أو مسكنات، أو عملت منظار قبل كده؟",
        rationaleEn: "Differentiates chronic peptic stricture vs. malignant obstruction.",
        rationaleAr: "للتفريق بين Peptic Esophageal Stricture وضيق المريء الورمي.",
        triggeredByAr: "عندي حرقان قديم في صدري",
        priority: "urgent",
      },
      {
        id: "lq-3",
        questionEn:
          "When you drink water to push soft food down, does undigested food ever come back up on your pillow at night?",
        questionAr: "لما بتشرب ميه عشان تبلع الأكل الطري، هل الأكل بيرجع تاني بالليل على المخدة أو بيعملك كحة؟",
        rationaleEn: "Tests mechanical obstruction vs. Achalasia retention.",
        rationaleAr: "للتفريق بين الانسداد الميكانيكي ومرض Achalasia.",
        triggeredByAr: "حتى الأكل الطري لازم أشرب وراه ميه عشان ينزل",
        priority: "standard",
      },
    ],
    liveActions: [
      {
        id: "la-1",
        category: "endoscopy",
        actionEn: "Schedule Urgent Upper GI Endoscopy (EGD) with Biopsy",
        actionAr: "تحديد موعد عاجل لـ Upper GI Endoscopy (EGD) مع أخذ Biopsy",
        rationaleEn:
          "Mandatory upfront workup for progressive solid dysphagia + 7 kg weight loss per ACG/ESGE guidelines.",
        rationaleAr:
          "فحص أساسي عاجل لصعوبة البلع التدريجية مع فقدان 7 كجم وزن وفق توصيات ACG / ESGE.",
        triggeredByAr: "الأكل الناشف بيقف في صدري... وخسيت ٧ كيلو",
        priority: "urgent",
      },
      {
        id: "la-2",
        category: "lab",
        actionEn: "Order CBC, Iron Studies / Ferritin, CMP & Serum Albumin",
        actionAr: "طلب تحاليل CBC و Iron Studies / Ferritin و CMP و Serum Albumin",
        rationaleEn:
          "Screens for occult upper GI bleeding anemia and assesses nutritional impact of 3-month dysphagia.",
        rationaleAr:
          "للكشف عن Iron Deficiency Anemia وتقييم الحالة الغذائية بعد 3 أشهر من قلة الأكل.",
        triggeredByAr: "خسيت حوالي ٧ كيلو... ونفسي مسدودة عن الأكل",
        priority: "urgent",
      },
      {
        id: "la-3",
        category: "exam",
        actionEn: "Check Supraclavicular Lymph Nodes (Virchow's) & Pallor",
        actionAr: "فحص سريري للغدد الليمفاوية فوق الترقوة (Virchow's Node) وشحوب الملتحمة",
        rationaleEn:
          "Targeted bedside exam for upper GI malignancy metastasis and clinical anemia.",
        rationaleAr:
          "فحص سريري موجه للكشف عن علامات أورام الجهاز الهضمي العلوي والأنيميا.",
        triggeredByAr: "الأكل بيقف في صدري... وخسيت ٧ كيلو",
        priority: "standard",
      },
    ],
    analysis: {
      chiefComplaintEn:
        "3-month progressive solid-food dysphagia with 7 kg unintentional weight loss",
      chiefComplaintAr:
        "صعوبة بلع تدريجية للأطعمة الصلبة (Progressive dysphagia) منذ 3 أشهر مع فقدان وزن غير مبرر 7 كجم",
      conclusionEn:
        "The patient presents with a 3-month history of progressive mechanical dysphagia—initially to solids such as bread and meat, now advancing to softer foods requiring water-chasing—accompanied by 7 kg of unintentional weight loss, early anorexia, and a background of chronic heartburn. Together, these constitute high-priority upper GI alarm features warranting prompt diagnostic upper endoscopy (EGD) with biopsy to exclude structural or neoplastic esophageal pathology.",
      conclusionAr:
        "يشكو المريض منذ 3 أشهر من صعوبة بلع تدريجية (Progressive mechanical dysphagia) بدأت بالأطعمة الصلبة ثم امتدت للأطعمة اللينة مع الحاجة لشرب الماء، ويصاحبها فقدان وزن غير مبرر بمقدار 7 كجم وضعف في الشهية مع تاريخ قديم من حرقة الصدر. تمثل هذه الأعراض علامات خطورة عالية الأولوية تستدعي إجراء منظار علوي (EGD) مع أخذ عينة (Biopsy) في أقرب وقت لاستبعاد أي ضيق عضوي أو أورام بالمريء.",
      importantPatientInfo: ALARM_IMPORTANT_INFO,
      alarmFlagsEn: [
        "Progressive dysphagia to solids",
        "Unintentional weight loss (7 kg / 3 mo)",
        "Urgent EGD evaluation indicated",
      ],
      alarmFlagsAr: [
        "صعوبة بلع تدريجية (Progressive dysphagia)",
        "فقدان وزن غير مبرر (7 kg / 3 mo)",
        "يُنصح بمنظار علوي عاجل (Urgent EGD)",
      ],
      diseases: [
        {
          condition: "Esophageal Malignancy",
          confidenceRate: 78,
          likelihood: "High",
          guidelineSource: "ACG / ESGE Upper GI Endoscopy & Dysphagia Guidelines",
          pubmedReferences: [
            {
              pmid: "38451265",
              title: "Esophageal cancer: ESMO-ESGE Clinical Diagnosis and Staging Recommendations",
              journal: "Endoscopy / PubMed",
              year: "2024",
              url: "https://pubmed.ncbi.nlm.nih.gov/?term=Esophageal+cancer+dysphagia+endoscopy+guideline",
            },
          ],
          painPatternEn:
            "Retrosternal sticking/obstruction progressing from solids (bread, meat) to semi-solids over 3 months, requiring water-chasing, on a background of chronic heartburn.",
          painPatternAr:
            "إحساس بتوقف الطعام خلف عظمة القص يتطور تدريجياً خلال 3 أشهر من الأطعمة الصلبة إلى اللينة مع الحاجة لشرب الماء، على خلفية Chronic heartburn قديمة.",
          reasoningEn:
            "Synthesizing all patient responses: rapid 3-month mechanical progression (solids first, now soft foods) combined with 7 kg unintentional weight loss and new anorexia strongly points toward a progressive obstructing esophageal lesion rather than a purely functional or static disorder.",
          reasoningAr:
            "بناءً على تحليل كامل إجابات المريض: التطور الميكانيكي السريع خلال 3 أشهر (الأكل الصلب أولاً ثم الطري) مع فقدان 7 كجم من الوزن بدون دايت وظهور Anorexia يرجّح بقوة وجود آفة عضوية مسببة لضيق متزايد في المريء وليس اضطراباً وظيفياً بسيطاً.",
          recommendedNextStepEn:
            "Prompt Upper GI Endoscopy (EGD) with targeted biopsy, plus baseline CBC, iron studies/ferritin, and albumin.",
          recommendedNextStepAr:
            "إجراء Upper GI Endoscopy (EGD) عاجل مع أخذ Targeted Biopsy، بالإضافة إلى CBC و Iron studies / Ferritin و Albumin.",
          matchingSymptomsEn: [
            "Progressive solid-food dysphagia",
            "7 kg unintentional weight loss",
            "Reduced appetite & early satiety",
          ],
          matchingSymptomsAr: [
            "Progressive solid-food dysphagia",
            "فقدان وزن 7 كجم خلال 3 أشهر",
            "فقدان شهية وشبع مبكر",
          ],
        },
        {
          condition: "Peptic Esophageal Stricture",
          confidenceRate: 58,
          likelihood: "Moderate",
          guidelineSource: "ACG 2022 GERD Clinical Guideline",
          reasoningEn:
            "The patient reported longstanding retrosternal heartburn prior to dysphagia onset, which aligns with chronic acid-induced fibrotic narrowing of the distal esophagus.",
          reasoningAr:
            "وجود تاريخ مرضي طويل من حرقة الصدر (Chronic heartburn) قبل ظهور صعوبة البلع يتوافق مع تضيّق ليفي ناتج عن الارتجاع الحمضي المزمن في أسفل المريء.",
          matchingSymptomsEn: [
            "Longstanding retrosternal heartburn",
            "Mechanical solid-food sticking",
            "Water-chasing needed to clear bolus",
          ],
          matchingSymptomsAr: [
            "حرقة صدر مزمنة قديمة",
            "توقف الطعام الصلب (Mechanical dysphagia)",
            "الحاجة لشرب الماء لبلع الطعام",
          ],
        },
        {
          condition: "Achalasia",
          confidenceRate: 36,
          likelihood: "Moderate",
          guidelineSource: "ACG Achalasia Guideline & Chicago Classification v4.0",
          reasoningEn:
            "Requires consideration in progressive dysphagia with weight loss, though classic achalasia typically involves simultaneous liquid and solid dysphagia rather than solids-first progression.",
          reasoningAr:
            "يجب وضعه في الاعتبار مع صعوبة البلع وفقدان الوزن، وإن كانت Achalasia عادةً تبدأ بصعوبة بلع للسوائل والصلب معاً وليس الصلب أولاً.",
          matchingSymptomsEn: [
            "Retrosternal food retention feeling",
            "Weight loss from reduced intake",
          ],
          matchingSymptomsAr: [
            "إحساس بتوقف الطعام خلف عظمة القص",
            "فقدان وزن نتيجة قلة الأكل",
          ],
        },
        {
          condition: "Severe Erosive Esophagitis (LA Grade C/D)",
          confidenceRate: 22,
          likelihood: "Low",
          reasoningEn:
            "Severe mucosal inflammation from chronic reflux can cause odynophagia and functional dysphagia, though it rarely explains 7 kg weight loss on its own.",
          reasoningAr:
            "الالتهاب الشديد في الغشاء المخاطي للمريء (LA Grade C/D) قد يسبب صعوبة أو ألماً بالبلع، لكنه نادراً ما يفسّر فقدان 7 كجم من الوزن بمفرده.",
          matchingSymptomsEn: [
            "Chronic heartburn history",
            "Discomfort during swallowing",
          ],
          matchingSymptomsAr: [
            "تاريخ حرقة صدر مزمنة",
            "انزعاج أثناء البلع",
          ],
        },
        {
          condition: "Eosinophilic Esophagitis",
          confidenceRate: 11,
          likelihood: "Low",
          reasoningEn:
            "Can present with solid-food sticking and water-chasing, but usually manifests with intermittent food impaction over years rather than rapid 3-month progression with weight loss.",
          reasoningAr:
            "قد يسبب توقف الأكل الصلب والحاجة لشرب الماء، لكنه عادةً يظهر بنوبات متقطعة على مدار سنوات وليس تطوراً سريعاً خلال 3 أشهر مع فقدان وزن.",
          matchingSymptomsEn: [
            "Solid-food sticking sensation",
            "Water-chasing during meals",
          ],
          matchingSymptomsAr: [
            "توقف الطعام الصلب",
            "شرب الماء مع الأكل لتمريره",
          ],
        },
      ],
      followUpQuestionsEn: [
        "Have you noticed any black, tarry stools, vomiting blood, or difficulty swallowing liquids as well as solids?",
        "Do you have a history of smoking, long-term NSAID use, or any prior upper endoscopy (EGD)?",
      ],
      followUpQuestionsAr: [
        "هل لاحظت برازاً أسود (Melena) أو قيئاً دموياً أو صعوبة في بلع السوائل أيضاً؟",
        "هل هناك تاريخ للتدخين أو استخدام NSAIDs لفترات طويلة أو عمل منظار علوي (EGD) سابقاً؟",
      ],
      managementPlan: {
        imagingAndProcedures: [
          {
            name: "Upper GI Endoscopy (EGD) with Targeted Biopsy",
            urgency: "Urgent",
            purposeEn:
              "Gold-standard direct visualization and histologic exclusion of Esophageal Malignancy vs. Peptic Esophageal Stricture.",
            purposeAr:
              "الفحص الذهبي المباشر وأخذ Biopsy لاستبعاد Esophageal Malignancy أو Peptic Esophageal Stricture.",
            prepNoteEn: "NPO (fasting) for at least 6–8 hours prior to EGD; review antiplatelets/anticoagulants.",
            prepNoteAr: "صيام تام 6–8 ساعات قبل الـ EGD ومراجعة أدوية السيولة إن وُجدت.",
            guidelineBasis: "ACG / ESGE Dysphagia & Upper GI Endoscopy Guidelines",
          },
          {
            name: "Contrast CT Chest & Abdomen (Conditional — Post-EGD)",
            urgency: "Routine",
            purposeEn:
              "Staging evaluation ONLY if a suspicious mass or stricture is confirmed on EGD.",
            purposeAr:
              "للتقييم المرحلي (Staging) فقط في حال تأكيد وجود آفة أو ضيق مشتبه به بالـ EGD.",
            prepNoteEn: "Verify baseline Serum Creatinine / eGFR before IV contrast.",
            prepNoteAr: "التأكد من وظائف الكلى (Serum Creatinine / eGFR) قبل الصبغة.",
            guidelineBasis: "ESMO / NCCN Esophageal Evaluation Pathway",
          },
        ],
        labTests: [
          {
            name: "CBC + Iron Studies / Serum Ferritin",
            urgency: "Urgent",
            purposeEn:
              "Detect microcytic Iron Deficiency Anemia from occult upper GI bleeding.",
            purposeAr:
              "للكشف عن Iron Deficiency Anemia الناتجة عن نزيف علوي خفي.",
            prepNoteEn: "No fasting required for CBC; morning fasting ideal for Iron Studies.",
            prepNoteAr: "لا يشترط الصيام لـ CBC؛ يفضل الصيام الصباحي لـ Iron Studies.",
            guidelineBasis: "ACG Upper GI Alarm Evaluation",
          },
          {
            name: "Comprehensive Metabolic Panel (CMP), LFTs & Serum Albumin",
            urgency: "Urgent",
            purposeEn:
              "Assess nutritional depletion (Albumin), baseline hepatic/renal status before sedation or contrast.",
            purposeAr:
              "تقييم الحالة الغذائية (Albumin) ووظائف الكبد والكلى قبل التخدير أو الصبغة.",
            prepNoteEn: "Standard morning blood draw.",
            prepNoteAr: "عينة دم صباحية قياسية.",
            guidelineBasis: "ACG / ESGE Pre-Endoscopy Workup",
          },
        ],
        medications: [
          {
            genericName: "Pantoprazole (e.g., Controloc / Zurcal)",
            drugClass: "Proton Pump Inhibitor (PPI)",
            typicalRegimenEn:
              "40 mg PO once daily, 30–60 min before breakfast — ONLY as symptomatic bridge while awaiting urgent EGD (do NOT delay EGD for a PPI trial).",
            typicalRegimenAr:
              "40 mg PO مرة يومياً قبل الفطار بـ 30–60 دقيقة كعلاج عرضي مؤقت فقط لحين إجراء الـ EGD العاجل (بدون تأخير المنظار).",
            indicationEn:
              "Reduces concomitant acid irritation in suspected Peptic Stricture or Severe Erosive Esophagitis.",
            indicationAr:
              "تخفيف تهيج الحمض المصاحب في حال وجود Peptic Stricture أو Erosive Esophagitis.",
            safetyWarningEn:
              "NEVER use empiric PPI to defer urgent EGD in progressive dysphagia + weight loss (risk of masking malignancy). Preferred over Omeprazole if patient takes Clopidogrel.",
            safetyWarningAr:
              "يُمنع تأجيل الـ EGD العاجل بحجة تجربة PPI؛ كما يُفضل Pantoprazole على Omeprazole إذا كان المريض يتناول Clopidogrel.",
            guidelineBasis: "ACG 2022 GERD & Dysphagia Guidelines",
            fdaLabelUrl:
              "https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=pantoprazole",
          },
        ],
        lifestyleAndPrecautionsEn: [
          "Advise soft, moist, well-chewed small meals with upright posture for 45–60 min after eating until EGD is completed.",
          "Avoid all NSAIDs (Diclofenac/Ibuprofen), smoking, and very hot or dry solid foods that risk food impaction.",
          "Urgent ER Precaution: Go to the ER immediately if unable to swallow liquids/saliva, or if hematemesis or black tarry stools (melena) occur.",
        ],
        lifestyleAndPrecautionsAr: [
          "تناول وجبات صغيرة لينة وممضوغة جيداً مع البقاء في وضع الجلوس 45–60 دقيقة بعد الأكل لحين إجراء الـ EGD.",
          "تجنب جميع مسكنات NSAIDs والتدخين والأطعمة الجافة أو الساخنة جداً لتفادي انحشار الطعام.",
          "تنبيه طوارئ: التوجه فوراً للطوارئ في حال عدم القدرة على بلع السوائل/الريق، أو حدوث قيء دموي أو براز أسود (Melena).",
        ],
      },
    },
  },
  routine: {
    id: "routine",
    label: "Routine GI Case",
    shortTag: "Epigastric Burning & Bloating",
    transcript: [
      {
        id: "r1",
        speaker: "doctor",
        timestamp: "00:04",
        textAr: "أهلاً بك، احكيلي بتشتكي من إيه بالتفصيل؟",
      },
      {
        id: "r2",
        speaker: "patient",
        timestamp: "00:09",
        textAr:
          "عندي حرقان في فم المعدة يا دكتور بقاله أكتر من ٦ شهور، ودايماً بعد الأكل بحس بانتفاخ وتقل وكأني أكلت كتير أوي.",
        hasImportantInfo: true,
      },
      {
        id: "r3",
        speaker: "doctor",
        timestamp: "00:18",
        textAr: "الحرقان ده بيطلع على صدرك بالليل لما تنام، أو بيهدى مع الفوار؟",
      },
      {
        id: "r4",
        speaker: "patient",
        timestamp: "00:25",
        textAr:
          "أيوة يا دكتور بحس إني هرجع وحموضة ومرارة لما أنام بعد الأكل خصوصاً لو أكل مسبك أو مقلي، والفوار بيهديه شوية مؤقتاً.",
        hasImportantInfo: true,
      },
      {
        id: "r5",
        speaker: "doctor",
        timestamp: "00:34",
        textAr: "في أي ترجيع مستمر أو نزول في الوزن أو صعوبة في البلع؟",
      },
      {
        id: "r6",
        speaker: "patient",
        timestamp: "00:39",
        textAr:
          "لأ الحمد لله وزني ثابت، مفيش ترجيع مستمر ولا صعوبة بلع، بس التقل والانتفاخ مضايقيني جداً.",
        hasImportantInfo: true,
      },
    ],
    importantPatientInfo: ROUTINE_IMPORTANT_INFO,
    liveQuestions: [
      {
        id: "rq-1",
        questionEn:
          "Since effervescent antacids only give temporary relief for your 6-month burning, have you ever tested for H. pylori?",
        questionAr: "بما إن الفوار بيريّح الحرقان مؤقتاً بس بقالك ٦ شهور، عملت تحليل جرثومة المعدة قبل كده؟",
        rationaleEn: "Directly follows up on chronic antacid-refractory epigastric burning.",
        rationaleAr: "متابعة مباشرة لاستمرار حرقة فم المعدة رغم استخدام Antacids.",
        triggeredByAr: "حرقان في فم المعدة بقاله ٦ شهور... والفوار بيهديه مؤقتاً",
        priority: "standard",
      },
      {
        id: "rq-2",
        questionEn:
          "With that nocturnal nausea after fried meals, how soon after dinner do you lie down to sleep?",
        questionAr: "مع إحساس الترجيع والحموضة بعد المقلي، بتنام بعد العشا بقد إيه تقريباً؟",
        rationaleEn: "Clarifies supine post-prandial reflux trigger & delayed gastric emptying.",
        rationaleAr: "لتقييم علاقة توقيت النوم بعد الوجبات الدسمة بـ Nocturnal GERD.",
        triggeredByAr: "بحس إني هرجع وحموضة ومرارة لما أنام بعد الأكل المقلي",
        priority: "standard",
      },
      {
        id: "rq-3",
        questionEn:
          "Along with the post-meal bloating and heaviness, does going to the bathroom relieve the fullness or is your stool irregular?",
        questionAr: "مع الانتفاخ والتقل اللي بعد الأكل ده، هل دخول الحمام بيريّح بطنك أو عندك إمساك وإسهال؟",
        rationaleEn: "Distinguishes pure Postprandial Distress Syndrome (PDS) from Rome IV IBS overlap.",
        rationaleAr: "للتفريق بين Functional Dyspepsia (PDS) وتداخل IBS وفق Rome IV.",
        triggeredByAr: "بعد الأكل بحس بانتفاخ وتقل وكأني أكلت كتير",
        priority: "standard",
      },
    ],
    liveActions: [
      {
        id: "ra-1",
        category: "lab",
        actionEn:
          "Order Non-Invasive H. pylori Test (Monoclonal Stool Antigen or 13C-UBT)",
        actionAr:
          "طلب تحليل غير تداخلي لـ H. pylori (Stool Antigen أو 13C-UBT)",
        rationaleEn:
          "First-line ACG test-and-treat for >6-month epigastric burning with no alarm flags (confirm 2-week PPI washout).",
        rationaleAr:
          "الخطوة الأولى حسب ACG لحرقة فم المعدة >6 أشهر بدون علامات خطورة (مع إيقاف PPI أسبوعين قبل التحليل).",
        triggeredByAr: "حرقان في فم المعدة بقاله أكتر من ٦ شهور",
        priority: "standard",
      },
      {
        id: "ra-2",
        category: "imaging",
        actionEn:
          "Consider Abdominal Ultrasound (Sonar) ONLY if RUQ tenderness is found on exam",
        actionAr:
          "النظر في عمل Abdominal Ultrasound (Sonar) في حال وجود ألم في RUQ بالفحص",
        rationaleEn:
          "Excludes symptomatic gallstones given fatty/fried-food symptom flare.",
        rationaleAr:
          "لاستبعاد حصوات المرارة (Cholelithiasis) نظراً لارتباط الأعراض بالأكل المقلي والمسبك.",
        triggeredByAr: "خصوصاً لو أكل مسبك أو مقلي",
        priority: "standard",
      },
      {
        id: "ra-3",
        category: "exam",
        actionEn:
          "Palpate Epigastrium & RUQ (Check Murphy's Sign) on Abdominal Exam",
        actionAr:
          "فحص البطن سريرياً: جس فم المعدة (Epigastrium) والجنب اليمين (Murphy's Sign)",
        rationaleEn:
          "Differentiates localized epigastric tenderness from biliary origin right at the desk.",
        rationaleAr:
          "للتفريق الفوري بين ألم المعدة الوظيفي أو القرحة وبين ألم المرارة أثناء الكشف.",
        triggeredByAr: "حرقان في فم المعدة... وتقل بعد الأكل المقلي",
        priority: "standard",
      },
    ],
    analysis: {
      chiefComplaintEn:
        "6-month post-prandial epigastric burning with nocturnal reflux sensation & bloating",
      chiefComplaintAr:
        "حرقة في فم المعدة (Epigastric burning) منذ 6 أشهر مع إحساس بالارتجاع الليلي وانتفاخ بعد الأكل",
      conclusionEn:
        "The patient describes a 6-month history of chronic post-prandial epigastric burning, early satiety/heaviness, and upper abdominal bloating, with nocturnal nausea/feeling of vomiting and sour regurgitation triggered when lying down after fatty or fried meals, with temporary antacid relief. Crucially, the patient explicitly denies weight loss, persistent vomiting, or dysphagia. Presentation strongly favors Functional Dyspepsia overlapping with GERD, while warranting non-invasive H. pylori evaluation.",
      conclusionAr:
        "يعاني المريض منذ 6 أشهر من حرقة مزمنة في فم المعدة مع ثقل وشبع مبكر وانتفاخ بعد الأكل، بالإضافة إلى إحساس بالرغبة في القيء وارتجاع حمضي عند الاستلقاء ليلاً خصوصاً بعد الوجبات الدسمة والمقلية، مع تحسن مؤقت بمضادات الحموضة (Antacids). ينفي المريض وجود أي علامات خطورة (ثبات الوزن، لا قيء مستمر، لا صعوبة بلع). الصورة الإكلينيكية ترجّح بقوة Functional Dyspepsia مع تداخل GERD، مع التوصية بفحص غير تداخلي لـ H. pylori.",
      importantPatientInfo: ROUTINE_IMPORTANT_INFO,
      alarmFlagsEn: [],
      alarmFlagsAr: [],
      diseases: [
        {
          condition: "Functional Dyspepsia (PDS / EPS Overlap)",
          confidenceRate: 84,
          likelihood: "High",
          guidelineSource: "Rome IV Foundation & ACG/CAG Dyspepsia Clinical Guideline",
          pubmedReferences: [
            {
              pmid: "41499733",
              title: "Functional Dyspepsia",
              journal: "N Engl J Med",
              year: "2026",
              url: "https://pubmed.ncbi.nlm.nih.gov/41499733/",
            },
            {
              pmid: "33049222",
              title: "Functional dyspepsia",
              journal: "Lancet",
              year: "2020",
              url: "https://pubmed.ncbi.nlm.nih.gov/33049222/",
            },
          ],
          painPatternEn:
            "Chronic (>6 months) epigastric burning with post-prandial heaviness, early satiety, and upper bloating; nocturnal nausea/sour reflux after fatty meals; temporary antacid relief.",
          painPatternAr:
            "حرقة مزمنة في فم المعدة (>6 أشهر) مع ثقل وشبع مبكر وانتفاخ أعلى البطن بعد الأكل، وارتجاع ليلي وإحساس بالرغبة في القيء بعد الأكل الدسم مع تحسّن مؤقت مع Antacids.",
          reasoningEn:
            "Synthesizing the full consultation: the patient satisfies Rome IV duration (>6 months) with dominant post-prandial fullness, upper bloating, and epigastric burning while explicitly denying weight loss, persistent vomiting, or dysphagia—making Functional Dyspepsia (with GERD overlap) the most compatible primary diagnosis.",
          reasoningAr:
            "بناءً على تحليل كامل المحادثة: تنطبق معايير Rome IV من حيث المدة (>6 أشهر) مع سيطرة أعراض Post-prandial fullness والانتفاخ وحرقة فم المعدة، مع نفي صريح لفقدان الوزن أو القيء المستمر أو صعوبة البلع — مما يجعل Functional Dyspepsia (مع تداخل GERD) الاحتمال الرئيسي الأكثر توافقاً.",
          recommendedNextStepEn:
            "Non-invasive H. pylori test (Stool Antigen or Urea Breath Test after 2-week PPI washout) followed by targeted PPI therapy & dietary modification.",
          recommendedNextStepAr:
            "إجراء تحليل غير تداخلي لـ H. pylori (Stool Antigen أو Urea Breath Test بعد إيقاف PPI أسبوعين) يليه خطة PPI وتعديل النظام الغذائي.",
          matchingSymptomsEn: [
            "Post-prandial epigastric fullness",
            "Upper abdominal bloating after meals",
            "Duration > 6 months without red flags",
          ],
          matchingSymptomsAr: [
            "ثقل وامتلاء بعد الأكل (Post-prandial fullness)",
            "انتفاخ أعلى البطن بعد الوجبات",
            "المدة > 6 أشهر بدون علامات خطورة",
          ],
        },
        {
          condition: "Gastroesophageal Reflux Disease (GERD)",
          confidenceRate: 71,
          likelihood: "High",
          guidelineSource: "ACG 2022 GERD Clinical Guideline",
          reasoningEn:
            "Nocturnal sensation of wanting to vomit with sour/bitter regurgitation when lying down after fried or heavy meals—and temporary antacid relief—is a hallmark presentation of acid reflux.",
          reasoningAr:
            "الإحساس بالرغبة في القيء مع مرارة وحموضة عند الاستلقاء بعد الأكل المقلي والدسم والتحسن المؤقت مع Antacids يعد نمطاً كلاسيكياً لارتجاع المريء (GERD).",
          matchingSymptomsEn: [
            "Nocturnal nausea/reflux when lying down",
            "Worse after fatty or fried foods",
            "Temporary relief with antacids",
          ],
          matchingSymptomsAr: [
            "إحساس بالغثيان والارتجاع عند النوم",
            "يزداد مع الأطعمة المقلية والدسمة",
            "تحسّن مؤقت مع Antacids",
          ],
        },
        {
          condition: "H. pylori Gastritis / Peptic Ulcer Disease",
          confidenceRate: 46,
          likelihood: "Moderate",
          guidelineSource: "ACG 2024 Helicobacter pylori Clinical Guideline",
          reasoningEn:
            "High prevalence in Egypt makes H. pylori an essential rule-out in chronic epigastric burning; non-invasive stool antigen or urea breath testing is recommended.",
          reasoningAr:
            "ارتفاع معدل انتشار H. pylori في مصر يجعل استبعادها خطوة أساسية في حالات حرقة فم المعدة المزمنة عبر Stool Antigen أو Urea Breath Test.",
          matchingSymptomsEn: [
            "Persistent epigastric burning",
            "Partial response to antacids",
          ],
          matchingSymptomsAr: [
            "حرقة مستمرة في فم المعدة",
            "استجابة جزئية لـ Antacids",
          ],
        },
        {
          condition: "Irritable Bowel Syndrome (Rome IV Overlap)",
          confidenceRate: 24,
          likelihood: "Low",
          reasoningEn:
            "Bloating frequently overlaps between functional dyspepsia and IBS; bowel habit clarification is needed to confirm or exclude colonic involvement.",
          reasoningAr:
            "يتكرر تداخل الانتفاخ بين Functional Dyspepsia و IBS؛ لذا يُنصح بتأكيد طبيعة الإخراج وفق معايير Rome IV.",
          matchingSymptomsEn: [
            "Prominent post-meal bloating",
            "Chronic functional GI pattern",
          ],
          matchingSymptomsAr: [
            "انتفاخ ملحوظ بعد الأكل",
            "نمط وظيفي مزمن بالجهاز الهضمي",
          ],
        },
        {
          condition: "Symptomatic Cholelithiasis",
          confidenceRate: 15,
          likelihood: "Low",
          reasoningEn:
            "Fatty-meal intolerance and post-prandial heaviness can occasionally reflect biliary colic, though absence of episodic severe RUQ pain makes this less likely.",
          reasoningAr:
            "عدم تحمّل الأكل الدسم والثقل بعد الأكل قد يشيران أحياناً لمشاكل المرارة، لكن غياب نوبات ألم RUQ الحاد يقلل هذا الاحتمال.",
          matchingSymptomsEn: [
            "Heaviness after fried/fatty meals",
            "Post-prandial discomfort",
          ],
          matchingSymptomsAr: [
            "ثقل بعد الوجبات الدسمة والمقلية",
            "انزعاج بعد الأكل",
          ],
        },
      ],
      followUpQuestionsEn: [
        "Have you been tested or treated for H. pylori previously, or taken NSAIDs/painkillers regularly?",
        "Does the pain improve immediately after a bowel movement, or wake you consistently 2–3 hours after eating?",
      ],
      followUpQuestionsAr: [
        "هل تم فحص أو علاج H. pylori سابقاً، أو استخدام مسكنات NSAIDs بانتظام؟",
        "هل يتحسن الألم بعد الإخراج، أم يوقظ المريض من النوم بعد الأكل بـ 2–3 ساعات؟",
      ],
      managementPlan: {
        imagingAndProcedures: [
          {
            name: "Abdominal Ultrasound (Sonar) — Conditional",
            urgency: "Routine",
            purposeEn:
              "Targeted gallbladder & hepatobiliary check ONLY if RUQ tenderness is elicited on exam given fatty-meal heaviness.",
            purposeAr:
              "فحص المرارة والكبد بالـ Sonar في حال وجود ألم بالجنب الأيمن (RUQ) بالفحص السريري نظراً للأعراض بعد المقليات.",
            prepNoteEn: "Fast 6–8 hours prior to Abdominal Ultrasound for optimal gallbladder distension.",
            prepNoteAr: "صيام 6–8 ساعات قبل الـ Abdominal Ultrasound لوضوح المرارة.",
            guidelineBasis: "ACG/CAG Dyspepsia & Biliary Evaluation",
          },
        ],
        labTests: [
          {
            name: "H. pylori Non-Invasive Test (Monoclonal Stool Antigen or 13C-UBT)",
            urgency: "Routine",
            purposeEn:
              "First-line ACG test-and-treat pathway for chronic (>6 mo) dyspepsia without alarm signs in high-prevalence regions like Egypt.",
            purposeAr:
              "الخطوة التشخيصية الأولى حسب ACG لعسر الهضم المزمن (>6 أشهر) بدون علامات خطورة (تجنب تحليل الأجسام المضادة بالدم Serology).",
            prepNoteEn:
              "CRITICAL: Stop PPIs for >=2 weeks and antibiotics/bismuth for >=4 weeks before testing to avoid false negatives.",
            prepNoteAr:
              "هام جداً: إيقاف PPI لمدة أسبوعين على الأقل والمضادات الحيوية/Bismuth لمدة 4 أسابيع قبل التحليل لتجنب النتيجة السلبية الكاذبة.",
            guidelineBasis: "ACG 2024 H. pylori & ACG/CAG Dyspepsia Guidelines",
          },
          {
            name: "Baseline CBC",
            urgency: "Routine",
            purposeEn:
              "Confirms absence of occult anemia supporting benign Functional Dyspepsia / GERD.",
            purposeAr:
              "للتأكد من عدم وجود أنيميا خفية وتدعيم التشخيص الوظيفي الآمن.",
            prepNoteEn: "No fasting required.",
            prepNoteAr: "لا يشترط الصيام.",
            guidelineBasis: "Rome IV / ACG Clinical Workup",
          },
        ],
        medications: [
          {
            genericName: "Pantoprazole (e.g., Controloc / Zurcal)",
            drugClass: "Proton Pump Inhibitor (PPI)",
            typicalRegimenEn:
              "40 mg PO once daily, 30–60 min before breakfast for 4–8 weeks (initiate AFTER H. pylori Stool Antigen/UBT sample is collected).",
            typicalRegimenAr:
              "40 mg PO مرة يومياً قبل الفطار بـ 30–60 دقيقة لمدة 4–8 أسابيع (يُبدأ بعد أخذ عينة تحليل H. pylori).",
            indicationEn:
              "First-line acid suppression for Functional Dyspepsia (EPS overlap) and symptomatic GERD.",
            indicationAr:
              "علاج الخط الأول لتقليل الحموضة في حالات Functional Dyspepsia و GERD.",
            safetyWarningEn:
              "Must be taken 30–60 min BEFORE meal for optimal efficacy. If H. pylori tests positive, treat with 14-day Vonoprazan-based therapy (Vonaspire/Tuprazan + E-Mox +/- Klacid) or Concomitant Quadruple therapy stocked in Egyptian pharmacies + Test-of-Cure >=4 weeks later.",
            safetyWarningAr:
              "يجب تناوله قبل الأكل بـ 30–60 دقيقة. وفي حال إيجابية H. pylori يُستخدم كورس 14 يوماً المتوفر بصيدليات مصر مثل Vonoprazan (Vonaspire / Tuprazan) + Amoxicillin (E-Mox) أو Concomitant Quadruple مع إعادة التحليل بعد 4 أسابيع.",
            guidelineBasis: "ACG 2022 GERD & ACG 2024 H. pylori Guidelines",
            fdaLabelUrl:
              "https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=pantoprazole",
          },
          {
            genericName: "Sodium Alginate Suspension (e.g., Gaviscon Advance)",
            drugClass: "Raft-Forming Reflux Barrier",
            typicalRegimenEn:
              "10–20 mL PO after main meals and at bedtime PRN for breakthrough nocturnal sour regurgitation.",
            typicalRegimenAr:
              "10–20 mL PO بعد الوجبات الرئيسية وعند النوم عند اللزوم لتخفيف الارتجاع الليلي.",
            indicationEn:
              "Rapid physical acid-pocket barrier for post-prandial and supine reflux symptoms.",
            indicationAr:
              "حاجز موضعي سريع ضد الارتجاع الحمضي بعد الأكل وعند الاستلقاء ليلاً.",
            safetyWarningEn:
              "Separate by >=2 hours from iron, levothyroxine, or fluoroquinolones; check sodium content in hypertension/cirrhosis.",
            safetyWarningAr:
              "يُفصل بساعتين على الأقل عن الحديد أو Levothyroxine؛ ويُراعى محتوى الصوديوم في مرضى الضغط أو الاستسقاء.",
            guidelineBasis: "ACG 2022 GERD Clinical Guideline",
          },
        ],
        lifestyleAndPrecautionsEn: [
          "Avoid lying flat for 2–3 hours after dinner and elevate the head of the bed by 15 cm to prevent nocturnal reflux/nausea.",
          "Eat smaller, more frequent meals and reduce fried, heavy cooked ('مسبك'), high-fat, and spicy trigger foods.",
          "Return promptly if any new alarm symptom develops: unintentional weight loss, dysphagia, persistent vomiting, or black/bloody stools.",
        ],
        lifestyleAndPrecautionsAr: [
          "تجنب النوم أو الاستلقاء قبل مرور 2–3 ساعات بعد العشاء، مع رفع رأس السرير 15 سم لتقليل الارتجاع والغثيان الليلي.",
          "تقسيم الوجبات لكميات أصغر وتقليل الأكل المقلي والمسبك والدهون والتوابل الحارة.",
          "مراجعة العيادة فوراً في حال ظهور أي علامة خطورة جديدة: نزول وزن غير مبرر، صعوبة بلع، قيء مستمر، أو براز أسود/دموي.",
        ],
      },
    },
  },
};

export const QUICK_AI_PROMPTS: Record<LanguageMode, string[]> = {
  en: [
    "Best 14-day H. pylori regimen available in Egypt",
    "Safe PPI choice & dosing with Plavix (Clopidogrel)",
    "Sonar, labs & treatment for Acute Cholecystitis",
  ],
  ar: [
    "أفضل بروتوكول علاج H. pylori متوفر بصيدليات مصر",
    "أأمن PPI وجرعته مع Plavix (Clopidogrel)",
    "الـ Sonar والتحاليل والعلاج لحالة Acute Cholecystitis",
  ],
};
