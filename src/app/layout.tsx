import type { Metadata, Viewport } from "next";
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} Hari Ini (GAPEKA 2026) — Jabodetabek`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "jadwal krl",
    "jadwal krl hari ini",
    "jadwal commuter line",
    "jadwal krl gapeka 2026",
    "jadwal krl cikarang",
    "jadwal krl bogor",
    "jadwal krl rangkasbitung",
    "jadwal krl tangerang",
    "jadwal krl tanjung priok",
    "jadwal krl manggarai",
    "jadwal krl tanah abang",
    "jadwal krl bekasi",
    "rute transit krl jabodetabek",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "transportation",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: siteUrl,
    siteName: SITE_NAME,
    title: `${SITE_NAME} Hari Ini (GAPEKA 2026)`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} Hari Ini (GAPEKA 2026)`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // Jika sudah daftar Google Search Console, isi kode verifikasi di sini:
  // verification: {
  //   google: "KODE_VERIFIKASI_DARI_GSC",
  // },
};