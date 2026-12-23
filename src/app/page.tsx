import type { Metadata } from "next";
import LandingHub from "./components/LandingHub";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Jadwal Kereta Jabodetabek — KRL Commuter Line & KA Bandara (GAPEKA 2026)",
  description:
    "Cek jadwal KRL Commuter Line (5 Lin Jabodetabek) dan KA Bandara Soekarno-Hatta (Basoetta) terbaru GAPEKA 2026 lengkap dengan rekomendasi jam berangkat, panduan transit, dan komentar live penumpang.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Jadwal Kereta Jabodetabek — KRL & KA Bandara (GAPEKA 2026)",
    description:
      "Akses cepat jadwal KRL Commuter Line dan KA Bandara Soekarno-Hatta hari ini.",
    url: siteUrl,
    siteName: SITE_NAME,
    locale: "id_ID",
    type: "website",
  },
};

export default function HomePage() {
  return <LandingHub />;
}