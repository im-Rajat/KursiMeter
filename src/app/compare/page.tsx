import React, { Suspense } from "react";
import { listProfiles } from "@/lib/repository";
import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Compare Chairs & Offices",
};

export default function ComparePage() {
  const { items } = listProfiles({ limit: 48 });
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading compare…</div>}>
      <CompareClient allProfiles={items} />
    </Suspense>
  );
}
