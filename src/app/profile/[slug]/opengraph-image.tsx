import { ImageResponse } from "next/og";
import { getProfileDetail } from "@/lib/repository";
import { ROLE_META } from "@/lib/constants";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getProfileDetail(slug);

  const title = profile?.title ?? "KursiMeter";
  const subtitle = (profile?.subtitle ?? "Public Report Card for Every Chair").replace(/[^\x20-\x7E]/g, "-");
  const score =
    profile && profile.stats.bayesianScore !== null
      ? profile.stats.bayesianScore.toFixed(1)
      : "--";
  const votesText = `${profile?.stats.ratingCount ?? 0} ratings`;
  const roleLabel = profile ? ROLE_META[profile.roleCategory].label : "CIVIC INDEX";
  const accent = profile ? ROLE_META[profile.roleCategory].accentHex : "#f59e0b";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0b1a2e",
          color: "#ffffff",
          padding: "56px 68px",
          borderTop: `14px solid ${accent}`,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: "#fbbf24" }}>
            KURSIMETER - PUBLIC REPORT CARD
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 20,
              fontWeight: 700,
              color: "#e2e8f0",
              background: "rgba(255,255,255,0.12)",
              padding: "8px 20px",
              borderRadius: 999,
            }}
          >
            {roleLabel}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 40,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 740 }}>
            <div style={{ display: "flex", fontSize: 54, fontWeight: 800, lineHeight: 1.15 }}>
              {title}
            </div>
            <div style={{ display: "flex", fontSize: 28, color: "#cbd5e1", marginTop: 18 }}>
              {subtitle}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: 260,
              height: 240,
              borderRadius: 28,
              border: `5px solid ${accent}`,
              background: "rgba(255,255,255,0.08)",
            }}
          >
            <div style={{ display: "flex", fontSize: 18, fontWeight: 700, color: "#94a3b8" }}>
              CITIZEN SCORE
            </div>
            <div style={{ display: "flex", fontSize: 92, fontWeight: 800, lineHeight: 1, marginTop: 8 }}>
              {score}
            </div>
            <div style={{ display: "flex", fontSize: 22, color: "#fbbf24", marginTop: 10 }}>
              {votesText}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 22,
            color: "#94a3b8",
          }}
        >
          <span style={{ display: "flex" }}>kursimeter.vercel.app</span>
          <span style={{ display: "flex" }}>Opinion separate from Official Record - Demo</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
