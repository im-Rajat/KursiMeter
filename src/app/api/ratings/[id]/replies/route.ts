import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimitDistributed, checkReviewText } from "@/lib/moderation";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

const ReplySchema = z.object({
  replyText: z.string().trim().min(2, "Reply is too short.").max(300, "Max 300 characters."),
});

function maskAuthorLabel(email?: string | null): string {
  if (!email) return "Verified Citizen";
  const local = email.split("@")[0] ?? "";
  if (local.length <= 2) return "Verified Citizen";
  return `${local.slice(0, 2)}*** (Verified)`;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ replies: [] });
  }
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ replies: [] });

  const { id } = await context.params;
  const { data, error } = await sb
    .from("rating_replies")
    .select("id, author_label, reply_text, created_at")
    .eq("rating_id", id)
    .eq("status", "published")
    .order("created_at", { ascending: true })
    .limit(50);

  if (error) {
    // Gracefully return empty list if migration 002 has not been executed yet
    return NextResponse.json({ replies: [], setupRequired: true });
  }

  return NextResponse.json({
    replies: (data ?? []).map((r) => ({
      id: r.id as string,
      authorLabel: r.author_label as string,
      replyText: r.reply_text as string,
      createdAt: r.created_at as string,
    })),
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Verified replies require Supabase to be configured." },
      { status: 503 }
    );
  }
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return NextResponse.json(
      { error: "Sign in with your verified email first to post a reply." },
      { status: 401 }
    );
  }

  const { data: userData, error: userError } = await sb.auth.getUser(token);
  if (userError || !userData?.user) {
    return NextResponse.json(
      { error: "Your sign-in session expired. Please sign in again." },
      { status: 401 }
    );
  }

  const user = userData.user;
  if (!(await checkRateLimitDistributed(`reply:${user.id}`, 8, 10 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Too many replies posted recently. Please wait a few minutes." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid reply" },
      { status: 400 }
    );
  }

  const textCheck = checkReviewText(parsed.data.replyText);
  if (!textCheck.ok) {
    return NextResponse.json({ error: textCheck.reason }, { status: 400 });
  }

  const { id: ratingId } = await context.params;
  const authorLabel = maskAuthorLabel(user.email);

  const { data: inserted, error: insertError } = await sb
    .from("rating_replies")
    .insert({
      rating_id: ratingId,
      user_id: user.id,
      author_label: authorLabel,
      reply_text: parsed.data.replyText,
      status: "published",
    })
    .select("id, author_label, reply_text, created_at")
    .single();

  if (insertError) {
    return NextResponse.json(
      {
        error:
          "Replies table is not ready yet. Please run sql/migrations/002_verified_replies.sql in Supabase SQL Editor.",
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      reply: {
        id: inserted.id as string,
        authorLabel: inserted.author_label as string,
        replyText: inserted.reply_text as string,
        createdAt: inserted.created_at as string,
      },
    },
    { status: 201 }
  );
}
