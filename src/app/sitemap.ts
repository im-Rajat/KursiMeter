import type { MetadataRoute } from "next";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://kursimeter.vercel.app";

export const revalidate = 86400; // Refresh sitemap daily

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = [
    "",
    "/compare",
    "/who",
    "/rights",
    "/guides",
    "/hierarchy",
    "/elections",
    "/for-leaders",
    "/guidelines",
    "/about",
    "/privacy",
    "/grievance",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: p === "" ? "daily" : "weekly",
    priority: p === "" ? 1.0 : 0.7,
  }));

  if (!isSupabaseConfigured()) return entries;

  const sb = getSupabaseAdmin()!;
  const stateCodes = new Set<string>();
  for (let offset = 0; offset < 12000; offset += 1000) {
    const { data, error } = await sb
      .from("profiles")
      .select("slug, state_code, updated_at")
      .range(offset, offset + 999);
    if (error || !data || data.length === 0) break;
    for (const row of data as Array<{
      slug: string;
      state_code: string;
      updated_at?: string;
    }>) {
      if (row.state_code && row.state_code !== "NOM") {
        stateCodes.add(row.state_code.toLowerCase());
      }
      entries.push({
        url: `${SITE_URL}/profile/${row.slug}`,
        lastModified: row.updated_at ? new Date(row.updated_at) : undefined,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
    if (data.length < 1000) break;
  }

  for (const code of stateCodes) {
    entries.push({
      url: `${SITE_URL}/state/${code}`,
      changeFrequency: "daily",
      priority: 0.9,
    });
  }

  return entries;
}
