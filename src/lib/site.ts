export function getSiteUrl(): string {
  const envUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL;

  if (!envUrl) {
    return "http://localhost:3000";
  }

  const normalized = envUrl.startsWith("http") ? envUrl : `https://${envUrl}`;
  return normalized.replace(/\/+$/, "");
}

export const SITE_NAME = "Jadwal KRL Commuter Line";
export const SITE_DESCRIPTION =
  "Cek jadwal KRL Commuter Line Jabodetabek GAPEKA 2026 terbaru untuk Lin Cikarang, Bogor, Rangkasbitung, Tangerang, dan Tanjung Priok lengkap dengan rekomendasi jam berangkat, panduan transit, dan info kondisi kereta live.";