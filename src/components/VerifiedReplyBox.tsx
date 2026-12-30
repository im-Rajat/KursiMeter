"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, CornerDownRight, LogOut, Mail, Send, ShieldCheck } from "lucide-react";
import { getSupabaseBrowser, isSupabaseAuthEnabled } from "@/lib/supabase-browser";
import { useApp } from "./AppProvider";

interface ReplyItem {
  id: string;
  authorLabel: string;
  replyText: string;
  createdAt: string;
}

export function VerifiedReplyBox({ ratingId }: { ratingId: string }) {
  const { showToast } = useApp();
  const [replies, setReplies] = useState<ReplyItem[]>([]);
  const [open, setOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [magicSent, setMagicSent] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const authAvailable = isSupabaseAuthEnabled();

  useEffect(() => {
    let active = true;
    fetch(`/api/ratings/${encodeURIComponent(ratingId)}/replies`)
      .then((r) => (r.ok ? r.json() : { replies: [] }))
      .then((data: { replies?: ReplyItem[] }) => {
        if (active && Array.isArray(data.replies)) setReplies(data.replies);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [ratingId]);

  useEffect(() => {
    if (!open || !authAvailable) return;
    const sb = getSupabaseBrowser();
    if (!sb) return;

    sb.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user?.email ?? null);
      setAccessToken(data.session?.access_token ?? null);
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
      setAccessToken(session?.access_token ?? null);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [open, authAvailable]);

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabaseBrowser();
    if (!sb || !emailInput.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const { error: otpError } = await sb.auth.signInWithOtp({
        email: emailInput.trim(),
        options: {
          emailRedirectTo: window.location.href,
        },
      });
      if (otpError) {
        setError(otpError.message || "Could not send verification link.");
        return;
      }
      setMagicSent(true);
      showToast("Verification link sent! Check your email.");
    } catch {
      setError("Network error while sending link.");
    } finally {
      setBusy(false);
    }
  }

  async function postReply(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken || !replyText.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/ratings/${encodeURIComponent(ratingId)}/replies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ replyText: replyText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not post reply.");
        return;
      }
      setReplies((prev) => [...prev, data.reply]);
      setReplyText("");
      showToast("Verified reply posted!");
    } catch {
      setError("Network error while posting reply.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    await sb.auth.signOut();
    setUserEmail(null);
    setAccessToken(null);
  }

  return (
    <div className="mt-2.5">
      {/* Existing 1-Level Verified Replies */}
      {replies.length > 0 && (
        <div className="mb-2 space-y-2 border-l-2 border-teal-200 pl-3 dark:border-teal-700/60">
          {replies.map((r) => (
            <div
              key={r.id}
              className="rounded-lg bg-white px-3 py-2 text-[11px] ring-1 ring-slate-200/80 dark:bg-slate-900/70 dark:ring-slate-800"
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 font-bold text-teal-800 dark:text-teal-300">
                  <ShieldCheck className="h-3 w-3" />
                  {r.authorLabel}
                </span>
                <span className="text-[10px] text-slate-400">
                  {new Date(r.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </div>
              <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">
                {r.replyText}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Subtle Reply Toggle */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setError(null);
          }}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-teal-700 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <CornerDownRight className="h-3 w-3" />
          {open
            ? "Hide Reply"
            : replies.length > 0
              ? `Reply (${replies.length})`
              : "Reply (Verified)"}
        </button>
      </div>

      {/* Inline Reply / Optional Email Verification Panel */}
      {open && (
        <div className="mt-2 rounded-xl border border-teal-200/80 bg-teal-50/40 p-3 dark:border-teal-700/50 dark:bg-teal-950/20">
          {!authAvailable ? (
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              Verified replies use optional Supabase Auth sign-in. Configure Supabase env vars to
              enable replies.
            </p>
          ) : !accessToken ? (
            magicSent ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Check your inbox and click the magic link to verify & reply (no password needed).
              </div>
            ) : (
              <form onSubmit={sendMagicLink} className="space-y-2">
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  To keep replies civil and spam-free, only{" "}
                  <strong>Verified Citizens</strong> can post 1-level replies. We send a one-time
                  link (no password, email stays masked publicly).
                </p>
                <div className="flex flex-wrap gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="your@email.com"
                      className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="shrink-0 rounded-lg bg-[#0f766e] px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    {busy ? "Sending..." : "Send Verify Link"}
                  </button>
                </div>
              </form>
            )
          ) : (
            <form onSubmit={postReply} className="space-y-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="inline-flex items-center gap-1 font-bold text-teal-800 dark:text-teal-300">
                  <ShieldCheck className="h-3 w-3" />
                  Signed in ({userEmail})
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600"
                >
                  <LogOut className="h-3 w-3" />
                  Sign out
                </button>
              </div>
              <textarea
                rows={2}
                maxLength={300}
                required
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Add a factual, respectful 1-level reply (max 300 chars)..."
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-base outline-none focus:border-teal-600 sm:text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400">{replyText.length}/300</span>
                <button
                  type="submit"
                  disabled={busy || replyText.trim().length < 2}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0f766e] px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  <Send className="h-3 w-3" />
                  {busy ? "Posting..." : "Post Reply"}
                </button>
              </div>
            </form>
          )}
          {error && (
            <p className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
