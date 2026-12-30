import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

export const revalidate = 60;

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ items: [] });
  }
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ items: [] });

  const { data, error } = await sb
    .from("ratings")
    .select(
      "id, overall_score, updated_at, tags, profiles!inner(slug, title, role_category, district, state)"
    )
    .eq("status", "published")
    .order("updated_at", { ascending: false })
    .limit(6);

  if (error || !data) {
    return NextResponse.json({ items: [] });
  }

  const items = data.map((row) => {
    const p = row.profiles as unknown as {
      slug: string;
      title: string;
      role_category: string;
      district: string;
      state: string;
    };
    return {
      id: row.id as string,
      overallScore: Number(row.overall_score),
      updatedAt: row.updated_at as string,
      topTag: ((row.tags as string[]) ?? [])[0] ?? null,
      slug: p?.slug ?? "",
      title: p?.title ?? "",
      roleCategory: p?.role_category ?? "",
      district: p?.district ?? "",
      state: p?.state ?? "",
    };
  });

  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
  );
}
