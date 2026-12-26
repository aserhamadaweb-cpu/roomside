import type { MedicalReference } from "@/types/clinical";

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_CACHE_ENTRIES = 250;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

function readCache<T>(map: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const hit = map.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.expiresAt) {
    map.delete(key);
    return undefined;
  }
  return hit.value;
}

function writeCache<T>(map: Map<string, CacheEntry<T>>, key: string, value: T): void {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) {
      map.delete(oldestKey);
    }
  }
  map.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

const PUBMED_CACHE = new Map<string, CacheEntry<MedicalReference[]>>();
const EUROPEPMC_CACHE = new Map<string, CacheEntry<MedicalReference[]>>();
const STATPEARLS_CACHE = new Map<string, CacheEntry<MedicalReference | null>>();
const OPENFDA_CACHE = new Map<string, CacheEntry<MedicalReference | null>>();
const MEDLINE_CACHE = new Map<string, CacheEntry<MedicalReference | null>>();

const QUESTION_STOPWORDS = new Set([
  "what",
  "which",
  "when",
  "where",
  "who",
  "how",
  "why",
  "is",
  "are",
  "was",
  "were",
  "the",
  "for",
  "and",
  "with",
  "without",
  "from",
  "into",
  "onto",
  "this",
  "that",
  "these",
  "those",
  "here",
  "case",
  "patient",
  "patients",
  "suggest",
  "first",
  "line",
  "workup",
  "treatment",
  "plan",
  "rule",
  "rules",
  "differentiate",
  "between",
  "versus",
  "vs",
  "high",
  "low",
  "like",
  "regions",
  "egypt",
  "egyptian",
  "arabic",
  "draft",
  "brief",
  "instructions",
  "exact",
  "complaint",
  "summarize",
  "test",
  "cure",
  "should",
  "can",
  "could",
  "would",
  "about",
  "after",
  "before",
  "dose",
  "dosing",
  "safe",
  "best",
  "give",
  "tell",
  "explain",
]);

/**
 * Maps Egyptian brand names & Arabic clinical terms to official FDA generic drug names
 * and PubMed/MeSH clinical topics so 100% Arabic questions still query FDA, PubMed & MedlinePlus!
 */
