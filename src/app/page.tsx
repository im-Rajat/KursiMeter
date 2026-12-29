import React, { Suspense } from "react";
import { listProfiles } from "@/lib/repository";
import { getInTheNewsSpotlights } from "@/lib/trending-news";
import { DirectoryClient } from "@/components/DirectoryClient";
import type { EntityType, RoleCategory, SortOption } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const entityType =
    sp.entityType === "elected" || sp.entityType === "office"
      ? (sp.entityType as EntityType)
      : "all";
  const state = typeof sp.state === "string" ? sp.state : undefined;
  const district = typeof sp.district === "string" ? sp.district : undefined;
  const role = (typeof sp.role === "string" ? sp.role : "all") as RoleCategory | "all";
  const sort = (typeof sp.sort === "string" ? sp.sort : "trending") as SortOption;
  const page = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) || 1 : 1;

  const [initial, newsSpotlights] = await Promise.all([
    listProfiles({
      q,
      entityType,
      state,
      district,
      role,
      sort,
      page,
      limit: 12,
    }),
    getInTheNewsSpotlights(),
  ]);

  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading directory…</div>}>
      <DirectoryClient
        initialItems={initial.items}
        initialTotal={initial.total}
        initialPage={initial.page}
        initialTotalPages={initial.totalPages}
        initialStats={
          initial.directoryStats ?? {
            totalProfiles: initial.total,
            mpCount: 0,
            mlaCount: 0,
            officeCount: 0,
            stateCount: 0,
            districtCount: 0,
            totalRatings: 0,
            minVotesForRanking: 5,
          }
        }
        initialFacets={
          initial.facets ?? {
            states: [],
            allDistricts: [],
            districtsByState: {},
            constituenciesByState: {},
          }
        }
        newsSpotlights={newsSpotlights}
      />
    </Suspense>
  );
}
