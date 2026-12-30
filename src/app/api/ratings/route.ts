import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { MAX_REVIEW_LENGTH, MAX_TAGS_PER_RATING, TAGS_BY_ROLE } from "@/lib/constants";
import {
  checkRateLimitDistributed,
  checkReviewText,
  verifyTurnstileToken,
} from "@/lib/moderation";
import { getProfileDetail, upsertRating } from "@/lib/repository";
import { attachVoterCookie, extractVoterContext } from "@/lib/request-helpers";

const halfStepScore = z
  .number()
  .min(0)
  .max(5)
  .refine((v) => Math.abs(v * 2 - Math.round(v * 2)) < 0.001, {
    message: "Score must be in 0.5 increments between 0.0 and 5.0",
  });

const RatingSchema = z.object({
  slug: z.string().min(1).max(160),
  overallScore: halfStepScore,
  criteriaScores: z.record(z.string(), halfStepScore).optional().default({}),
  tags: z.array(z.string().max(60)).max(MAX_TAGS_PER_RATING).optional().default([]),
  reviewText: z.string().max(MAX_REVIEW_LENGTH).optional().default(""),
  serviceContext: z.string().max(50).optional().default(""),
  tenureId: z.string().max(80).optional(),
  turnstileToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const voter = extractVoterContext(req);
  if (!(await checkRateLimitDistributed(`rate:${voter.voterHash}`, 10, 10 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Too many rating requests. Please wait a few minutes before trying again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = RatingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid rating input" },
      { status: 400 }
    );
  }

  const turnstileOk = await verifyTurnstileToken(parsed.data.turnstileToken);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: "Human verification failed. Please retry." },
      { status: 403 }
    );
  }

  const profile = await getProfileDetail(parsed.data.slug);
  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  // Filter tags to only allowed tags for this role
  const allowedTags = new Set(
    (TAGS_BY_ROLE[profile.roleCategory] ?? []).map((t) => t.label)
  );
  const cleanTags = Array.from(
    new Set(parsed.data.tags.filter((t) => allowedTags.has(t)))
  ).slice(0, MAX_TAGS_PER_RATING);

  const textCheck = checkReviewText(parsed.data.reviewText);
  if (!textCheck.ok) {
    return NextResponse.json({ error: textCheck.reason }, { status: 400 });
  }

  const result = await upsertRating({
    slug: parsed.data.slug,
    overallScore: parsed.data.overallScore,
    criteriaScores: parsed.data.criteriaScores,
    tags: cleanTags,
    reviewText: parsed.data.reviewText.trim(),
    serviceContext: parsed.data.serviceContext.trim(),
    tenureId: parsed.data.tenureId,
    voterHash: voter.voterHash,
  });

  if (!result) {
    return NextResponse.json({ error: "Could not save rating" }, { status: 500 });
  }

  const res = NextResponse.json(
    {
      ok: true,
      updated: result.updated,
      profile: result.detail,
    },
    { status: result.updated ? 200 : 201 }
  );
  return attachVoterCookie(res, voter.token, voter.isNew);
}