const DRUG_ALIAS_TO_GENERIC: Array<[RegExp, string]> = [
  [/nexium|esomelodan|esmopump|نيكسيوم|esomeprazole|إيزوميبرازول|ايزوميبرازول/i, "esomeprazole"],
  [/controloc|pantoloc|zurcal|antopral|pantoprazole|كونترولوك|بانتولوك|زوركال|بانتوبرازول/i, "pantoprazole"],
  [/omeprazole|gasec|losec|pepzol|napizole|أوميبرازول|اوميبرازول|جاسيك/i, "omeprazole"],
  [/lansoprazole|lanzor|zolisec|لانسوبرازول/i, "lansoprazole"],
  [/rabeprazole|pariet|rabicid|رابيبرازول|باريت/i, "rabeprazole"],
  [/dexlansoprazole|dexilant|ديكسلانسوبرازول/i, "dexlansoprazole"],
  [/vonoprazan|vonaspire|tuprazan|vonopra|فونوبرازان|فوناسباير|توبرازان/i, "vonoprazan"],
  [/famotidine|antodine|famotin|فاموتيدين|أنتودين/i, "famotidine"],
  [/alginate|gaviscon|جافيسكون/i, "alginic acid"],
  [/sucralfate|gastrofait|سوكرالفات/i, "sucralfate"],
  [/rifaximin|xifaxan|trective|gastrobiotic|idibact|ريفاكسيمين|جاستروبيوتيك|تريكتيف/i, "rifaximin"],
  [/lactulose|لاكتولوز|دوفالاك|duphalac/i, "lactulose"],
  [/prucalopride|resolor|prucasoft|بروكالوبرايد|ريزولور/i, "prucalopride"],
  [/polyethylene glycol|macrogol|movicol|موفيكول/i, "polyethylene glycol"],
  [/itopride|ganaton|إيتوبرايد|جاناتون/i, "itopride"],
  [/mosapride|fluxopride|gasmovac|موسابرايد|جازموفاك/i, "mosapride"],
  [/domperidone|motilium|gastromotil|موتيليوم|دومبيريدون/i, "domperidone"],
  [/mebeverine|duspatalin|coloverin|colospasmin|دوسباتالين|كولوفرين|ميبيفرين/i, "mebeverine"],
  [/trimebutine|gast-reg|tritone|جاست ريج|تريميبوتين/i, "trimebutine"],
  [/pinaverium|eldicet|إلديسيت/i, "pinaverium"],
  [/psyllium|agiolax|أجيولاكس/i, "psyllium"],
  [/picosulfate|picolax|بيكولاكس/i, "sodium picosulfate"],
  [/hyoscine|buscopan|بسكوبان/i, "hyoscine"],
  [/simethicone|disflatyl|ديسفلاتيل/i, "simethicone"],
  [/metronidazole|flagyl|amrizole|furazol|فلاجيل|ميترونيدازول|أمريزول|فيورازول/i, "metronidazole"],
  [/tinidazole|fasigyn|protozole|تينيدازول/i, "tinidazole"],
  [/nitazoxanide|nanazoxid|نانازوكسيد|نيتازوكسانيد/i, "nitazoxanide"],
  [/tetracycline|تتراسيكلين/i, "tetracycline"],
  [/doxycycline|vibramycin|دوكسيسيكلين/i, "doxycycline"],
  [/clarithromycin|klacid|كلاريثروميسين|كلاسيد/i, "clarithromycin"],
  [/amoxicillin|augmentin|e-mox|biomox|أوجمنتين|أموكسيسيلين|إيموكس/i, "amoxicillin"],
  [/levofloxacin|tavanic|leeflox|ليفوفلوكساسين|تافانيك/i, "levofloxacin"],
  [/ciprofloxacin|ciprobay|سيبروفلوكساسين/i, "ciprofloxacin"],
  [/bismuth|بزموث/i, "bismuth"],
  [/clopidogrel|plavix|بلافيكس|كلوبيدوجريل/i, "clopidogrel"],
  [/warfarin|marevan|ماريفان|وارفارين/i, "warfarin"],
  [/aspirin|aspocid|أسبرين|أسبوسيد/i, "aspirin"],
  [/diclofenac|voltaren|cataflam|فولتارين|كتافلام|ديكلوفيناك/i, "diclofenac"],
  [/ibuprofen|brufen|بروفين|إيبوبروفين/i, "ibuprofen"],
  [/octreotide|sandostatin|أوكتريوتيد|ساندوستاتين/i, "octreotide"],
  [/carvedilol|dilatrend|carvid|كارفيديلول|ديلاتريند/i, "carvedilol"],
  [/propranolol|inderal|بروبرانولول|إندرال/i, "propranolol"],
  [/mesalamine|pentasa|salofalk|asacol|mezavant|ميزالامين|بنتاسا|سالوفالك/i, "mesalamine"],
  [/azathioprine|imuran|أزاثيوبرين|إميوران/i, "azathioprine"],
  [/infliximab|remicade|remsima|إنفليكسيماب/i, "infliximab"],
  [/adalimumab|humira|amgevita|أداليموماب/i, "adalimumab"],
  [/budesonide|entocort|budenofalk|cortiment|بوديسونيد/i, "budesonide"],
  [/prednisolone|prednisone|solupred|hostacortin|بريدنيزولون|سوليوبريد|كورتيزون/i, "prednisone"],
  [/ursodiol|ursodeoxycholic|ursofalk|ursogall|ursoplus|أورسوفالك|أورسوديول/i, "ursodiol"],
  [/cholestyramine|questran|كوليستيرامين|كويستران/i, "cholestyramine"],
  [/pancrelipase|creon|كريون/i, "pancrelipase"],
  [/ondansetron|zofran|danset|أوندانسيترون|زوفران|دانسيت/i, "ondansetron"],
  [/metoclopramide|primperan|ميتوكلوبراميد|بريمبيران/i, "metoclopramide"],
  [/spironolactone|aldactone|lasilactone|سبيرونولاكتون|ألداكتون|لازيلاكتون/i, "spironolactone"],
  [/furosemide|lasix|لازيكس|فيوروسيميد/i, "furosemide"],
  [/ceftriaxone|rocephin|wintriaxone|سيفترياكسون/i, "ceftriaxone"],
  [/cefotaxime|claforan|كلافوران|سيفوتاكسيم/i, "cefotaxime"],
  [/piperacillin|tazocin|تازوسين/i, "piperacillin"],
  [/vancomycin|فانكومايسين/i, "vancomycin"],
  [/tenofovir|viread|vemlidy|تينوفوفير/i, "tenofovir"],
  [/entecavir|baraclude|إنتيكافير/i, "entecavir"],
  [/terlipressin|glypressin|تيرليبريسين/i, "terlipressin"],
  [/ustekinumab|stelara|ستيلارا/i, "ustekinumab"],
  [/vedolizumab|entyvio|إنتيفيو/i, "vedolizumab"],
  [/diltiazem|ديلتيازيم/i, "diltiazem"],
  [/nitroglycerin|glyceryl trinitrate/i, "nitroglycerin"],
  [/escitalopram|cipralex|estikan|سيبرالكس|إسيتالوبرام/i, "escitalopram"],
  [/sertraline|lustral|moodapex|لوسترال|سيرترالين/i, "sertraline"],
  [/propranolol|inderal|إندرال|اندرال|بروبرانولول/i, "propranolol"],
  [/fluoxetine|prozac|philozac|فلوكستين|بروزاك/i, "fluoxetine"],
  [/amitriptyline|tryptizol|تريبتيزول|أميتريبتيلين/i, "amitriptyline"],
  [/duloxetine|cymbalta|دولوكستين|سيمبالتا/i, "duloxetine"],
  [/carbamazepine|tegretol|تيجريتول|كاربامازيبين/i, "carbamazepine"],
  [/carbimazole|neomercazole|نيوميركازول|كاربيمازول/i, "methimazole"],
  [/tamsulosin|omnic|tamsulin|أومنيك|تامسولوسين/i, "tamsulosin"],
  [/nitrofurantoin|uvamin|macrofuran|يوفامين|نيتروفيورانتوين/i, "nitrofurantoin"],
  [/fosfomycin|monuril|مونوريل|فوسفوميسين/i, "fosfomycin"],
  [/levothyroxine|eltroxin|euthyrox|إلتروكسين|يوثيروكس/i, "levothyroxine"],
  [/betahistine|betaserc|verserc|بيتاسيرك|بيتاهيستين/i, "betahistine"],
  [/valacyclovir|valtrex|فالتريكس/i, "valacyclovir"],
  [/acyclovir|zovirax|lovir|زوفيراكس|أسيكلوفير/i, "acyclovir"],
  [/acetaminophen|paracetamol|panadol|abimol|بنادول|باراسيتامول/i, "acetaminophen"],
  [/sumatriptan|imigran|سوماتريبتان/i, "sumatriptan"],
];

