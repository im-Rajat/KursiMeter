import React, { Suspense } from "react";
import { listProfiles } from "@/lib/repository";
import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Compare Chairs & Offices",
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const slugParam = typeof sp.slugs === "string" ? sp.slugs : "";
  const { items } = await listProfiles({ limit: 48, sort: "record" });
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading compare…</div>}>
      <CompareClient initialProfiles={items} initialSlugParam={slugParam} />
    </Suspense>
  );
}
