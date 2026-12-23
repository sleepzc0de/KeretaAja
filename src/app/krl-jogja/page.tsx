import type { Metadata } from "next";
import JogjaApp from "@/app/components/JogjaApp";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title:
    "Jadwal KRL Yogyakarta – Solo – Palur Hari Ini (GAPEKA 2026)",
  description:
    "Cek jadwal lengkap KRL Commuter Line Yogyakarta–Solo–Palur GAPEKA 2026 di 13 stasiun (Yogyakarta Tugu, Lempuyangan, Maguwo, Brambanan, Klaten, Purwosari, Solo Balapan, Solo Jebres, Palur) lengkap dengan filter weekend dan estimasi durasi tempuh.",
  keywords: [
    "jadwal krl jogja solo",
    "jadwal krl yogyakarta hari ini",
    "jadwal krl solo jogja",
    "jadwal krl palur jogja",
    "jadwal krl jogja palur",
    "jadwal commuter line yogyakarta",
    "jadwal krl klaten jogja",
    "jadwal krl solo balapan yogyakarta",
    "jadwal krl jogja gapeka 2026",
  ],
  alternates: {
    canonical: "/krl-jogja",
  },
  openGraph: {
    title: "Jadwal KRL Yogyakarta – Solo – Palur Hari Ini (GAPEKA 2026)",
    description:
      "34 perjalanan harian & akhir pekan KRL Commuter Line Yogyakarta–Palur lengkap dengan pencarian stasiun, filter weekend, dan info sarana EA202 / JR 205.",
    url: `${siteUrl}/krl-jogja`,
    siteName: SITE_NAME,
    locale: "id_ID",
    type: "website",
  },
};

const JOGJA_FAQ = [
  {
    question: "Berapa lama perjalanan KRL dari Yogyakarta ke Solo Balapan atau Palur?",
    answer:
      "Waktu tempuh dari Stasiun Yogyakarta (Tugu) ke Solo Balapan berkisar 1 jam 10 menit, sedangkan sampai stasiun ujung Palur sekitar 1 jam 20–25 menit dengan berhenti di seluruh 13 stasiun.",
  },
  {
    question: "Apakah jadwal KRL Yogyakarta hari kerja dan akhir pekan berbeda?",
    answer:
      "Ya. Terdapat 27 perjalanan reguler yang berjalan setiap hari serta 7 perjalanan tambahan khusus akhir pekan (KA 731F, 723F, 733F, 732F, 724F, 734F, dan 710F) sesuai grafik dinasan GAPEKA 2026.",
  },
  {
    question: "Jam berapa KRL Yogyakarta–Solo pertama dan terakhir beroperasi?",
    answer:
      "Dari Stasiun Yogyakarta (YK) kereta pertama berangkat pukul 04.55 WIB (KA 720) dan terakhir pukul 22.55 WIB (KA 728, tiba di Palur pukul 00.28 WIB). Dari Stasiun Palur (PL) kereta pertama berangkat pukul 05.10 WIB (KA 701) dan terakhir pukul 21.10 WIB (KA 727).",
  },
  {
    question: "Stasiun KRL mana yang paling dekat dengan Candi Prambanan dan Malioboro?",
    answer:
      "Untuk menuju kawasan Malioboro, turun di Stasiun Yogyakarta (YK / Tugu). Untuk menuju kawasan Candi Prambanan, turun di Stasiun Brambanan (BBN).",
  },
] as const;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Jadwal KRL Commuter Line Yogyakarta – Solo – Palur",
      url: `${siteUrl}/krl-jogja`,
      applicationCategory: "TravelApplication",
      operatingSystem: "Any",
      inLanguage: "id-ID",
      isAccessibleForFree: true,
      description:
        "Jadwal KRL Commuter Line Yogyakarta–Palur GAPEKA 2026 meliputi 13 stasiun dari Yogyakarta, Klaten, hingga Solo Balapan dan Palur.",
      areaServed: {
        "@type": "AdministrativeArea",
        name: "DI Yogyakarta & Jawa Tengah (Solo–Klaten–Karanganyar)",
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Beranda",
          item: `${siteUrl}/`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Jadwal KRL Yogyakarta – Solo – Palur",
          item: `${siteUrl}/krl-jogja`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: JOGJA_FAQ.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ],
};

export default function KrlJogjaPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <JogjaApp />

      {/* Konten Semantik Statis untuk SEO */}
      <section
        aria-label="Informasi Stasiun dan FAQ KRL Yogyakarta"
        className="mx-auto max-w-5xl space-y-6 px-4 pb-12 sm:px-6"
      >
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            Daftar 13 Stasiun KRL Commuter Line Yogyakarta – Palur (GAPEKA 2026)
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            KRL Yogyakarta melayani seluruh pemberhentian secara penuh dengan
            rangkaian{" "}
            <strong className="text-[var(--text-primary)]">
              EA202 (8 SF)
            </strong>{" "}
            dan{" "}
            <strong className="text-[var(--text-primary)]">
              JR 205 (8 SF)
            </strong>
            :
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
            <li>
              <strong className="text-[var(--text-primary)]">
                Area DIY (YK – LPN – MGW):
              </strong>{" "}
              Yogyakarta (Tugu/Malioboro), Lempuyangan, dan Maguwo (Adisutjipto).
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Area Klaten (BBN – SWT – KT – CE – DL):
              </strong>{" "}
              Brambanan (Prambanan), Srowot, Klaten, Ceper, dan Delanggu.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Area Sukoharjo &amp; Solo (GW – PWS – SLO – SK):
              </strong>{" "}
              Gawok, Purwosari, Solo Balapan (terhubung KA Bandara Adi
              Soemarmo), dan Solo Jebres.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Area Karanganyar (PL):
              </strong>{" "}
              Palur sebagai stasiun ujung timur koridor KRL Yogyakarta–Solo.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            Pertanyaan Umum KRL Yogyakarta – Solo – Palur
          </h2>
          <div className="mt-3 space-y-3">
            {JOGJA_FAQ.map((faq) => (
              <details
                key={faq.question}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-4 py-3"
              >
                <summary className="cursor-pointer text-xs font-semibold text-[var(--text-primary)]">
                  {faq.question}
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}