const ARABIC_CLINICAL_TOPIC_MAP: Array<[RegExp, string]> = [
  [/جرثومة المعدة|هليكوباكتر/i, "Helicobacter pylori"],
  [/قرحة المعدة|قرحة الاثني عشر|قرحة/i, "peptic ulcer"],
  [/ارتجاع المريء|ارتجاع|حموضة/i, "gastroesophageal reflux disease"],
  [/عسر الهضم/i, "functional dyspepsia"],
  [/تليف الكبد|تليف/i, "liver cirrhosis"],
  [/استسقاء|مية في البطن|مية بالبطن/i, "ascites"],
  [/غيبوبة كبدية|اعتلال دماغي كبدي/i, "hepatic encephalopathy"],
  [/دوالي المريء|دوالي/i, "esophageal varices"],
  [/سرطان الكبد|أورام الكبد/i, "hepatocellular carcinoma"],
  [/الكبد الدهني/i, "fatty liver disease"],
  [/التهاب البنكرياس/i, "pancreatitis"],
  [/حصوات المرارة|التهاب المرارة|المرارة/i, "cholelithiasis"],
  [/التهاب القنوات المرارية|الصفرا الانسدادية/i, "cholangitis"],
  [/التهاب القولون التقرحي/i, "ulcerative colitis"],
  [/كرونز/i, "Crohn disease"],
  [/القولون العصبي/i, "irritable bowel syndrome"],
  [/حساسية الجلوتين|سيلياك/i, "celiac disease"],
  [/بلهارسيا/i, "schistosomiasis"],
  [/فيروس سي/i, "hepatitis C"],
  [/فيروس بي/i, "hepatitis B"],
  [/نزيف الجهاز الهضمي|براز أسود|قيء دموي/i, "gastrointestinal bleeding"],
  [/صعوبة البلع/i, "dysphagia"],
  [/سرطان القولون/i, "colorectal cancer"],
  [/بواسير/i, "hemorrhoids"],
  [/شرخ شرجي/i, "anal fissure"],
  [/إسهال|اسهال/i, "diarrhea"],
  [/إمساك|امساك/i, "constipation"],
  [/أنيميا|فقر دم/i, "iron deficiency anemia"],
  [/أميبا|اميبا|دوسنتاريا/i, "amebiasis"],
  [/جيارديا/i, "giardiasis"],
  [/التهاب البريتون|التهاب السائل البريتوني/i, "spontaneous bacterial peritonitis"],
  [/الصفرا|يرقان/i, "obstructive jaundice"],
  // Psychological, Psychosomatic & Autonomic Panic presentations (Egyptian Arabic)
  [/هموت|بموت|روحي بتتسحب|نوبة هلع|هلع|خوف شديد|رعب شديد/i, "panic disorder"],
  [/سخن وساقع|مرة سخن|مرة ساقع|هبو وسقعة|قشعريرة|بعرق جامد|عرق بارد/i, "panic disorder autonomic"],
  [/قلق|توتر|عصبية|ضغط نفسي|مضغوط نفسيا/i, "generalized anxiety disorder"],
  [/اكتئاب|مكتئب|زعلان|ماليش نفس للحياة|أرق|مبنامش/i, "major depressive disorder"],
  [/تنميل|شكشكة|كتمة في نفسي|كتمة نفس|مخنوق/i, "somatic symptom disorder"],
  // Cardiology, Endocrine, Neurology, Respiratory, Urology & Rheumatology
  [/قلبي بيدق|خفقان|رفرفة|ضربات قلب/i, "supraventricular tachycardia"],
  [/وجع في الصدر|ألم في الصدر|ضيق تنفس|نهجان/i, "acute coronary syndrome"],
  [/غدة درقية|نشاط الغدة|خمول الغدة/i, "hyperthyroidism"],
  [/سكر|هبوط سكر|دوخة وعرق/i, "hypoglycemia"],
  [/صداع نصفي|صداع جامد|صداع مزمن|صداع/i, "migraine headache"],
  [/دوخة|دوار|الدنيا بتلف/i, "benign paroxysmal positional vertigo"],
  [/حرقان في البول|حرقان بول|مغص كلوي|حصوة/i, "urinary tract infection"],
  [/كحة|سعال|بلغم|ربو|حساسية صدر/i, "bronchial asthma"],
  [/ضغط عالي|الضغط عالي|ارتفاع الضغط/i, "hypertension"],
  [/آلام المفاصل|وجع مفاصل|روماتويد/i, "rheumatoid arthritis"],
];

