import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

interface RecentAiLogItem {
  endpoint: string;
  model_used: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  created_at: string;
}

interface LoginDayDetail {
  login_date: string;
  first_seen_at: string;
  last_seen_at: string;
}

interface PeriodBucket {
  requests: number;
  tokens: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

interface DailyUsageRow {
  date: string;
  requests: number;
  tokens: number;
  costUsd: number;
}

// Reference Gemini Flash-Lite paid-tier pricing ($0.10 / 1M input, $0.40 / 1M output)
function calcCostUsd(inputTokens: number, outputTokens: number): number {
  return Number(
    (
      (inputTokens / 1_000_000) * 0.1 +
      (outputTokens / 1_000_000) * 0.4
    ).toFixed(5)
  );
}

function emptyBucket(): PeriodBucket {
  return { requests: 0, tokens: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };
}

function addToBucket(
  b: PeriodBucket,
  inTok: number,
  outTok: number,
  totTok: number
) {
  b.requests += 1;
  b.inputTokens += inTok;
  b.outputTokens += outTok;
  b.tokens += totTok;
}

function finalizeBucket(b: PeriodBucket) {
  b.costUsd = calcCostUsd(b.inputTokens, b.outputTokens);
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Admin unauthorized." }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const [docsRes, logsRes, daysRes, countsRes] = await Promise.all([
    supabase
      .from("doctor_accounts")
      .select(
        "id, username, is_active, profile_completed, full_name_en, full_name_ar, specialty_en, specialty_ar, clinic_name, photo_data_url, bound_device_id, bound_device_label, bound_at, last_login_at, created_at"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("ai_usage_logs")
      .select(
        "doctor_id, endpoint, model_used, input_tokens, output_tokens, total_tokens, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(10000),
    supabase
      .from("doctor_login_days")
      .select("doctor_id, login_date, first_seen_at, last_seen_at")
      .order("login_date", { ascending: false })
      .limit(3000),
    supabase.rpc("get_doctor_record_counts"),
  ]);

  if (docsRes.error) {
    return NextResponse.json({ error: docsRes.error.message }, { status: 500 });
  }

  const doctors = docsRes.data ?? [];
  const logs = logsRes.data ?? [];
  const days = daysRes.data ?? [];
  const recordCounts =
    (countsRes.data as Array<{
      doctor_id: string;
      patients_count: number;
      visits_count: number;
    }> | null) ?? [];

  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const weekCutoffMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const monthCutoffMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;

  // Prepare last 14 calendar days for global daily chart
  const last14Dates: string[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    last14Dates.push(d.toISOString().slice(0, 10));
  }
  const globalDailyMap = new Map<
    string,
    { requests: number; inputTokens: number; outputTokens: number; tokens: number }
  >();
  for (const dt of last14Dates) {
    globalDailyMap.set(dt, {
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
      tokens: 0,
    });
  }

  const globalToday = emptyBucket();
  const globalWeek = emptyBucket();
  const globalMonth = emptyBucket();
  const globalAll = emptyBucket();
  const globalFeatures = {
    live: { requests: 0, tokens: 0 },
    analyze: { requests: 0, tokens: 0 },
    ask: { requests: 0, tokens: 0 },
    translate: { requests: 0, tokens: 0 },
  };

  const statsMap = new Map<
    string,
    {
      totalRequests: number;
      todayRequests: number;
      liveRequests: number;
      analyzeRequests: number;
      askRequests: number;
      translateRequests: number;
      liveTokens: number;
      analyzeTokens: number;
      askTokens: number;
      translateTokens: number;
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
      todayTokens: number;
      today: PeriodBucket;
      week: PeriodBucket;
      month: PeriodBucket;
      allTime: PeriodBucket;
      topFeature: string;
      shareOfTotalTokensPct: number;
      avgTokensPerRequest: number;
      estimatedCostUsd: number;
      lastActivityAt: string | null;
      modelsUsed: string[];
      recentLogs: RecentAiLogItem[];
      dailyBreakdown: DailyUsageRow[];
      loginDates: string[];
      loginDayDetails: LoginDayDetail[];
      patientsCount: number;
      visitsCount: number;
    }
  >();

  const modelSets = new Map<string, Set<string>>();
  const docDailyMaps = new Map<
    string,
    Map<string, { requests: number; inputTokens: number; outputTokens: number; tokens: number }>
  >();

  const ensure = (id: string) => {
    let s = statsMap.get(id);
    if (!s) {
      s = {
        totalRequests: 0,
        todayRequests: 0,
        liveRequests: 0,
        analyzeRequests: 0,
        askRequests: 0,
        translateRequests: 0,
        liveTokens: 0,
        analyzeTokens: 0,
        askTokens: 0,
        translateTokens: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        todayTokens: 0,
        today: emptyBucket(),
        week: emptyBucket(),
        month: emptyBucket(),
        allTime: emptyBucket(),
        topFeature: "None",
        shareOfTotalTokensPct: 0,
        avgTokensPerRequest: 0,
        estimatedCostUsd: 0,
        lastActivityAt: null,
        modelsUsed: [],
        recentLogs: [],
        dailyBreakdown: [],
        loginDates: [],
        loginDayDetails: [],
        patientsCount: 0,
        visitsCount: 0,
      };
      statsMap.set(id, s);
    }
    return s;
  };

  for (const log of logs) {
    const s = ensure(log.doctor_id);
    const inTok = Number(log.input_tokens || 0);
    const outTok = Number(log.output_tokens || 0);
    const totTok = Number(log.total_tokens || 0);
    const createdStr = typeof log.created_at === "string" ? log.created_at : "";
    const dateKey = createdStr.slice(0, 10);
    const createdMs = createdStr ? new Date(createdStr).getTime() : 0;
    const isToday = dateKey === todayIso;
    const isWeek = createdMs >= weekCutoffMs;
    const isMonth = createdMs >= monthCutoffMs;

    // Global & per-doctor period buckets
    addToBucket(globalAll, inTok, outTok, totTok);
    addToBucket(s.allTime, inTok, outTok, totTok);
    if (isToday) {
      addToBucket(globalToday, inTok, outTok, totTok);
      addToBucket(s.today, inTok, outTok, totTok);
      s.todayRequests += 1;
      s.todayTokens += totTok;
    }
    if (isWeek) {
      addToBucket(globalWeek, inTok, outTok, totTok);
      addToBucket(s.week, inTok, outTok, totTok);
    }
    if (isMonth) {
      addToBucket(globalMonth, inTok, outTok, totTok);
      addToBucket(s.month, inTok, outTok, totTok);
    }

    // Global 14-day chart
    const gd = globalDailyMap.get(dateKey);
    if (gd) {
      gd.requests += 1;
      gd.inputTokens += inTok;
      gd.outputTokens += outTok;
      gd.tokens += totTok;
    }

    // Per-doctor daily breakdown
    if (dateKey) {
      let dm = docDailyMaps.get(log.doctor_id);
      if (!dm) {
        dm = new Map();
        docDailyMaps.set(log.doctor_id, dm);
      }
      const cur = dm.get(dateKey) ?? {
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
        tokens: 0,
      };
      cur.requests += 1;
      cur.inputTokens += inTok;
      cur.outputTokens += outTok;
      cur.tokens += totTok;
      dm.set(dateKey, cur);
    }

    s.totalRequests += 1;
    s.inputTokens += inTok;
    s.outputTokens += outTok;
    s.totalTokens += totTok;

    if (log.endpoint === "live") {
      s.liveRequests += 1;
      s.liveTokens += totTok;
      globalFeatures.live.requests += 1;
      globalFeatures.live.tokens += totTok;
    } else if (log.endpoint === "analyze") {
      s.analyzeRequests += 1;
      s.analyzeTokens += totTok;
      globalFeatures.analyze.requests += 1;
      globalFeatures.analyze.tokens += totTok;
    } else if (log.endpoint === "ask") {
      s.askRequests += 1;
      s.askTokens += totTok;
      globalFeatures.ask.requests += 1;
      globalFeatures.ask.tokens += totTok;
    } else if (log.endpoint === "translate") {
      s.translateRequests += 1;
      s.translateTokens += totTok;
      globalFeatures.translate.requests += 1;
      globalFeatures.translate.tokens += totTok;
    }

    if (!s.lastActivityAt && createdStr) {
      s.lastActivityAt = createdStr;
    }

    if (log.model_used) {
      let mSet = modelSets.get(log.doctor_id);
      if (!mSet) {
        mSet = new Set<string>();
        modelSets.set(log.doctor_id, mSet);
      }
      if (!mSet.has(log.model_used)) {
        mSet.add(log.model_used);
        s.modelsUsed.push(log.model_used);
      }
    }

    if (s.recentLogs.length < 10) {
      s.recentLogs.push({
        endpoint: log.endpoint,
        model_used: log.model_used || "",
        input_tokens: inTok,
        output_tokens: outTok,
        total_tokens: totTok,
        created_at: createdStr,
      });
    }
  }

  finalizeBucket(globalToday);
  finalizeBucket(globalWeek);
  finalizeBucket(globalMonth);
  finalizeBucket(globalAll);

  const loginDateSets = new Map<string, Set<string>>();
  for (const d of days) {
    let set = loginDateSets.get(d.doctor_id);
    if (!set) {
      set = new Set<string>();
      loginDateSets.set(d.doctor_id, set);
    }
    if (!set.has(d.login_date)) {
      set.add(d.login_date);
      const s = ensure(d.doctor_id);
      s.loginDates.push(d.login_date);
      s.loginDayDetails.push({
        login_date: d.login_date,
        first_seen_at: d.first_seen_at,
        last_seen_at: d.last_seen_at,
      });
    }
  }

  for (const row of recordCounts) {
    const s = ensure(row.doctor_id);
    s.patientsCount = Number(row.patients_count || 0);
    s.visitsCount = Number(row.visits_count || 0);
  }

  for (const [docId, s] of statsMap.entries()) {
    finalizeBucket(s.today);
    finalizeBucket(s.week);
    finalizeBucket(s.month);
    finalizeBucket(s.allTime);
    s.avgTokensPerRequest =
      s.totalRequests > 0 ? Math.round(s.totalTokens / s.totalRequests) : 0;
    s.estimatedCostUsd = s.allTime.costUsd;
    s.shareOfTotalTokensPct =
      globalAll.tokens > 0
        ? Math.round((s.totalTokens / globalAll.tokens) * 100)
        : 0;

    const featurePairs: Array<[string, number]> = [
      ["Stop & Analyze", s.analyzeTokens],
      ["Live Listener", s.liveTokens],
      ["Type & Ask AI", s.askTokens],
      ["Arabic Translate", s.translateTokens],
    ];
    featurePairs.sort((a, b) => b[1] - a[1]);
    s.topFeature = featurePairs[0][1] > 0 ? featurePairs[0][0] : "None";

    const dm = docDailyMaps.get(docId);
    if (dm) {
      s.dailyBreakdown = Array.from(dm.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .slice(0, 30)
        .map(([date, val]) => ({
          date,
          requests: val.requests,
          tokens: val.tokens,
          costUsd: calcCostUsd(val.inputTokens, val.outputTokens),
        }));
    }
  }

  const enrichedDoctors = doctors.map((doc) => ({
    ...doc,
    isDeviceLocked: Boolean(doc.bound_device_id),
    stats: ensure(doc.id),
  }));

  const dailySeries: DailyUsageRow[] = last14Dates.map((date) => {
    const row = globalDailyMap.get(date)!;
    return {
      date,
      requests: row.requests,
      tokens: row.tokens,
      costUsd: calcCostUsd(row.inputTokens, row.outputTokens),
    };
  });

  return NextResponse.json(
    {
      summary: {
        totalDoctors: doctors.length,
        activeDoctors: doctors.filter((d) => d.is_active).length,
        deviceLockedDoctors: doctors.filter((d) => Boolean(d.bound_device_id))
          .length,
        totalRequests: globalAll.requests,
        totalTokens: globalAll.tokens,
        todayRequests: globalToday.requests,
        todayTokens: globalToday.tokens,
        periods: {
          today: globalToday,
          week: globalWeek,
          month: globalMonth,
          allTime: globalAll,
        },
        features: globalFeatures,
        dailySeries,
        totalPatients: recordCounts.reduce(
          (sum, r) => sum + Number(r.patients_count || 0),
          0
        ),
        totalVisits: recordCounts.reduce(
          (sum, r) => sum + Number(r.visits_count || 0),
          0
        ),
      },
      doctors: enrichedDoctors,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
