import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/moderation";
import { createSubmission } from "@/lib/repository";
import { attachVoterCookie, extractVoterContext } from "@/lib/request-helpers";

const SubmissionSchema = z.object({
  requestType: z
    .enum(["new_profile", "transfer_update", "correction"])
    .optional()
    .default("new_profile"),
  title: z.string().min(3).max(140),
  roleCategory: z.enum([
    "MP",
    "MLA",
    "MLC",
    "CORPORATOR",
    "DM",
    "GST",
    "POLICE",
    "MUNICIPAL",
    "OTHER",
  ]),
  state: z.string().min(2).max(60),
  district: z.string().min(2).max(80),
  jurisdiction: z.string().min(2).max(120),
  pinCodes: z.string().max(120).optional().default(""),
  partyOrDept: z.string().max(100).optional().default(""),
  sourceUrl: z
    .string()
    .max(250)
    .optional()
    .default("")
    .refine(
      (v) => !v || v.startsWith("http://") || v.startsWith("https://"),
      "Source URL must start with http:// or https://"
    ),
  notes: z.string().max(500).optional().default(""),
});

export async function POST(req: NextRequest) {
  const voter = extractVoterContext(req);
  if (!checkRateLimit(`submit:${voter.voterHash}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Please wait before submitting again." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = SubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please complete required fields." },
      { status: 400 }
    );
  }

  const pinCodes = parsed.data.pinCodes
    .split(/[,\s]+/)
    .map((p) => p.trim())
    .filter((p) => /^\d{6}$/.test(p));

  const created = await createSubmission({
    requestType: parsed.data.requestType,
    title: parsed.data.title.trim(),
    roleCategory: parsed.data.roleCategory,
    state: parsed.data.state.trim(),
    district: parsed.data.district.trim(),
    jurisdiction: parsed.data.jurisdiction.trim(),
    pinCodes,
    partyOrDept: parsed.data.partyOrDept.trim() || undefined,
    sourceUrl: parsed.data.sourceUrl.trim() || undefined,
    notes: parsed.data.notes.trim() || undefined,
  });

  const res = NextResponse.json({ ok: true, submission: created }, { status: 201 });
  return attachVoterCookie(res, voter.token, voter.isNew);
}