const WITHDRAWN_OR_BANNED_DRUGS_REGEX =
  /\b(ranitidine|zantac|cisapride|propulsid|رانيتيدين|زانتاك)\b/i;

export function containsWithdrawnDrug(text: string): boolean {
  return WITHDRAWN_OR_BANNED_DRUGS_REGEX.test(text);
}

export function extractDrugNames(text: string): string[] {
  const found: string[] = [];
  for (const [pattern, generic] of DRUG_ALIAS_TO_GENERIC) {
    if (pattern.test(text) && !found.includes(generic)) {
      found.push(generic);
    }
  }
  return found.slice(0, 2);
}

export function extractMedicalSearchQuery(raw: string): string {
  // 1. Check Arabic clinical phrases first
  for (const [pattern, englishTopic] of ARABIC_CLINICAL_TOPIC_MAP) {
    if (pattern.test(raw)) {
      return englishTopic;
    }
  }

  // 2. Clean English medical text
  const withoutParens = raw.replace(/\([^)]*\)/g, " ").trim();
  const primaryClause =
    withoutParens
      .split(/\s*(?:\/|\bon\b|\bwith\b|\bin\b)\s*/i)[0]
      ?.trim() || withoutParens;

  const words = primaryClause
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !QUESTION_STOPWORDS.has(w.toLowerCase()));

  return words.slice(0, 4).join(" ").trim();
}

