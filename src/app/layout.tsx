import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CompareTray } from "@/components/CompareTray";
import { SuggestModal } from "@/components/SuggestModal";

export const metadata: Metadata = {
  title: {
    default: "KursiMeter — Public Report Card for Every Chair",
    template: "%s · KursiMeter",
  },
  description:
    "Rate and compare India's elected representatives (MP, MLA, Corporator) and public offices (DM/Collector, GST, Police, Municipal) on a strict 0.0–5.0 scale with verified public records.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://kursimeter.vercel.app"
  ),
  openGraph: {
    title: "KursiMeter — Public Report Card for Every Chair",
    description:
      "Non-partisan citizen ratings (0.0–5.0) paired with separate verified public records for MPs, MLAs, DM, GST, Police & Municipal offices.",
    type: "website",
  },
};

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var saved = localStorage.getItem('km_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#f5f7fa] text-slate-900 antialiased transition-colors dark:bg-[#090f19] dark:text-slate-100">
        <AppProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <CompareTray />
            <SuggestModal />
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
