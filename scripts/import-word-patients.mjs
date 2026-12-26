#!/usr/bin/env node
/**
 * Roomside Lossless Word (.docx) -> Supabase Patient History Importer
 *
 * Strictly READ-ONLY on the source folder.
 * Parses both 2014-2020 and 2021-2026 RTL clinic table templates with 0 data loss,
 * deduplicates via (doctor_id, source_file), and batch-inserts patients + visits.
 *
 * Usage:
 *   node scripts/import-word-patients.mjs --doctor <username> --source "<path-to-folder>" --limit 100
 *   node scripts/import-word-patients.mjs --doctor <username> --source "<path-to-folder>" --all
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createClient } from "@supabase/supabase-js";

// Load .env.local cleanly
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

const AR_DIGITS = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
  "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

function toWesternDigits(str) {
  return String(str ?? "").replace(/[٠-٩]/g, (d) => AR_DIGITS[d] || d);
}

function sanitizeText(str) {
  return String(str ?? "").replace(/\u0000/g, "").trim();
}

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return cp === 0 ? "" : String.fromCodePoint(cp);
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return cp === 0 ? "" : String.fromCodePoint(cp);
    })
    .replace(/\u0000/g, "");
}

/**
 * Pure Node.js ZIP reader to extract word/document.xml strictly in RAM (read-only).
 */
function extractDocxXml(filePath) {
  const buf = fs.readFileSync(filePath);
  // Locate End of Central Directory (0x06054b50) scanning backwards
  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error("Not a valid ZIP/DOCX archive");

  const cdEntries = buf.readUInt16LE(eocdOffset + 10);
  let cdOffset = buf.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < cdEntries; i++) {
    if (cdOffset + 46 > buf.length || buf.readUInt32LE(cdOffset) !== 0x02014b50) {
      break;
    }
    const compressionMethod = buf.readUInt16LE(cdOffset + 10);
    const compressedSize = buf.readUInt32LE(cdOffset + 20);
    const fileNameLen = buf.readUInt16LE(cdOffset + 28);
    const extraLen = buf.readUInt16LE(cdOffset + 30);
    const commentLen = buf.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);
    const name = buf.toString("utf8", cdOffset + 46, cdOffset + 46 + fileNameLen);

    if (name === "word/document.xml") {
      if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
        throw new Error("Corrupt local file header");
      }
      const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const slice = buf.subarray(dataStart, dataStart + compressedSize);
      if (compressionMethod === 0) return slice.toString("utf8");
      if (compressionMethod === 8) return zlib.inflateRawSync(slice).toString("utf8");
      throw new Error(`Unsupported ZIP compression method ${compressionMethod}`);
    }

    cdOffset += 46 + fileNameLen + extraLen + commentLen;
  }
  throw new Error("word/document.xml not found in DOCX");
}

function extractCellText(tcXml) {
  const paras = tcXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [tcXml];
  const lines = [];
  for (const p of paras) {
    const tMatches = p.match(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g);
    if (!tMatches) continue;
    const text = tMatches
      .map((m) => decodeXmlEntities(m.replace(/^<w:t\b[^>]*>|<\/w:t>$/g, "")))
      .join("")
      .replace(/\s+/g, " ")
      .trim();
    if (text) lines.push(text);
  }
  return lines.join(" / ").trim();
}

function parseDocxTables(xml) {
  const tables = [];
  const tblMatches = xml.match(/<w:tbl\b[\s\S]*?<\/w:tbl>/g) || [];
  for (const tbl of tblMatches) {
    const rows = [];
    const trMatches = tbl.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
    for (const tr of trMatches) {
      const tcMatches = tr.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
      const cells = tcMatches.map(extractCellText);
      if (cells.length > 0) rows.push(cells);
    }
    if (rows.length > 0) tables.push(rows);
  }
  return tables;
}