function stripTags(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 1. NIH / NLM PubMed & MEDLINE E-Utilities (Peer-Reviewed Guidelines & Abstracts)
 */
export async function fetchPubMedEvidence(
  rawTopic: string,
  options: {
    maxResults?: number;
    includeAbstracts?: boolean;
    timeoutMs?: number;
  } = {}
): Promise<MedicalReference[]> {
  const {
    maxResults = 2,
    includeAbstracts = false,
    timeoutMs = 2400,
  } = options;

  const cleanTopic = extractMedicalSearchQuery(rawTopic);
  if (!cleanTopic || cleanTopic.length < 3) return [];

  const cacheKey = `${cleanTopic.toLowerCase()}|${maxResults}|${includeAbstracts ? 1 : 0}`;
  const cached = readCache(PUBMED_CACHE, cacheKey);
  if (cached !== undefined) return cached;

  const topicClause =
    cleanTopic.split(/\s+/).length <= 3
      ? `"${cleanTopic}"[Title/Abstract]`
      : cleanTopic
          .split(/\s+/)
          .map((w) => `${w}[Title/Abstract]`)
          .join(" AND ");

  try {
    const strictTerm = `(${topicClause}) AND (Practice Guideline[Publication Type] OR Guideline[Publication Type] OR Consensus Development Conference[Publication Type] OR Systematic Review[Publication Type] OR Review[Publication Type]) AND ("2018"[Date - Publication] : "3000"[Date - Publication])`;
    const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=${maxResults}&sort=relevance&term=${encodeURIComponent(
      strictTerm
    )}`;

    const sRes = await fetch(searchUrl, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!sRes.ok) return [];

    const sJson = (await sRes.json()) as {
      esearchresult?: { idlist?: string[] };
    };
    let ids = sJson.esearchresult?.idlist ?? [];

    if (ids.length === 0) {
      const broadTerm = `(${cleanTopic}) AND (guideline[Title/Abstract] OR consensus[Title/Abstract] OR management[Title/Abstract])`;
      const bRes = await fetch(
        `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=${maxResults}&sort=relevance&term=${encodeURIComponent(
          broadTerm
        )}`,
        { signal: AbortSignal.timeout(timeoutMs) }
      );
      if (bRes.ok) {
        const bJson = (await bRes.json()) as {
          esearchresult?: { idlist?: string[] };
        };
        ids = bJson.esearchresult?.idlist ?? [];
      }
    }

    if (ids.length === 0) return [];

    const sumPromise = fetch(
      `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(
        ","
      )}`,
      { signal: AbortSignal.timeout(timeoutMs) }
    );

    const xmlPromise = includeAbstracts
      ? fetch(
          `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id=${ids.join(
            ","
          )}`,
          { signal: AbortSignal.timeout(timeoutMs) }
        ).catch(() => null)
      : Promise.resolve(null);

    const [sumRes, xmlRes] = await Promise.all([sumPromise, xmlPromise]);
    if (!sumRes.ok) return [];

    const sumJson = (await sumRes.json()) as {
      result?: Record<
        string,
        { title?: string; source?: string; pubdate?: string }
      >;
    };

    const abstractByPmid: Record<string, string> = {};
    if (xmlRes && xmlRes.ok) {
      const xmlText = await xmlRes.text();
      const articles = xmlText.split("<PubmedArticle>");
      for (const art of articles.slice(1)) {
        const pmidMatch = art.match(/<PMID[^>]*>(\d+)<\/PMID>/);
        if (!pmidMatch?.[1]) continue;
        const absParts = Array.from(
          art.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)
        ).map((m) => stripTags(m[1] ?? ""));
        if (absParts.length > 0) {
          abstractByPmid[pmidMatch[1]] = absParts.join(" ").slice(0, 520);
        }
      }
    }

    const refs: MedicalReference[] = [];
    for (const id of ids) {
      const doc = sumJson.result?.[id];
      if (!doc?.title) continue;
      const yearMatch = (doc.pubdate ?? "").match(/\b(19|20)\d{2}\b/);
      refs.push({
        pmid: id,
        title: stripTags(doc.title).replace(/\.$/, ""),
        journal: doc.source ?? "PubMed / MEDLINE",
        year: yearMatch?.[0] ?? doc.pubdate ?? "",
        url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
        source: "PubMed",
        abstractSnippet: abstractByPmid[id],
      });
    }

    writeCache(PUBMED_CACHE, cacheKey, refs);
    return refs;
  } catch {
    return [];
  }
}

/**
 * 2. U.S. FDA OpenFDA Official Drug Labeling API (Dosing, Contraindications, Interactions)
 */
export async function fetchOpenFdaDrugLabel(
  genericName: string,
  timeoutMs = 2300
): Promise<MedicalReference | null> {
  if (!genericName) return null;
  try {
    const clean = genericName.replace(/[^a-zA-Z0-9\s-]/g, "").trim();
    if (!clean) return null;
    const cacheKey = clean.toLowerCase();
    const cached = readCache(OPENFDA_CACHE, cacheKey);
    if (cached !== undefined) return cached;

    const url = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(
      clean
    )}"+OR+openfda.substance_name:"${encodeURIComponent(clean)}"&limit=1`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      if (res.status === 404) {
        writeCache(OPENFDA_CACHE, cacheKey, null);
      }
      return null;
    }
    const json = (await res.json()) as {
      results?: Array<{
        id?: string;
        openfda?: {
          brand_name?: string[];
          generic_name?: string[];
          spl_set_id?: string[];
        };
        indications_and_usage?: string[];
        dosage_and_administration?: string[];
        contraindications?: string[];
        drug_interactions?: string[];
        use_in_specific_populations?: string[];
      }>;
    };

    const item = json.results?.[0];
    if (!item) return null;

    const brand = item.openfda?.brand_name?.[0] ?? genericName;
    const generic = item.openfda?.generic_name?.[0] ?? genericName;
    const setId = item.openfda?.spl_set_id?.[0];

    const snippetParts: string[] = [];
    if (item.dosage_and_administration?.[0]) {
      snippetParts.push(
        `Dosage: ${stripTags(item.dosage_and_administration[0]).slice(0, 260)}`
      );
    }
    if (item.contraindications?.[0]) {
      snippetParts.push(
        `Contraindications: ${stripTags(item.contraindications[0]).slice(0, 200)}`
      );
    }
    if (item.drug_interactions?.[0]) {
      snippetParts.push(
        `Interactions: ${stripTags(item.drug_interactions[0]).slice(0, 240)}`
      );
    }
    if (item.use_in_specific_populations?.[0]) {
      snippetParts.push(
        `Special Populations: ${stripTags(
          item.use_in_specific_populations[0]
        ).slice(0, 180)}`
      );
    }

    const refResult: MedicalReference = {
      pmid: `FDA-${genericName.toUpperCase()}`,
      title: `FDA Prescribing Information: ${generic} (${brand})`,
      journal: "U.S. FDA Drug Label",
      year: "Official",
      url: setId
        ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setId}`
        : `https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=${encodeURIComponent(
            genericName
          )}`,
      source: "FDA",
      abstractSnippet: snippetParts.join(" | "),
    };
    writeCache(OPENFDA_CACHE, cacheKey, refResult);
    return refResult;
  } catch {
    return null;
  }
}

/**
 * 3. NIH / NLM MedlinePlus Health Topics API (Official Clinical & Disease Reference)
 */
export async function fetchMedlinePlusTopic(
  rawTopic: string,
  timeoutMs = 2200
): Promise<MedicalReference | null> {
  const cleanTopic = extractMedicalSearchQuery(rawTopic);
  if (!cleanTopic || cleanTopic.length < 3) return null;

  const cacheKey = cleanTopic.toLowerCase();
  const cached = readCache(MEDLINE_CACHE, cacheKey);
  if (cached !== undefined) return cached;

  try {
    const url = `https://wsearch.nlm.nih.gov/ws/query?db=healthTopics&term=${encodeURIComponent(
      cleanTopic
    )}&retmax=1`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const xml = await res.text();
    const docMatch = xml.match(/<document[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/document>/);
    if (!docMatch) return null;

    const docUrl = docMatch[1] ?? "";
    const docBody = docMatch[2] ?? "";
    const titleMatch = docBody.match(
      /<content name="title">([\s\S]*?)<\/content>/
    );
    const summaryMatch = docBody.match(
      /<content name="FullSummary">([\s\S]*?)<\/content>/
    );
    const title = stripTags(titleMatch?.[1] ?? cleanTopic);
    const summary = stripTags(summaryMatch?.[1] ?? "").slice(0, 400);

    if (!docUrl || !title) return null;

    const medlineResult: MedicalReference = {
      pmid: `NLM-${cleanTopic.replace(/\s+/g, "-").slice(0, 20)}`,
      title: `NIH MedlinePlus: ${title}`,
      journal: "NIH MedlinePlus",
      year: "NLM",
      url: docUrl,
      source: "MedlinePlus",
      abstractSnippet: summary || undefined,
    };
    writeCache(MEDLINE_CACHE, cacheKey, medlineResult);
    return medlineResult;
  } catch {
    return null;
  }
}

/**
 * Queries Europe PMC (EMBL-EBI) for peer-reviewed European & UK clinical guidelines
 * and high-impact GI/Hepatology/Internal Medicine reviews (EASL, ESGE, ECCO, NICE, BMJ, Gut, Lancet).
 */
export async function fetchEuropePmcEvidence(
  topic: string,
  timeoutMs = 2400
): Promise<MedicalReference[]> {
  const cleanTopic = topic
    .replace(/\([^)]*\)/g, " ")
    .replace(/[/,+]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleanTopic || cleanTopic.length < 3) return [];

  const cacheKey = `epmc:${cleanTopic.toLowerCase()}`;
  const cached = readCache(EUROPEPMC_CACHE, cacheKey);
  if (cached !== undefined) return cached;

  try {
    const query = encodeURIComponent(
      `(${cleanTopic}) AND (guideline OR "systematic review" OR consensus OR management) AND (PUB_YEAR:[2020 TO 2026])`
    );
    const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${query}&format=json&pageSize=2&resultType=core&sort=CITED%20desc`;
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      resultList?: {
        result?: Array<{
          pmid?: string;
          id?: string;
          title?: string;
          journalTitle?: string;
          pubYear?: string;
          abstractText?: string;
        }>;
      };
    };

    const items = data.resultList?.result ?? [];
    const refs: MedicalReference[] = [];
    for (const item of items.slice(0, 2)) {
      const title = stripTags(item.title ?? "").trim();
      if (!title) continue;
      const pmid = item.pmid || item.id || "";
      const snippet = item.abstractText
        ? stripTags(item.abstractText).slice(0, 380)
        : undefined;
      refs.push({
        pmid: pmid ? `EPMC-${pmid}` : `EPMC-${refs.length + 1}`,
        title,
        journal: item.journalTitle || "Europe PMC",
        year: item.pubYear || "2024",
        url: item.pmid
          ? `https://europepmc.org/article/MED/${item.pmid}`
          : `https://europepmc.org/search?query=${encodeURIComponent(cleanTopic)}`,
        source: "EuropePMC",
        abstractSnippet: snippet,
      });
    }
    writeCache(EUROPEPMC_CACHE, cacheKey, refs);
    return refs;
  } catch {
    return [];
  }
}

