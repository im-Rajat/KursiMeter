import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

/**
 * KursiMeter - Real All-India Bulk Importer
 * -----------------------------------------
 * Imports verified, MIT-licensed & source-cited civic records into Supabase:
 *   - 540 Lok Sabha MPs + 242 Rajya Sabha MPs + 4,099 MLAs + 414 MLCs
 *     (from ForPublicOrg/rankyourpolitician MIT seed citing Digital Sansad,
 *      ECI/MyNeta Form 26 affidavits, and Wikidata CC0)
 *   - ~2,900+ Permanent District Public Offices (DM/Collector, GST Office,
 *     Police/SP, Municipal Corporation) across all Indian states & districts
 *     with real .nic.in / .gov.in portal links where available.
 *
 * Usage:
 *   node scripts/import-india.mjs --data-dir "<path-to-civic-seed>" [--clear-demo]
 */

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf-8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(path.join(process.cwd(), ".env.local"));
loadEnvFile(path.join(process.cwd(), ".env"));

const args = process.argv.slice(2);
const dirIdx = args.indexOf("--data-dir");
const dataDir =
  dirIdx >= 0 && args[dirIdx + 1]
    ? args[dirIdx + 1]
    : path.join(process.cwd(), ".data", "civic-seed");
const clearDemo = args.includes("--clear-demo");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const sb = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function deterministicUuid(seed) {
  const hash = crypto.createHash("sha256").update(`km-india:${seed}`).digest("hex");
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `a${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join("-");
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

const STATE_CODES = {
  "andaman & nicobar islands": "AN",
  "andaman and nicobar islands": "AN",
  "andhra pradesh": "AP",
  "arunachal pradesh": "AR",
  assam: "AS",
  bihar: "BR",
  chandigarh: "CH",
  chhattisgarh: "CG",
  "dadra & nagar haveli": "DN",
  "dadra and nagar haveli": "DN",
  "daman & diu": "DD",
  "daman and diu": "DD",
  "dadra and nagar haveli and daman and diu": "DN",
  delhi: "DL",
  "nct of delhi": "DL",
  goa: "GA",
  gujarat: "GJ",
  haryana: "HR",
  "himachal pradesh": "HP",
  "jammu & kashmir": "JK",
  "jammu and kashmir": "JK",
  jharkhand: "JH",
  karnataka: "KA",
  kerala: "KL",
  ladakh: "LA",
  lakshadweep: "LD",
  "madhya pradesh": "MP",
  maharashtra: "MH",
  manipur: "MN",
  meghalaya: "ML",
  mizoram: "MZ",
  nagaland: "NL",
  odisha: "OR",
  puducherry: "PY",
  punjab: "PB",
  rajasthan: "RJ",
  sikkim: "SK",
  "tamil nadu": "TN",
  telangana: "TS",
  tripura: "TR",
  "uttar pradesh": "UP",
  uttarakhand: "UK",
  "west bengal": "WB",
};

const ROLE_EXPLAINERS = {
  MP: "MPs debate national laws, raise questions in Parliament, review central schemes (DISHA), and recommend local projects via MPLADS funds. Routine ward potholes and garbage collection belong to your Municipal Corporation.",
  MLA: "MLAs vote on state laws, pursue state-funded roads/schools/health centers, allocate MLALADS funds, and escalate unresolved citizen issues with district departments.",
  MLC: "MLCs serve in the State Legislative Council (Vidhan Parishad), reviewing state legislation and raising regional, teacher, graduate, or local-body concerns.",
  DM: "The District Magistrate (Collector) oversees revenue/land records, RTPS appeals, disaster relief, law-and-order coordination, and weekly Jan Sunwai grievances. Officer transfers are logged under separate tenures.",
  GST: "Local State & Central GST offices handle taxpayer registration, amendments, refunds, audits, and notices. National GST slab rates are set by the GST Council, not by local ward offices.",
  POLICE: "District Police (SP / DCP / Commissioner) handle law & order, FIR oversight, passport/tenant verification, traffic, and emergency Dial 112 response.",
  MUNICIPAL: "Municipal Corporations / Nagar Palikas manage internal city roads, drains, garbage pickup, streetlights, water supply, building plans, and property tax.",
};

// Popular city PIN mappings for instant search UX right after launch
const KNOWN_DISTRICT_PINS = {
  varanasi: ["221001", "221002", "221005", "221010"],
  lucknow: ["226001", "226004", "226010", "226016"],
  "gautam buddha nagar": ["201301", "201303", "201304", "201306", "201308", "201310"],
  "gautam buddh nagar": ["201301", "201303", "201304", "201306", "201308", "201310"],
  faridabad: ["121001", "121002", "121004", "121005", "121007"],
  gurugram: ["122001", "122002", "122003", "122018"],
  gurgaon: ["122001", "122002", "122003", "122018"],
  "mumbai city": ["400001", "400005", "400010", "400023"],
  "mumbai suburban": ["400050", "400051", "400053", "400069"],
  "bengaluru urban": ["560001", "560025", "560027", "560034", "560095"],
  "new delhi": ["110001", "110003", "110011", "110021"],
  "central delhi": ["110002", "110005", "110008"],
  chennai: ["600001", "600002", "600011", "600017"],
  hyderabad: ["500001", "500003", "500034", "500081"],
  pune: ["411001", "411004", "411014", "411038"],
  kolkata: ["700001", "700016", "700019", "700091"],
  jaipur: ["302001", "302004", "302015", "302019"],
  ahmedabad: ["380001", "380009", "380015", "380054"],
  patna: ["800001", "800013", "800014", "800020"],
  kanpur: ["208001", "208002", "208014"],
  "kanpur nagar": ["208001", "208002", "208014"],
  prayagraj: ["211001", "211002", "211006"],
  bhopal: ["462001", "462003", "462016"],
  indore: ["452001", "452007", "452010"],
  coimbatore: ["641001", "641002", "641018"],
  thiruvananthapuram: ["695001", "695004", "695014"],
  "rae bareli": ["229001"],
  gandhinagar: ["382010", "382016"],
};

function getPinsForDistricts(districts) {
  const out = new Set();
  for (const d of districts) {
    const key = String(d || "").trim().toLowerCase();
    const pins = KNOWN_DISTRICT_PINS[key];
    if (pins) pins.forEach((p) => out.add(p));
  }
  return Array.from(out).slice(0, 8);
}

// Compute separate cohort percentiles (fixes Minister vs Backbencher skew!)
function computeCohortPercentiles(politicians) {
  const cohorts = new Map();
  for (const p of politicians) {
    if (p.house !== "Lok Sabha" && p.house !== "Rajya Sabha") continue;
    const m = p.metrics || {};
    const isMinister = Boolean(p.is_minister);
    const key =
      p.house === "Lok Sabha"
        ? isMinister
          ? "ls_minister"
          : "ls_legislator"
        : isMinister
          ? "rs_minister"
          : "rs_legislator";

    const scoreParts = [];
    if (!isMinister && typeof m.attendance_pct === "number") {
      scoreParts.push({ w: 0.45, v: m.attendance_pct });
    }
    if (!isMinister && typeof m.questions_asked === "number") {
      scoreParts.push({ w: 0.35, v: Math.min(100, m.questions_asked / 2.2) });
    }
    if (typeof m.debates_participated === "number") {
      scoreParts.push({
        w: isMinister ? 1.0 : 0.2,
        v: Math.min(100, m.debates_participated * 1.6),
      });
    }
    if (scoreParts.length === 0) continue;
    const totalW = scoreParts.reduce((a, b) => a + b.w, 0);
    const raw = scoreParts.reduce((a, b) => a + (b.w / totalW) * b.v, 0);
    if (!cohorts.has(key)) cohorts.set(key, []);
    cohorts.get(key).push({ id: p.id, raw, metricsCount: scoreParts.length });
  }

  const out = new Map();
  for (const [cohortKey, arr] of cohorts.entries()) {
    arr.sort((a, b) => a.raw - b.raw);
    const n = arr.length;
    arr.forEach((item, idx) => {
      const pct = n > 1 ? Math.round((idx / (n - 1)) * 100) : 50;
      out.set(item.id, { percentile: pct, cohortKey, metricsCount: item.metricsCount });
    });
  }
  return out;
}

function buildOfficialRecord(p, pctInfo) {
  const m = p.metrics || {};
  const isMinister = Boolean(p.is_minister);
  const fields = [];
  const factByType = new Map();
  for (const f of p.facts || []) {
    if (!factByType.has(f.field_type)) factByType.set(f.field_type, f);
  }

  const pushFact = (label, factType, opts = {}) => {
    const f = factByType.get(factType);
    if (!f && !opts.fallbackValue) return;
    fields.push({
      label,
      value: f ? String(f.value) : opts.fallbackValue,
      sourceName: f?.source_name || "Official Record",
      sourceUrl: f?.source_url || undefined,
      asOf: f?.as_of || f?.retrieved_date || "2026",
      exempt: Boolean(opts.exempt),
      notPublished: Boolean(opts.notPublished),
    });
  };

  if (p.house === "Lok Sabha" || p.house === "Rajya Sabha") {
    if (isMinister) {
      fields.push({
        label: "Attendance",
        value: "Exempt (Minister)",
        sourceName: "Digital Sansad",
        sourceUrl: p.house === "Lok Sabha" ? "https://sansad.in/ls" : "https://sansad.in/rs",
        asOf: "2026",
        exempt: true,
      });
      fields.push({
        label: "Questions Asked",
        value: "Exempt (Minister)",
        sourceName: "Digital Sansad",
        asOf: "2026",
        exempt: true,
      });
    } else {
      pushFact("Attendance", "attendance_pct");
      pushFact("Questions Asked", "questions_asked");
    }
    pushFact("Debates Joined", "debates_participated");
  } else {
    pushFact("Attendance", "attendance_pct");
    pushFact("Questions Raised", "questions_asked");
  }

  pushFact("Declared Assets", "assets_total");
  pushFact("Declared Liabilities", "liabilities_total");
  pushFact("Education", "education");
  pushFact("Profession", "profession");
  pushFact("Age", "age");

  const casesFact = factByType.get("criminal_cases_declared");
  const casesCount = casesFact ? Number.parseInt(String(casesFact.value), 10) : 0;

  const cohortLabel =
    p.house === "Lok Sabha"
      ? isMinister
        ? "Union Ministers (Lok Sabha)"
        : "Lok Sabha MPs (18th)"
      : p.house === "Rajya Sabha"
        ? isMinister
          ? "Union Ministers (Rajya Sabha)"
          : "Rajya Sabha MPs"
        : p.house === "Vidhan Sabha"
          ? `${p.state} Assembly MLAs`
          : `${p.state} Council MLCs`;

  return {
    percentile: pctInfo ? pctInfo.percentile : null,
    cohortLabel,
    metricsUsedCount: pctInfo ? pctInfo.metricsCount : 0,
    summaryNote: pctInfo
      ? isMinister
        ? "Ranked ONLY against fellow Ministers (exempt from attendance & question metrics)."
        : "Computed strictly from Digital Sansad parliamentary metrics - never mixed with citizen votes."
      : "Public affidavit & profile facts cited per field - kept strictly separate from citizen votes.",
    fields: fields.slice(0, 8),
    declaredCasesCount: Number.isFinite(casesCount) && casesCount > 0 ? casesCount : 0,
    declaredCasesNote:
      Number.isFinite(casesCount) && casesCount > 0
        ? `Self-declared pending case(s) in election affidavit (${casesFact?.source_name || "MyNeta / ECI"}). Pending cases are NOT convictions and are NEVER scored.`
        : undefined,
  };
}

async function upsertInBatches(table, rows, onConflict, batchSize = 250) {
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const { error } = await sb.from(table).upsert(chunk, { onConflict });
    if (error) {
      throw new Error(`${table} batch ${i} failed: ${error.message}`);
    }
    if ((i + batchSize) % 1000 === 0 || i + batchSize >= rows.length) {
      console.log(`  [${table}] ${Math.min(i + batchSize, rows.length)} / ${rows.length}`);
    }
  }
}

console.log(`Reading datasets from ${dataDir}...`);
const politicians = JSON.parse(fs.readFileSync(path.join(dataDir, "politicians.json"), "utf8"));
const districtPortals = JSON.parse(
  fs.readFileSync(path.join(dataDir, "district_portals.json"), "utf8")
);
const statesAndDistricts = JSON.parse(
  fs.readFileSync(path.join(dataDir, "states-and-districts.json"), "utf8")
);

if (clearDemo) {
  console.log("Removing Phase 1 demo profiles (is_demo = true)...");
  const { error } = await sb.from("profiles").delete().eq("is_demo", true);
  if (error) {
    console.error("Failed clearing demo profiles:", error.message);
    process.exit(1);
  }
}

const pctMap = computeCohortPercentiles(politicians);

const profileRows = [];
const tenureRows = [];
const seenSlugs = new Set();

const DELHI_AC_TO_DISTRICT = {
  // East Delhi
  "Gandhi Nagar": "East Delhi",
  Kondli: "East Delhi",
  "Krishna Nagar": "East Delhi",
  "Laxmi Nagar": "East Delhi",
  Patparganj: "East Delhi",
  Trilokpuri: "East Delhi",
  // Shahdara
  Babarpur: "Shahdara",
  "Rohtas Nagar": "Shahdara",
  Seemapuri: "Shahdara",
  Shahdara: "Shahdara",
  "Vishwas Nagar": "Shahdara",
  // North East Delhi
  Ghonda: "North East Delhi",
  Gokalpur: "North East Delhi",
  "Karawal Nagar": "North East Delhi",
  Mustafabad: "North East Delhi",
  Seelampur: "North East Delhi",
  // Central Delhi
  Ballimaran: "Central Delhi",
  Burari: "Central Delhi",
  "Chandni Chowk": "Central Delhi",
  "Karol Bagh": "Central Delhi",
  "Matia Mahal": "Central Delhi",
  "Sadar Bazar": "Central Delhi",
  Timarpur: "Central Delhi",
  // New Delhi
  "Delhi Cantonment": "New Delhi",
  "New Delhi": "New Delhi",
  "Patel Nagar": "New Delhi",
  "R. K. Puram": "New Delhi",
  "Rajinder Nagar": "New Delhi",
  // North Delhi
  "Adarsh Nagar": "North Delhi",
  Badli: "North Delhi",
  Bawana: "North Delhi",
  "Model Town": "North Delhi",
  Narela: "North Delhi",
  Rohini: "North Delhi",
  "Shakur Basti": "North Delhi",
  Wazirpur: "North Delhi",
  // North West Delhi
  Kirari: "North West Delhi",
  "Mangol Puri": "North West Delhi",
  Mundka: "North West Delhi",
  "Nangloi Jat": "North West Delhi",
  Rithala: "North West Delhi",
  "Shalimar Bagh": "North West Delhi",
  "Sultanpur Majra": "North West Delhi",
  "Tri Nagar": "North West Delhi",
  // West Delhi
  "Hari Nagar": "West Delhi",
  Janakpuri: "West Delhi",
  Madipur: "West Delhi",
  "Moti Nagar": "West Delhi",
  "Rajouri Garden": "West Delhi",
  "Tilak Nagar": "West Delhi",
  // South West Delhi
  Bijwasan: "South West Delhi",
  Dwarka: "South West Delhi",
  Matiala: "South West Delhi",
  Najafgarh: "South West Delhi",
  Palam: "South West Delhi",
  "Uttam Nagar": "South West Delhi",
  Vikaspuri: "South West Delhi",
  // South Delhi
  "Ambedkar Nagar": "South Delhi",
  Chhatarpur: "South Delhi",
  Deoli: "South Delhi",
  "Malviya Nagar": "South Delhi",
  Mehrauli: "South Delhi",
  // South East Delhi
  Badarpur: "South East Delhi",
  "Greater Kailash": "South East Delhi",
  Jangpura: "South East Delhi",
  Kalkaji: "South East Delhi",
  "Kasturba Nagar": "South East Delhi",
  Okhla: "South East Delhi",
  "Sangam Vihar": "South East Delhi",
  Tughlakabad: "South East Delhi",
};

const PUDUCHERRY_AC_FIX = {
  Kadirkamam: "Puducherry",
  "Kamaraj Nagar": "Puducherry",
  Ossudu: "Puducherry",
  Thirubuvanai: "Puducherry",
  "Neravy T. R. Pattinam": "Karaikal",
};

function normalizeStateName(raw) {
  const s = String(raw || "").trim().replace(/\s*\(NCT\)/gi, "").replace(/\s*\(UT\)/gi, "");
  if (s === "TS" || s === "TG") return "Telangana";
  if (s === "OR" || s === "OD") return "Odisha";
  if (s.toLowerCase() === "jammu and kashmir") return "Jammu & Kashmir";
  return s;
}

function resolvePrimaryDistrict(p) {
  const st = normalizeStateName(p.state);
  const ac = String(p.constituencyName || "").trim();
  if (st === "Delhi" && p.house === "Vidhan Sabha" && DELHI_AC_TO_DISTRICT[ac]) {
    return DELHI_AC_TO_DISTRICT[ac];
  }
  if (st === "Puducherry" && p.house === "Vidhan Sabha" && PUDUCHERRY_AC_FIX[ac]) {
    return PUDUCHERRY_AC_FIX[ac];
  }
  const districts = Array.isArray(p.districts) ? p.districts.filter(Boolean) : [];
  const raw = districts[0] || ac || st;
  return raw === "Pondicherry" ? "Puducherry" : raw.replace(/\s{2,}/g, " ").trim();
}

// 1. Elected Representatives (5,295 real MPs, RS MPs, MLAs, MLCs)
for (const p of politicians) {
  const roleCategory =
    p.house === "Lok Sabha" || p.house === "Rajya Sabha"
      ? "MP"
      : p.house === "Vidhan Sabha"
        ? "MLA"
        : "MLC";

  let slug = slugify(`${roleCategory}-${p.stateCode || p.state}-${p.id}`);
  if (seenSlugs.has(slug)) slug = slugify(`${slug}-${crypto.randomBytes(2).toString("hex")}`);
  seenSlugs.add(slug);

  const uuid = deterministicUuid(`pol:${p.id}`);
  const normState = normalizeStateName(p.state);
  const primaryDistrict = resolvePrimaryDistrict(p);
  const email = p.contact?.emails?.[0] || null;
  const portalUrl = p.contact?.source_url || null;
  const termLabel =
    p.house === "Lok Sabha"
      ? "18th LS (2024–2029)"
      : p.house === "Rajya Sabha"
        ? "Rajya Sabha MP"
        : p.house === "Vidhan Sabha"
          ? "Current Assembly"
          : "Current Council";

  profileRows.push({
    id: uuid,
    slug,
    entity_type: "elected",
    role_category: roleCategory,
    title: p.name,
    subtitle: `${p.constituencyName || primaryDistrict} · ${p.house} · ${p.state}`,
    party_or_dept: p.party || "Independent",
    state: normState,
    state_code: p.stateCode || STATE_CODES[normState.toLowerCase()] || "IN",
    district: primaryDistrict,
    constituency: p.constituencyName || null,
    pin_codes: getPinsForDistricts([primaryDistrict, p.constituencyName]),
    address: `${p.constituencyName || primaryDistrict}, ${normState}`,
    official_email: email,
    official_portal_url: portalUrl,
    role_explainer: ROLE_EXPLAINERS[roleCategory],
    cohort_group: p.is_minister ? "minister" : "legislator",
    is_demo: false,
    official_record: buildOfficialRecord(p, pctMap.get(p.id) || null),
    official_reply: null,
  });

  tenureRows.push({
    id: deterministicUuid(`ten:pol:${p.id}`),
    profile_id: uuid,
    holder_name: p.name,
    term_label: termLabel,
    start_date: p.house === "Lok Sabha" ? "2024-06-04" : null,
    end_date: null,
    is_current: true,
    source_url: portalUrl,
  });
}

// 2. Permanent District Public Offices (DM, GST, Police, Municipal)
// Union districts from states-and-districts.json + district_portals.json
const districtMap = new Map(); // stateCode::districtLower -> { state, stateCode, district, portal }
for (const st of statesAndDistricts.states || []) {
  const cleanSt = normalizeStateName(st.state);
  const sc = STATE_CODES[cleanSt.toLowerCase()] || "IN";
  for (const dist of st.districts || []) {
    const cleanDist = dist.trim() === "Pondicherry" ? "Puducherry" : dist.trim().replace(/\s{2,}/g, " ");
    const key = `${sc}::${cleanDist.toLowerCase()}`;
    districtMap.set(key, { state: cleanSt, stateCode: sc, district: cleanDist, portal: null });
  }
}
for (const portal of Object.values(districtPortals)) {
  const sc = portal.stateCode || "IN";
  const dist = String(portal.district || "").trim();
  if (!dist) continue;
  const key = `${sc}::${dist.toLowerCase()}`;
  const stateName =
    Object.entries(STATE_CODES).find(([, code]) => code === sc)?.[0]
      ?.replace(/\b\w/g, (c) => c.toUpperCase()) || sc;
  if (districtMap.has(key)) {
    districtMap.get(key).portal = portal;
  } else {
    districtMap.set(key, { state: stateName, stateCode: sc, district: dist, portal });
  }
}

const OFFICE_TEMPLATES = [
  {
    role: "DM",
    titleFn: (d) => `Office of the District Magistrate (DM / Collector), ${d}`,
    deptFn: (s) => `District Administration, ${s}`,
    slugPrefix: "office-dm",
  },
  {
    role: "GST",
    titleFn: (d) => `State & Central GST Office, ${d}`,
    deptFn: (s) => `CBIC / State Commercial Tax, ${s}`,
    slugPrefix: "office-gst",
    defaultPortal: "https://selfservice.gstsystem.in",
  },
  {
    role: "POLICE",
    titleFn: (d) => `Office of the SP / Commissioner of Police, ${d}`,
    deptFn: (s) => `Police Department, ${s}`,
    slugPrefix: "office-police",
    defaultPortal: "https://cybercrime.gov.in",
  },
  {
    role: "MUNICIPAL",
    titleFn: (d) => `Municipal Corporation / Nagar Palika, ${d}`,
    deptFn: (s) => `Urban Development Dept, ${s}`,
    slugPrefix: "office-municipal",
  },
];

for (const info of districtMap.values()) {
  const pins = getPinsForDistricts([info.district]);
  for (const tpl of OFFICE_TEMPLATES) {
    let slug = slugify(`${tpl.slugPrefix}-${info.stateCode}-${info.district}`);
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const uuid = deterministicUuid(`office:${slug}`);
    const portalUrl = tpl.defaultPortal || info.portal?.url || null;
    const fields = [
      {
        label: "Coverage",
        value: `District-wide (${info.district})`,
        sourceName: "District Directory (India)",
        sourceUrl: info.portal?.url || undefined,
        asOf: "2026",
      },
    ];
    if (info.portal?.url) {
      fields.push({
        label: "District Portal",
        value: info.portal.url.replace(/^https?:\/\//, "").replace(/\/$/, ""),
        sourceName: "NIC / Wikidata",
        sourceUrl: info.portal.url,
        asOf: "2026",
      });
    }
    if (info.portal?.phone) {
      fields.push({
        label: "Official Helpline / Phone",
        value: String(info.portal.phone),
        sourceName: "District NIC Portal",
        sourceUrl: info.portal.contactUrl || info.portal.url,
        asOf: "2026",
      });
    }
    if (tpl.role === "POLICE") {
      fields.push({
        label: "Emergency Response",
        value: "112 (24×7) · Cybercrime 1930",
        sourceName: "MHA ERSS",
        sourceUrl: "https://www.mha.gov.in",
        asOf: "2026",
      });
    }

    profileRows.push({
      id: uuid,
      slug,
      entity_type: "office",
      role_category: tpl.role,
      title: tpl.titleFn(info.district),
      subtitle: `${tpl.deptFn(info.state)} · ${info.district}`,
      party_or_dept: tpl.deptFn(info.state),
      state: info.state,
      state_code: info.stateCode,
      district: info.district,
      constituency: null,
      pin_codes: pins,
      address: `${info.district}, ${info.state}`,
      official_email: null,
      official_portal_url: portalUrl,
      role_explainer: ROLE_EXPLAINERS[tpl.role],
      cohort_group: "office",
      is_demo: false,
      official_record: {
        percentile: null,
        cohortLabel: `${tpl.role} Offices`,
        metricsUsedCount: 0,
        summaryNote:
          "Permanent institutional office card - rate actual service experience. Individual officer transfers can be logged under separate tenures.",
        fields,
      },
      official_reply: null,
    });

    tenureRows.push({
      id: deterministicUuid(`ten:office:${slug}`),
      profile_id: uuid,
      holder_name: "Permanent Office",
      term_label: "Permanent Office",
      start_date: null,
      end_date: null,
      is_current: true,
      source_url: portalUrl,
    });
  }
}

console.log(
  `Prepared ${profileRows.length} total REAL profiles (${politicians.length} elected + ${profileRows.length - politicians.length} district offices across ${districtMap.size} districts).`
);

await upsertInBatches("profiles", profileRows, "slug", 250);
await upsertInBatches("tenures", tenureRows, "id", 250);

console.log("SUCCESS! All-India KursiMeter data imported into Supabase.");
