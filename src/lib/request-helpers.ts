import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { computeVoterHash } from "./moderation";

export const VOTER_COOKIE_NAME = "km_voter_token";

export function extractVoterContext(req: NextRequest): {
  token: string;
  isNew: boolean;
  voterHash: string;
  ip: string | null;
} {
  const existing = req.cookies.get(VOTER_COOKIE_NAME)?.value;
  const token = existing && existing.length >= 16 ? existing : crypto.randomUUID();
  const isNew = !existing;
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    null;
  const voterHash = computeVoterHash(token, ip);
  return { token, isNew, voterHash, ip };
}

export function attachVoterCookie(res: NextResponse, token: string, isNew: boolean) {
  if (!isNew) return res;
  res.cookies.set(VOTER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
