import crypto from "crypto";

const BLOCKED_TERMS = [
  "madarchod",
  "behenchod",
  "bhenchod",
  "chutiya",
  "bhosdike",
  "harami",
  "randi",
  "kamina",
  "mc",
  "bc",
  "bastard",
  "fuck",
  "fucking",
  "shit",
  "bitch",
  "asshole",
];

// Matches Indian mobile numbers (+91 optional, 10 digits starting 6-9)
const PHONE_REGEX = /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/;
// Matches Aadhaar-like 12-digit numbers (grouped or continuous)
const AADHAAR_REGEX = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
// Matches email addresses
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

export interface TextModerationResult {
  ok: boolean;
  reason?: string;
}

export function checkReviewText(text: string): TextModerationResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: true };

  if (PHONE_REGEX.test(trimmed)) {
    return {
      ok: false,
      reason: "Please remove phone numbers to protect privacy (DPDP Act safety rule).",
    };
  }
  if (AADHAAR_REGEX.test(trimmed)) {
    return {
      ok: false,
      reason: "Please remove Aadhaar or 12-digit ID numbers before submitting.",
    };
  }
  if (EMAIL_REGEX.test(trimmed)) {
    return {
      ok: false,
      reason: "Please remove personal email addresses from public reviews.",
    };
  }

  const normalized = trimmed.toLowerCase();
  for (const term of BLOCKED_TERMS) {
    const pattern = new RegExp(`\\b${term}\\b`, "i");
    if (pattern.test(normalized)) {
      return {
        ok: false,
        reason: "Please keep feedback factual and respectful — avoid abusive or profane terms.",
      };
    }
  }

  return { ok: true };
}

/**
 * Generates a privacy-preserving salted hash for one-vote-per-voter deduplication.
 * NEVER stores raw IP addresses.
 */
export function computeVoterHash(voterToken: string, ipAddress?: string | null): string {
  const salt = process.env.VOTER_HASH_SALT || "kursimeter-local-dev-salt";
  const coarsenedIp = ipAddress
    ? ipAddress.includes(":")
      ? ipAddress.split(":").slice(0, 4).join(":")
      : ipAddress.split(".").slice(0, 3).join(".")
    : "local";
  return crypto
    .createHash("sha256")
    .update(`${salt}|${voterToken}|${coarsenedIp}`)
    .digest("hex")
    .slice(0, 32);
}

/** Sliding-window in-memory rate limit (Phase 2: swap to Upstash Redis Free). */
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number = 8,
  windowMs: number = 10 * 60 * 1000
): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

/**
 * Verifies Cloudflare Turnstile when configured in Phase 2.
 * In Phase 1 (no secret key set), allows local submissions cleanly.
 */
export async function verifyTurnstileToken(token?: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "kursimeter-demo-admin";
}
