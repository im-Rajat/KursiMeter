import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

// Load .env.local or .env without extra dependencies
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

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env/.env.local");
  process.exit(1);
}

const sb = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function deterministicUuid(seed) {
  const hash = crypto.createHash("sha256").update(`kursimeter:${seed}`).digest("hex");
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `a${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join("-");
}

// Import seed data via tsx-free dynamic regex or compiled JSON fallback:
// Run with: node --experimental-strip-types scripts/seed-supabase.mjs
const { SEED_PROFILES, SEED_RATINGS, SEED_SUBMISSIONS } = await import(
  "../src/lib/seed-data.ts"
);

console.log(`Seeding ${SEED_PROFILES.length} profiles into ${supabaseUrl}...`);

const profileIdMap = new Map();
const tenureIdMap = new Map();

for (const p of SEED_PROFILES) {
  const uuid = deterministicUuid(p.id);
  profileIdMap.set(p.id, uuid);

  const { error } = await sb.from("profiles").upsert(
    {
      id: uuid,
      slug: p.slug,
      entity_type: p.entityType,
      role_category: p.roleCategory,
      title: p.title,
      subtitle: p.subtitle,
      party_or_dept: p.partyOrDept,
      state: p.state,
      state_code: p.stateCode,
      district: p.district,
      constituency: p.constituency ?? null,
      pin_codes: p.pinCodes ?? [],
      address: p.address ?? null,
      official_email: p.officialEmail ?? null,
      official_portal_url: p.officialPortalUrl ?? null,
      role_explainer: p.roleExplainer,
      cohort_group: p.cohortGroup ?? null,
      is_demo: Boolean(p.isDemo),
      official_record: p.officialRecord ?? {},
      official_reply: p.officialReply ?? null,
    },
    { onConflict: "slug" }
  );
  if (error) {
    console.error(`Failed profile ${p.slug}:`, error.message);
    process.exit(1);
  }

  for (const t of p.tenures ?? []) {
    const tuuid = deterministicUuid(t.id);
    tenureIdMap.set(t.id, tuuid);
    const { error: tErr } = await sb.from("tenures").upsert(
      {
        id: tuuid,
        profile_id: uuid,
        holder_name: t.holderName,
        term_label: t.termLabel,
        start_date: t.startDate,
        end_date: t.endDate,
        is_current: Boolean(t.isCurrent),
        source_url: t.sourceUrl ?? null,
      },
      { onConflict: "id" }
    );
    if (tErr) {
      console.error(`Failed tenure ${t.id}:`, tErr.message);
      process.exit(1);
    }
  }
}

console.log(`Seeding ${SEED_RATINGS.length} demo ratings...`);
for (const r of SEED_RATINGS) {
  const profileUuid = profileIdMap.get(r.profileId);
  const tenureUuid = r.tenureId ? tenureIdMap.get(r.tenureId) : null;
  if (!profileUuid) continue;

  const { error } = await sb.from("ratings").upsert(
    {
      id: deterministicUuid(r.id),
      profile_id: profileUuid,
      tenure_id: tenureUuid ?? null,
      overall_score: r.overallScore,
      criteria_scores: r.criteriaScores ?? {},
      tags: r.tags ?? [],
      review_text: r.reviewText ?? null,
      service_context: r.serviceContext ?? null,
      voter_hash: r.voterHash,
      is_verified_citizen: Boolean(r.isVerifiedCitizen),
      helpful_count: r.helpfulCount ?? 0,
      flag_count: r.flagCount ?? 0,
      status: r.status ?? "published",
      created_at: r.createdAt,
      updated_at: r.updatedAt,
    },
    { onConflict: "profile_id,voter_hash" }
  );
  if (error) {
    console.error(`Failed rating ${r.id}:`, error.message);
    process.exit(1);
  }
}

console.log(`Seeding ${SEED_SUBMISSIONS.length} demo submissions...`);
for (const s of SEED_SUBMISSIONS) {
  const { error } = await sb.from("submission_requests").upsert(
    {
      id: deterministicUuid(s.id),
      request_type: s.requestType,
      title: s.title,
      role_category: s.roleCategory,
      state: s.state,
      district: s.district,
      jurisdiction: s.jurisdiction,
      pin_codes: s.pinCodes ?? [],
      party_or_dept: s.partyOrDept ?? null,
      source_url: s.sourceUrl ?? null,
      notes: s.notes ?? null,
      status: s.status ?? "pending",
    },
    { onConflict: "id" }
  );
  if (error) {
    console.error(`Failed submission ${s.id}:`, error.message);
    process.exit(1);
  }
}

console.log("Done! Supabase is seeded and ready.");
