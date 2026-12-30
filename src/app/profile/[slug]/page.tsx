import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProfileDetail } from "@/lib/repository";
import { ProfileDetailClient } from "@/components/ProfileDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getProfileDetail(slug);
  if (!profile) return { title: "Not Found" };
  const score =
    profile.stats.bayesianScore !== null
      ? `${profile.stats.bayesianScore.toFixed(1)}/5.0`
      : "Unrated";
  return {
    title: `${profile.title} (${score})`,
    description: `${profile.subtitle} - ${score} from ${profile.stats.ratingCount} citizen ratings on KursiMeter.`,
    openGraph: {
      title: `${profile.title} - ${score} on KursiMeter`,
      description: `Rate on a 0.0–5.0 scale and inspect verified public records separately.`,
    },
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getProfileDetail(slug, { limit: 8 });
  if (!profile) notFound();
  return <ProfileDetailClient initialProfile={profile} />;
}
