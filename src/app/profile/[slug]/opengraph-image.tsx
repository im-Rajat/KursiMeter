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

  const title = (profile?.title ?? "KursiMeter").replace(/[^\x20-\x7E]/g, "-");
  const subtitle = (profile?.subtitle ?? "Every Chair Has a Report Card").replace(
    /[^\x20-\x7E]/g,
    "-"
  );
  const numericScore = profile?.stats.bayesianScore ?? null;
  const score = numericScore !== null ? numericScore.toFixed(1) : "--";
  const scoreColor =
    numericScore === null
      ? "#78716c"
      : numericScore >= 4
        ? "#15803d"
        : numericScore >= 3
          ? "#0f766e"
          : numericScore >= 2
            ? "#d9480f"
            : "#dc2626";
  const votesText = `${profile?.stats.ratingCount ?? 0} citizen votes`;
  const roleLabel = profile ? ROLE_META[profile.roleCategory].label : "CIVIC REPORT CARD";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f6f2ea",
          color: "#171614",
          padding: "56px 68px",
          borderTop: "16px solid #d9480f",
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
          <div style={{ display: "flex", fontSize: 30, fontWeight: 800, color: "#171614" }}>
            KURSIMETER - REPORT CARD
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 20,
              fontWeight: 700,
              color: "#c2410c",
              background: "#ffedd5",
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
            <div style={{ display: "flex", fontSize: 26, color: "#57534e", marginTop: 18 }}>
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
              border: "5px solid #171614",
              background: "#ffffff",
            }}
          >
            <div style={{ display: "flex", fontSize: 18, fontWeight: 700, color: "#78716c" }}>
              METER SCORE
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 92,
                fontWeight: 800,
                lineHeight: 1,
                marginTop: 8,
                color: scoreColor,
              }}
            >
              {score}
            </div>
            <div style={{ display: "flex", fontSize: 20, color: "#57534e", marginTop: 12 }}>
              {votesText}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 22,
            color: "#78716c",
          }}
        >
          <span style={{ display: "flex" }}>kursimeter.vercel.app</span>
          <span style={{ display: "flex" }}>Opinion separate from Official Record</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
