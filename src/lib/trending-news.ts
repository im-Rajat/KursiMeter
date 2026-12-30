import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase-admin";

export interface NewsSpotlight {
  slug: string;
  title: string;
  roleCategory: string;
  district: string;
  state: string;
  headline: string;
  newsUrl: string;
  pubDate: string;
  bayesianScore: number | null;
  ratingCount: number;
}

// Fast fallback curated famous chairs (verified slugs in our Supabase DB)
const FAMOUS_MATCH_CANDIDATES = [
  "Narendra Modi",
  "Rahul Gandhi",
  "Amit Shah",
  "Nitin Gadkari",
  "Nirmala Sitharaman",
  "S. Jaishankar",
  "Rajnath Singh",
  "Yogi Adityanath",
  "Mamata Banerjee",
  "M. K. Stalin",
  "Arvind Kejriwal",
  "Akhilesh Yadav",
  "Shashi Tharoor",
  "Supriya Sule",
  "Asaduddin Owaisi",
  "Devendra Fadnavis",
  "Siddaramaiah",
  "Rekha Gupta",
  "Bhajan Lal Sharma",
  "Mohan Yadav",
  "Chandrababu Naidu",
  "Nitish Kumar",
  "Priyanka Gandhi",
  "Piyush Goyal",
  "Ashwini Vaishnaw",
  "Kiren Rijiju",
  "Tejashwi Yadav",
  "K. T. Rama Rao",
  "Omar Abdullah",
  "Hemant Soren",
];

let newsCache: { items: NewsSpotlight[]; expiresAt: number } | null = null;

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export async function getInTheNewsSpotlights(): Promise<NewsSpotlight[]> {
  if (newsCache && Date.now() < newsCache.expiresAt) return newsCache.items;
  if (!isSupabaseConfigured()) return [];

  const sb = getSupabaseAdmin()!;
  const matchedHeadlines = new Map<string, { headline: string; url: string; pubDate: string }>();

  // 1. Fetch live Google News India RSS (₹0, no API key, 2.5s timeout)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      "https://news.google.com/rss/search?q=(Parliament+OR+MP+OR+MLA+OR+%22Chief+Minister%22+OR+%22GST%22)+India&hl=en-IN&gl=IN&ceid=IN:en",
      { signal: controller.signal, next: { revalidate: 21600 } }
    );
    clearTimeout(timer);

    if (res.ok) {
      const xml = await res.text();
      const itemRegex = /<item>([\s\S]*?)<\/item>/g;
      let m: RegExpExecArray | null;
      while ((m = itemRegex.exec(xml)) !== null) {
        const block = m[1];
        const rawTitle = /<title>([\s\S]*?)<\/title>/.exec(block)?.[1] ?? "";
        const rawLink = /<link>([\s\S]*?)<\/link>/.exec(block)?.[1] ?? "";
        const pubDate = /<pubDate>([\s\S]*?)<\/pubDate>/.exec(block)?.[1] ?? "";
        const headline = decodeXmlEntities(rawTitle.replace(/\s*-\s*[^-]+$/, ""));
        if (!headline || !rawLink) continue;

        const lower = headline.toLowerCase();
        for (const name of FAMOUS_MATCH_CANDIDATES) {
          if (!matchedHeadlines.has(name) && lower.includes(name.toLowerCase())) {
            matchedHeadlines.set(name, {
              headline,
              url: rawLink.trim(),
              pubDate: pubDate.trim(),
            });
          }
        }
        if (matchedHeadlines.size >= 6) break;
      }
    }
  } catch {
    // Graceful fallback if RSS times out
  }

  // Fallback list of high-interest chairs if RSS matched < 3 names
  const namesToFetch = Array.from(matchedHeadlines.keys());
  for (const fallback of [
    "Narendra Modi",
    "Rahul Gandhi",
    "Nitin Gadkari",
    "Nirmala Sitharaman",
    "Shashi Tharoor",
    "Supriya Sule",
  ]) {
    if (namesToFetch.length >= 5) break;
    if (!namesToFetch.includes(fallback)) namesToFetch.push(fallback);
  }

  try {
    const { data: rows } = await sb
      .from("profiles")
      .select("id, slug, title, role_category, district, state")
      .in("title", namesToFetch)
      .limit(10);

    const profileRows =
      (rows as Array<{
        id: string;
        slug: string;
        title: string;
        role_category: string;
        district: string;
        state: string;
      }>) ?? [];

    // Check real ratings count for these spotlights
    const ids = profileRows.map((p) => p.id);
    const ratingMap = new Map<string, { sum: number; count: number }>();
    if (ids.length > 0) {
      const { data: rRows } = await sb
        .from("ratings")
        .select("profile_id, overall_score")
        .in("profile_id", ids)
        .eq("status", "published");
      for (const r of (rRows as Array<{ profile_id: string; overall_score: number }>) ?? []) {
        const cur = ratingMap.get(r.profile_id) ?? { sum: 0, count: 0 };
        cur.sum += Number(r.overall_score);
        cur.count += 1;
        ratingMap.set(r.profile_id, cur);
      }
    }

    const items: NewsSpotlight[] = profileRows.map((p) => {
      const news = matchedHeadlines.get(p.title);
      const rs = ratingMap.get(p.id);
      return {
        slug: p.slug,
        title: p.title,
        roleCategory: p.role_category,
        district: p.district,
        state: p.state,
        headline: news?.headline ?? "",
        newsUrl: news?.url ?? "",
        pubDate: news?.pubDate ?? "",
        bayesianScore: rs && rs.count > 0 ? Math.round((rs.sum / rs.count) * 10) / 10 : null,
        ratingCount: rs?.count ?? 0,
      };
    });

    // Put chairs with actual live news headlines first, prefer MP on duplicate names
    const roleRank = (rc: string) => (rc === "MP" ? 0 : rc === "MLA" ? 1 : 2);
    items.sort(
      (a, b) =>
        Number(Boolean(b.headline)) - Number(Boolean(a.headline)) ||
        roleRank(a.roleCategory) - roleRank(b.roleCategory) ||
        b.ratingCount - a.ratingCount
    );

    // Deduplicate by normalized name so the same politician never appears twice
    const seenTitles = new Set<string>();
    const uniqueItems: NewsSpotlight[] = [];
    for (const item of items) {
      const key = item.title.trim().toLowerCase();
      if (seenTitles.has(key)) continue;
      seenTitles.add(key);
      uniqueItems.push(item);
      if (uniqueItems.length >= 5) break;
    }

    newsCache = {
      items: uniqueItems,
      expiresAt: Date.now() + 6 * 60 * 60_000, // 6 hours
    };
    return newsCache.items;
  } catch {
    return [];
  }
}
