import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CompareTray } from "@/components/CompareTray";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { SuggestModal } from "@/components/SuggestModal";

export const metadata: Metadata = {
  title: {
    default: "KursiMeter - Every Chair Has a Report Card",
    template: "%s · KursiMeter",
  },
  description:
    "Rate and compare India's elected representatives (MP, MLA, Corporator) and public offices (DM/Collector, GST, Police, Municipal) on a strict 0.0–5.0 meter, separate from verified public records.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://kursimeter.vercel.app"
  ),
  verification: {
    google: "fpR9ivpwXccJYdFnoplZmKf5ebnM1RxMgGqokGHDC8Y",
  },
  openGraph: {
    title: "KursiMeter - Every Chair Has a Report Card",
    description:
      "Non-partisan 0.0–5.0 citizen meter paired separately with verified public records for MPs, MLAs, DM, GST, Police & Municipal offices.",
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
      <body className="min-h-screen overflow-x-hidden bg-[#f6f2ea] text-[#171614] antialiased transition-colors dark:bg-[#111210] dark:text-[#f5f3ee]">
        <AppProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="min-w-0 flex-1 overflow-x-clip pb-20 md:pb-0">{children}</main>
            <Footer />
            <CompareTray />
            <MobileBottomNav />
            <SuggestModal />
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