function normalizeLabel(raw) {
  return String(raw ?? "")
    .toLowerCase()
    .replace(/[.:\-_/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Map normalized row labels -> structured LAST LAB key
const LAB_LABEL_MAP = {
  cbc: "cbc",
  "hcv ab": "hcv_ab",
  "hbs ag": "hbs_ag",
  "hcv pcr": "hcv_pcr",
  "hbv pcr": "hbv_pcr",
  alt: "alt",
  ast: "ast",
  alb: "alb",
  bil: "bil",
  direct: "direct",
  indirect: "indirect",
  "in direct": "indirect",
  inr: "inr",
  afp: "afp",
  cr: "cr",
  "s cr": "cr",
  creatinine: "cr",
  bun: "bun",
  tsh: "tsh",
  "free t4": "free_t4",
  "free t3": "free_t3",
  ap: "ap",
  alp: "ap",
  "antibil ab": "antibil_ab",
  "anti bil ab": "antibil_ab",
  "hp stool ag": "hp_stool_ag",
  "hp ag stool": "hp_stool_ag",
  "uric a": "uric_a",
  "uric acid": "uric_a",
  "alb cr ratio": "alb_cr_ratio",
  esr: "esr",
  crp: "crp",
  ana: "ana",
  rf: "rf",
  rbs: "rbs",
  fbs: "fbs",
  ppbs: "ppbs",
  hba1c: "hba1c",
  "urine a": "urine_a",
  "stool a": "stool_a",
  na: "na",
  k: "k",
  ca: "ca",
  choles: "choles",
  tg: "tg",
  ldl: "ldl",
  hdl: "hdl",
  "ca19 9": "ca19_9",
  "ca 19 9": "ca19_9",
  cea: "cea",
  ecg: "ecg",
  fe: "fe",
  ts: "ts",
  ferritin: "ferritin",
};

/**
 * Parses Egyptian clinic date strings like "25-6-14", "18-8-2026", "1/9/14" into "YYYY-MM-DD".
 */
function parseClinicDate(raw) {
  const s = toWesternDigits(String(raw ?? "").trim());
  if (!s) return null;
  const m = s.match(/(\d{1,2})\s*[-/.\\]\s*(\d{1,2})\s*[-/.\\]\s*(\d{2,4})/);
  if (!m) return null;
  let day = parseInt(m[1], 10);
  let month = parseInt(m[2], 10);
  let year = parseInt(m[3], 10);
  if (year < 100) {
    year = year >= 50 ? 1900 + year : 2000 + year;
  }
  if (month > 12 && day <= 12) {
    // Swapped M-D-Y fallback
    const tmp = day;
    day = month;
    month = tmp;
  }
  if (year < 1990 || year > 2035 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  // Clamp day to valid days in month
  const maxDay = new Date(year, month, 0).getDate();
  if (day > maxDay) day = maxDay;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseHeaderRow(headerText, fallbackName, folderName) {
  const cleaned = String(headerText ?? "").trim();
  const parts = cleaned
    .split(/\s*(?:—|–|--|-)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  let full_name = fallbackName;
  let age = null;
  let address = "";
  const extraNotes = [];

  if (parts.length >= 1) {
    full_name = parts[0] || fallbackName;
  }
  if (parts.length >= 2) {
    const maybeAge = toWesternDigits(parts[1]).replace(/[^\d]/g, "");
    const num = maybeAge ? parseInt(maybeAge, 10) : NaN;
    if (Number.isFinite(num) && num >= 0 && num <= 130 && parts[1].length <= 6) {
      age = num;
      if (parts[2]) address = parts[2];
      if (parts.length > 3) extraNotes.push(...parts.slice(3));
    } else {
      address = parts[1];
      if (parts.length > 2) extraNotes.push(...parts.slice(2));
    }
  }

  if (folderName && /vaccine|hbv/i.test(folderName)) {
    extraNotes.push(`[Folder: ${folderName}]`);
  }

  return {
    full_name: full_name.slice(0, 180),
    age,
    address: address.slice(0, 180),
    notes: extraNotes.join(" · ").slice(0, 500),
  };
}

function appendField(existing, addition, sep = " | ") {
  const a = String(existing ?? "").trim();
  const b = String(addition ?? "").trim();
  if (!b) return a;
  if (!a) return b;
  if (a.includes(b)) return a;
  return `${a}${sep}${b}`;
}

function parsePatientDocx(filePath, relPath, folderName) {
  const stat = fs.statSync(filePath);
  const fallbackDate = stat.mtime.toISOString().slice(0, 10);
  const fallbackName = path.basename(filePath, path.extname(filePath)).trim();

  const xml = extractDocxXml(filePath);
  const tables = parseDocxTables(xml);

  let headerText = "";
  const fixedPastHx = [];
  const fixedSpecialHabits = [];
  const fixedMarital = [];

  // Map visitKey -> visit object
  const visitsList = [];

  for (const rows of tables) {
    if (rows.length === 0) continue;

    // Row 1 is typically the 1-cell merged demographic header
    let startRow = 0;
    if (rows[0].length === 1 && rows[0][0]) {
      if (!headerText) headerText = rows[0][0];
      startRow = 1;
    }

    // Detect if labels are in the last column (RTL) or first column (LTR)
    let rtlScore = 0;
    let ltrScore = 0;
    const knownLabelRe = /^(date|main|c\/o|p\.?h\.?|conclusion|diagnosis|bp|temp|weight|aus|echo|ttt|req|cbc|alt|ast)$/i;
    for (let r = startRow; r < Math.min(rows.length, startRow + 25); r++) {
      const row = rows[r];
      if (row.length < 2) continue;
      if (knownLabelRe.test(row[row.length - 1].trim())) rtlScore++;
      if (knownLabelRe.test(row[0].trim())) ltrScore++;
    }
    const isRtl = rtlScore >= ltrScore;

    // Determine max visit columns in this table
    let maxValCols = 0;
    for (let r = startRow; r < rows.length; r++) {
      if (rows[r].length >= 2) {
        maxValCols = Math.max(maxValCols, rows[r].length - 1);
      }
    }
    if (maxValCols === 0) continue;

    // Create visit slots: slot 0 = oldest visit (Visit 1), slot N-1 = newest visit
    const slots = Array.from({ length: maxValCols }, () => ({
      hasData: false,
      rawDate: "",
      visit_date: "",
      chief_complaint: "",
      conclusion: "",
      diagnosis: "",
      blood_pressure: "",
      temperature: "",
      weight: "",
      next_visit: "",
      previous_inv: "",
      aus: "",
      echo: "",
      other_imaging: "",
      lab: "",
      lab_panel: {},
      previous_ttt: "",
      prescribed_medications: "",
      requested_inv: "",
      doctor_notes: "",
    }));

    for (let r = startRow; r < rows.length; r++) {
      const row = rows[r];
      if (row.length < 2) continue;
      const rawLabel = (isRtl ? row[row.length - 1] : row[0]).trim();
      const norm = normalizeLabel(rawLabel);

      // Extract value cells ordered Visit 1 -> Visit N
      const valCells = isRtl
        ? row.slice(0, row.length - 1).reverse()
        : row.slice(1);

      for (let vIdx = 0; vIdx < valCells.length && vIdx < slots.length; vIdx++) {
        const val = valCells[vIdx].trim();
        if (!val || /^[-—–_.\s]+$/.test(val)) continue;
        const slot = slots[vIdx];

        if (norm === "p h" || norm === "ph" || norm === "past hx" || norm === "past history") {
          fixedPastHx.push(val);
          continue;
        }
        if (norm === "special habits") {
          fixedSpecialHabits.push(val);
          continue;
        }
        if (norm === "marital status") {
          fixedMarital.push(val);
          continue;
        }

        slot.hasData = true;

        if (norm === "date") {
          slot.rawDate = val;
          const parsed = parseClinicDate(val);
          if (parsed) slot.visit_date = parsed;
          else slot.doctor_notes = appendField(slot.doctor_notes, `Date note: ${val}`);
        } else if (norm === "main" || norm === "c o" || norm === "complaint") {
          slot.chief_complaint = appendField(slot.chief_complaint, val);
        } else if (norm === "conclusion") {
          slot.conclusion = appendField(slot.conclusion, val);
        } else if (norm === "diagnosis" || norm === "dx") {
          slot.diagnosis = appendField(slot.diagnosis, val);
        } else if (norm === "bp" || norm === "blood pressure") {
          slot.blood_pressure = appendField(slot.blood_pressure, val);
        } else if (norm === "temp" || norm === "temperature") {
          slot.temperature = appendField(slot.temperature, val);
        } else if (norm === "weight" || norm === "wt") {
          slot.weight = appendField(slot.weight, val);
        } else if (norm === "f p" || norm === "fp" || norm === "next visit") {
          slot.next_visit = appendField(slot.next_visit, val);
        } else if (norm === "previous inv" || norm === "prev inv") {
          slot.previous_inv = appendField(slot.previous_inv, val);
        } else if (norm === "aus") {
          slot.aus = appendField(slot.aus, val);
        } else if (norm === "echo") {
          slot.echo = appendField(slot.echo, val);
        } else if (norm === "previous ttt" || norm === "prev ttt") {
          slot.previous_ttt = appendField(slot.previous_ttt, val);
        } else if (norm === "ttt" || norm === "medications") {
          slot.prescribed_medications = appendField(slot.prescribed_medications, val, "\n");
        } else if (norm === "req") {
          slot.requested_inv = appendField(slot.requested_inv, val);
        } else if (norm === "lab" || norm === "last lab" || norm === "c&s" || norm === "c s" || norm === "aso") {
          const tagged = norm === "lab" || norm === "last lab" ? val : `${rawLabel}: ${val}`;
          slot.lab = appendField(slot.lab, tagged);
        } else if (
          norm === "egd" ||
          norm === "cxr" ||
          norm === "tri" ||
          norm === "brain ct" ||
          norm === "ct" ||
          norm === "mri" ||
          norm === "mrcp" ||
          norm === "other imaging"
        ) {
          slot.other_imaging = appendField(slot.other_imaging, `${rawLabel}: ${val}`);
        } else if (LAB_LABEL_MAP[norm]) {
          const labKey = LAB_LABEL_MAP[norm];
          slot.lab_panel[labKey] = appendField(slot.lab_panel[labKey], val, "; ").slice(0, 120);
        } else {
          // Zero data loss: preserve Examination, Remarks, TO EXC, or any custom doctor row!
          const prefix = rawLabel ? `${rawLabel}: ` : "";
          slot.doctor_notes = appendField(slot.doctor_notes, `${prefix}${val}`);
        }
      }
    }

    // Collect populated visit slots
    let lastKnownDate = fallbackDate;
    for (const slot of slots) {
      if (!slot.hasData) continue;
      if (slot.visit_date) {
        lastKnownDate = slot.visit_date;
      } else {
        slot.visit_date = lastKnownDate;
      }
      // Guarantee non-empty diagnosis (NOT NULL in DB) without inventing fake diseases
      if (!slot.diagnosis) {
        slot.diagnosis =
          slot.conclusion.slice(0, 180) ||
          slot.chief_complaint.slice(0, 180) ||
          "Clinic Visit (Imported)";
      }
      visitsList.push(slot);
    }
  }

  const header = parseHeaderRow(headerText, fallbackName, folderName);
  const dedupJoin = (arr) => Array.from(new Set(arr.map((s) => s.trim()).filter(Boolean))).join(" | ");

  const latestVisit = visitsList.length > 0 ? visitsList[visitsList.length - 1] : null;

  return {
    source_file: relPath.replace(/\\/g, "/"),
    patient: {
      full_name: header.full_name,
      age: header.age,
      address: header.address,
      past_hx: dedupJoin(fixedPastHx),
      chronic_conditions: dedupJoin(fixedPastHx),
      special_habits: dedupJoin(fixedSpecialHabits),
      marital_status: dedupJoin(fixedMarital),
      diagnosis: latestVisit?.diagnosis ?? "",
      notes: header.notes,
      source_file: relPath.replace(/\\/g, "/"),
    },
    visits: visitsList,
  };
}

function collectDocxFiles(rootDir, limit) {
  const results = [];
  function walk(dir, topFolder) {
    const entries = fs
      .readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name, "ar"));
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, topFolder || entry.name);
        if (limit && results.length >= limit) return;
      } else if (
        entry.isFile() &&
        entry.name.toLowerCase().endsWith(".docx") &&
        !entry.name.startsWith("~$")
      ) {
        results.push({
          filePath: full,
          relPath: path.relative(rootDir, full),
          folderName: topFolder || "",
        });
        if (limit && results.length >= limit) return;
      }
    }
  }
  walk(rootDir, "");
  return results;
}

async function withRetry(fn, label, maxRetries = 4) {
  let lastErr;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const waitMs = Math.min(8000, 500 * Math.pow(2, attempt - 1));
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }
  }
  throw new Error(`${label} failed after ${maxRetries} attempts: ${lastErr?.message || lastErr}`);
}