/**
 * Queries NCBI StatPearls Bookshelf (via Europe PMC SRC:NBK) for authoritative
 * textbook-level clinical diagnostic criteria, differentials, and treatment protocols.
 */
export async function fetchStatPearlsSummary(
  topic: string,
  timeoutMs = 2200
): Promise<MedicalReference | null> {
  const cleanTopic = topic
    .replace(/\([^)]*\)/g, " ")
    .replace(/[/,+]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleanTopic || cleanTopic.length < 3) return null;

  const cacheKey = `sp:${cleanTopic.toLowerCase()}`;
  const cached = readCache(STATPEARLS_CACHE, cacheKey);
  if (cached !== undefined) return cached;

  try {
    const query = encodeURIComponent(
      `(${cleanTopic}) AND ("StatPearls" OR BOOK_ID:NBK*)`
    );
    const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${query}&format=json&pageSize=1&resultType=core`;
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      resultList?: {
        result?: Array<{
          pmid?: string;
          id?: string;
          title?: string;
          pubYear?: string;
          abstractText?: string;
        }>;
      };
    };
    const item = data.resultList?.result?.[0];
    if (!item?.title) return null;

    const result: MedicalReference = {
      pmid: `NBK-${item.pmid || item.id || "SP"}`,
      title: `StatPearls: ${stripTags(item.title)}`,
      journal: "NIH StatPearls",
      year: item.pubYear || "2025",
      url: item.pmid
        ? `https://pubmed.ncbi.nlm.nih.gov/${item.pmid}/`
        : `https://www.ncbi.nlm.nih.gov/books/?term=${encodeURIComponent(cleanTopic)}+statpearls`,
      source: "StatPearls",
      abstractSnippet: item.abstractText
        ? stripTags(item.abstractText).slice(0, 380)
        : undefined,
    };
    writeCache(STATPEARLS_CACHE, cacheKey, result);
    return result;
  } catch {
    return null;
  }
}

