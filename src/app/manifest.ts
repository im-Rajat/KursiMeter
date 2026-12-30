import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KursiMeter — Public Report Card for Every Chair",
    short_name: "KursiMeter",
    description:
      "Rate your local MP, MLA, DM, GST Office, Police & Municipal desk on a 0–5 meter, separate from verified public records.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f2ea",
    theme_color: "#171614",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