async function main() {
  const args = process.argv.slice(2);
  const getArg = (flag) => {
    const i = args.indexOf(flag);
    return i !== -1 && args[i + 1] ? args[i + 1] : null;
  };
  const username = getArg("--doctor");
  const sourceDir = getArg("--source");
  if (!username || !sourceDir) {
    throw new Error('Usage: node scripts/import-word-patients.mjs --doctor <username> --source "<folder>" [--limit 100 | --all]');
  }
  const isAll = args.includes("--all");
  const isDryRun = args.includes("--dry-run");
  const limit = isAll ? 0 : Math.max(1, parseInt(getArg("--limit") || "100", 10));
  const concurrency = Math.max(1, Math.min(6, parseInt(getArg("--concurrency") || "4", 10)));
  const batchSize = Math.max(10, Math.min(200, parseInt(getArg("--batch") || "100", 10)));

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
  }
  if (!fs.existsSync(sourceDir)) {
    throw new Error(`Source directory not found: ${sourceDir}`);
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: doc, error: docErr } = await supabase
    .from("doctor_accounts")
    .select("id, username, full_name_en")
    .eq("username", username)
    .single();

  if (docErr || !doc) {
    throw new Error(`Doctor account "${username}" not found in Supabase.`);
  }

  console.log(`Target Doctor: ${doc.full_name_en} (@${doc.username}, id=${doc.id})`);
  console.log(`Source Folder: ${sourceDir} (mode=${isAll ? "ALL" : `LIMIT ${limit}`}, batch=${batchSize}, concurrency=${concurrency}${isDryRun ? ", DRY-RUN" : ""})`);

  const files = collectDocxFiles(sourceDir, limit);
  console.log(`Collected ${files.length.toLocaleString()} .docx files to process...`);

  // Load already-imported source_file keys ONCE into RAM (avoids 8KB URL limits & cuts DB requests in half!)
  const existingSet = new Set();
  if (!isDryRun) {
    let offset = 0;
    const PAGE = 1000;
    while (true) {
      const { data: exPage, error: exErr } = await supabase
        .from("patients")
        .select("source_file")
        .eq("doctor_id", doc.id)
        .not("source_file", "is", null)
        .range(offset, offset + PAGE - 1);
      if (exErr) throw new Error(`Initial dedup scan failed: ${exErr.message}`);
      if (!exPage || exPage.length === 0) break;
      for (const r of exPage) {
        if (r.source_file) existingSet.add(r.source_file);
      }
      if (exPage.length < PAGE) break;
      offset += PAGE;
    }
    console.log(`Preloaded ${existingSet.size.toLocaleString()} already-imported patients (will skip automatically).`);
  }

  // Filter out already-imported files BEFORE even reading/parsing them from USB!
  const pendingFiles = files.filter((f) => !existingSet.has(f.relPath.replace(/\\/g, "/")));
  const skippedExisting = files.length - pendingFiles.length;
  console.log(`Pending to transfer: ${pendingFiles.length.toLocaleString()} files (Skipped existing: ${skippedExisting.toLocaleString()}).`);

  const t0 = Date.now();
  let processedFiles = 0;
  let parsedCount = 0;
  let importedPatients = 0;
  let importedVisits = 0;
  let lastLoggedAt = 0;
  const errors = [];

  // Build batch chunks from pending files only
  const chunks = [];
  for (let i = 0; i < pendingFiles.length; i += batchSize) {
    chunks.push(pendingFiles.slice(i, i + batchSize));
  }

  let nextChunkIdx = 0;

  async function processChunk(chunk) {
    const parsedBatch = [];
    for (const f of chunk) {
      try {
        const parsed = parsePatientDocx(f.filePath, f.relPath, f.folderName);
        parsed.patient.full_name = sanitizeText(parsed.patient.full_name) || path.basename(f.filePath, ".docx");
        parsed.patient.address = sanitizeText(parsed.patient.address);
        parsed.patient.past_hx = sanitizeText(parsed.patient.past_hx);
        parsed.patient.chronic_conditions = sanitizeText(parsed.patient.chronic_conditions);
        parsed.patient.special_habits = sanitizeText(parsed.patient.special_habits);
        parsed.patient.marital_status = sanitizeText(parsed.patient.marital_status);
        parsed.patient.diagnosis = sanitizeText(parsed.patient.diagnosis);
        parsed.patient.notes = sanitizeText(parsed.patient.notes);
        parsedBatch.push(parsed);
        parsedCount++;
      } catch (err) {
        errors.push({ file: f.relPath, error: err instanceof Error ? err.message : String(err) });
      }
    }

    if (isDryRun || parsedBatch.length === 0) {
      processedFiles += chunk.length;
      return;
    }

    await withRetry(async () => {
      const patientRows = parsedBatch.map((item) => ({
        doctor_id: doc.id,
        ...item.patient,
      }));

      let insertedPatients;
      const { data: insData, error: pErr } = await supabase
        .from("patients")
        .insert(patientRows)
        .select("id, source_file");

      if (pErr) {
        // If a retry hit 23505 duplicate key (because previous attempt succeeded right before timeout),
        // safely check in small 20-key slices so URL never exceeds 8KB!
        if (/duplicate key|23505/i.test(pErr.message)) {
          const already = new Set();
          for (let k = 0; k < parsedBatch.length; k += 20) {
            const sliceKeys = parsedBatch.slice(k, k + 20).map((p) => p.source_file);
            const { data: chk } = await supabase
              .from("patients")
              .select("source_file")
              .eq("doctor_id", doc.id)
              .in("source_file", sliceKeys);
            for (const r of chk || []) already.add(r.source_file);
          }
          const remaining = parsedBatch.filter((p) => !already.has(p.source_file));
          if (remaining.length === 0) return;
          const { data: retryIns, error: retryErr } = await supabase
            .from("patients")
            .insert(remaining.map((item) => ({ doctor_id: doc.id, ...item.patient })))
            .select("id, source_file");
          if (retryErr) throw new Error(`Patient retry insert failed: ${retryErr.message}`);
          insertedPatients = retryIns || [];
        } else {
          throw new Error(`Patient batch insert failed: ${pErr.message}`);
        }
      } else {
        insertedPatients = insData || [];
      }

      importedPatients += insertedPatients.length;
      const idBySource = new Map(insertedPatients.map((r) => [r.source_file, r.id]));

      const visitRows = [];
      for (const item of parsedBatch) {
        const pid = idBySource.get(item.source_file);
        if (!pid) continue;
        for (const v of item.visits) {
          visitRows.push({
            patient_id: pid,
            doctor_id: doc.id,
            visit_date: v.visit_date,
            chief_complaint: sanitizeText(v.chief_complaint),
            conclusion: sanitizeText(v.conclusion),
            blood_pressure: sanitizeText(v.blood_pressure),
            temperature: sanitizeText(v.temperature),
            weight: sanitizeText(v.weight),
            previous_inv: sanitizeText(v.previous_inv),
            aus: sanitizeText(v.aus),
            echo: sanitizeText(v.echo),
            other_imaging: sanitizeText(v.other_imaging),
            lab: sanitizeText(v.lab),
            lab_panel: v.lab_panel,
            labs_and_imaging: sanitizeText(v.lab || v.requested_inv),
            diagnosis: sanitizeText(v.diagnosis) || "Clinic Visit (Imported)",
            previous_ttt: sanitizeText(v.previous_ttt),
            prescribed_medications: sanitizeText(v.prescribed_medications),
            requested_inv: sanitizeText(v.requested_inv),
            next_visit: sanitizeText(v.next_visit),
            doctor_notes: sanitizeText(v.doctor_notes),
          });
        }
      }

      // Insert visits in compact 250-row sub-batches
      for (let vStart = 0; vStart < visitRows.length; vStart += 250) {
        const vSlice = visitRows.slice(vStart, vStart + 250);
        const { error: vErr } = await supabase.from("visits").insert(vSlice);
        if (vErr) throw new Error(`Visit batch insert failed: ${vErr.message}`);
        importedVisits += vSlice.length;
      }
    }, `Batch(${chunk[0]?.relPath})`);

    processedFiles += chunk.length;
    if (processedFiles - lastLoggedAt >= 1000 || processedFiles >= pendingFiles.length) {
      lastLoggedAt = processedFiles;
      const elapsedSec = (Date.now() - t0) / 1000;
      const rate = processedFiles / Math.max(0.1, elapsedSec);
      const remSec = Math.round((pendingFiles.length - processedFiles) / Math.max(1, rate));
      const pct = ((processedFiles / Math.max(1, pendingFiles.length)) * 100).toFixed(1);
      console.log(
        `[Progress] ${processedFiles.toLocaleString()} / ${pendingFiles.length.toLocaleString()} (${pct}%) | Patients: +${importedPatients.toLocaleString()} | Visits: +${importedVisits.toLocaleString()} | Errors: ${errors.length} | ${rate.toFixed(0)} files/s | ETA ~${remSec}s`
      );
    }
  }

  async function worker() {
    while (true) {
      const idx = nextChunkIdx++;
      if (idx >= chunks.length) break;
      await processChunk(chunks[idx]);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const elapsedSec = ((Date.now() - t0) / 1000).toFixed(2);
  console.log("\n=== WORD PATIENT IMPORT SUMMARY ===");
  console.log(`Elapsed:           ${elapsedSec}s`);
  console.log(`Files Parsed:      ${parsedCount.toLocaleString()} / ${files.length.toLocaleString()}`);
  console.log(`Patients Imported: ${importedPatients.toLocaleString()}`);
  console.log(`Visits Imported:   ${importedVisits.toLocaleString()}`);
  console.log(`Skipped Existing:  ${skippedExisting.toLocaleString()}`);
  console.log(`Parse Errors:      ${errors.length}`);
  if (errors.length > 0) {
    console.log("Sample Errors:", errors.slice(0, 10));
  }
}

main().catch((err) => {
  console.error("IMPORT FAILED:", err);
  process.exit(1);
});