const INFLIGHT_EVIDENCE = new Map<
  string,
  Promise<{ references: MedicalReference[]; evidenceContextBlock: string }>
>();

/**
 * Unified 5-Source Verified Medical Evidence Retriever:
 * Queries NIH PubMed + Europe PMC (EASL/ESGE/ECCO/NICE/BMJ/Lancet) + NIH StatPearls
 * + U.S. FDA Drug Labels + NIH MedlinePlus in parallel, with in-flight deduplication.
 */
export async function fetchMultiSourceMedicalEvidence(
  question: string,
  fallbackCondition?: string
): Promise<{
  references: MedicalReference[];
  evidenceContextBlock: string;
}> {
  const extractedTopic = extractMedicalSearchQuery(question);
  const searchTopic =
    extractedTopic.length >= 3 ? extractedTopic : fallbackCondition ?? "";
  const detectedDrugs = extractDrugNames(question);
  const inflightKey = `${searchTopic.toLowerCase()}|${detectedDrugs.join(",")}`;

  const existing = INFLIGHT_EVIDENCE.get(inflightKey);
  if (existing) return existing;

  const work = (async () => {
    try {
      const [pubmedRefs, europePmcRefs, statPearlsRef, fdaResults, medlineRef] =
        await Promise.all([
          searchTopic
            ? fetchPubMedEvidence(searchTopic, {
                maxResults: 2,
                includeAbstracts: true,
                timeoutMs: 2800,
              })
            : Promise.resolve([]),
          searchTopic
            ? fetchEuropePmcEvidence(searchTopic, 2200)
            : Promise.resolve([]),
          searchTopic
            ? fetchStatPearlsSummary(searchTopic, 2000)
            : Promise.resolve(null),
          Promise.all(
            detectedDrugs.map((drug) => fetchOpenFdaDrugLabel(drug, 2800))
          ),
          searchTopic
            ? fetchMedlinePlusTopic(searchTopic, 2400)
            : Promise.resolve(null),
        ]);

      // Deduplicate by title across PubMed & Europe PMC so every citation adds unique value
      const seenTitles = new Set<string>();
      const dedup = (arr: MedicalReference[]) =>
        arr.filter((r) => {
          const key = r.title.toLowerCase().slice(0, 60);
          if (seenTitles.has(key)) return false;
          seenTitles.add(key);
          return true;
        });

      const combined: MedicalReference[] = dedup([
        ...fdaResults.filter((r): r is MedicalReference => Boolean(r)),
        ...pubmedRefs,
        ...europePmcRefs,
        ...(statPearlsRef ? [statPearlsRef] : []),
        ...(medlineRef ? [medlineRef] : []),
      ]).slice(0, 6);

      if (combined.length === 0) {
        return { references: [], evidenceContextBlock: "" };
      }

      const lines = combined.map((ref, idx) => {
        const tag = ref.source ?? "Medical Source";
        return `[Source ${idx + 1} — ${tag} | ${ref.journal} (${ref.year})]: "${ref.title}"${
          ref.abstractSnippet ? `\n  Clinical Excerpt: ${ref.abstractSnippet}` : ""
        }`;
      });

      return {
        references: combined,
        evidenceContextBlock: `\n\nLIVE VERIFIED OFFICIAL MEDICAL SOURCES (NIH PubMed / Europe PMC [EASL-ESGE-ECCO-NICE] / NIH StatPearls / U.S. FDA Drug Labels / NIH MedlinePlus — synthesize and cite these verified clinical facts alongside ACG, AGA, AASLD, EASL, ESGE, ASGE, ECCO, Rome IV, TG18, Baveno VII, WHO & ACC/AHA guidelines):\n${lines.join(
          "\n"
        )}`,
      };
    } finally {
      INFLIGHT_EVIDENCE.delete(inflightKey);
    }
  })();

  INFLIGHT_EVIDENCE.set(inflightKey, work);
  return work;
}
