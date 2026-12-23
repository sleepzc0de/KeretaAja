import type { Metadata } from "next";
import WhooshApp from "@/app/components/WhooshApp";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title:
    "Jadwal Kereta Cepat WHOOSH Hari Ini — Halim, Karawang, Padalarang & Tegalluar",
  description:
    "Cek jadwal lengkap Kereta Cepat Jakarta–Bandung (KCIC WHOOSH) KA G1004–G1064 untuk Stasiun Halim, Karawang, Padalarang, dan Tegalluar Summarecon lengkap dengan filter pemberhentian Karawang, durasi tempuh, dan rotasi rangkaian KCIC400AF.",
  keywords: [
    "jadwal whoosh",
    "jadwal kereta cepat whoosh hari ini",
    "jadwal whoosh halim padalarang",
    "jadwal whoosh halim tegalluar",
    "jadwal whoosh padalarang halim",
    "jadwal whoosh tegalluar halim",
    "jadwal whoosh karawang",
    "jadwal kcic jakarta bandung",
    "kereta cepat jakarta bandung",
  ],
  alternates: {
    canonical: "/whoosh",
  },
  openGraph: {
    title: "Jadwal Kereta Cepat WHOOSH Hari Ini (Jakarta – Bandung)",
    description:
      "61 perjalanan harian KCIC WHOOSH (Halim – Karawang – Padalarang – Tegalluar) lengkap dengan filter pemberhentian Karawang dan estimasi durasi tempuh.",
    url: `${siteUrl}/whoosh`,
    siteName: SITE_NAME,
    locale: "id_ID",
    type: "website",
  },
};

const WHOOSH_FAQ = [
  {
    question: "Berapa lama waktu tempuh Kereta Cepat WHOOSH Jakarta ke Bandung?",
    answer:
      "Dari Stasiun Halim ke Padalarang membutuhkan waktu 33 menit (tanpa berhenti Karawang) atau 40 menit (berhenti Karawang). Sampai Stasiun Tegalluar Summarecon memakan waktu 47 menit (langsung) atau 54 menit (berhenti Karawang).",
  },
  {
    question: "Apakah semua jadwal WHOOSH berhenti di Stasiun Karawang dan Padalarang?",
    answer:
      "Semua 61 perjalanan WHOOSH berhenti di Stasiun Padalarang (terhubung dengan KA Feeder ke Stasiun Bandung). Sementara Stasiun Karawang hanya disinggahi sebagian perjalanan—gunakan filter 'Berhenti Karawang' atau 'Tanpa Karawang' di atas.",
  },
  {
    question: "Jam berapa jadwal keberangkatan WHOOSH pertama dan terakhir?",
    answer:
      "Dari Halim (arah Bandung), kereta pertama berangkat pukul 07.00 WIB (G1005) dan terakhir 21.25 WIB (G1063). Dari Tegalluar (arah Jakarta), kereta pertama berangkat pukul 06.05 WIB (G1004) dan terakhir 21.05 WIB (G1064).",
  },
  {
    question: "Apa arti kode L1–L5 dan Lanjutan KA pada jadwal WHOOSH?",
    answer:
      "Kode L1 hingga L5 menunjukkan estimasi rotasi satu trainset CRRC KCIC400AF (8 kereta) dalam sehari berdasarkan rangkaian jam dengan waktu balik minimum 15 menit, sedangkan Lanjutan KA menunjukkan nomor perjalanan berikutnya atau posisi stabling/depo.",
  },
] as const;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Jadwal Kereta Cepat WHOOSH (KCIC Jakarta – Bandung)",
      url: `${siteUrl}/whoosh`,
      applicationCategory: "TravelApplication",
      operatingSystem: "Any",
      inLanguage: "id-ID",
      isAccessibleForFree: true,
      description:
        "Jadwal Kereta Cepat WHOOSH (KCIC) rute Halim, Karawang, Padalarang, dan Tegalluar Summarecon lengkap dengan info pemberhentian Karawang dan estimasi durasi tempuh.",
      areaServed: {
        "@type": "AdministrativeArea",
        name: "DKI Jakarta & Jawa Barat (Karawang – Bandung)",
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
          name: "Jadwal Kereta Cepat WHOOSH",
          item: `${siteUrl}/whoosh`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: WHOOSH_FAQ.map((item) => ({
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

export default function WhooshPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <WhooshApp />

      {/* Konten Semantik Statis untuk SEO */}
      <section
        aria-label="Informasi Stasiun dan FAQ Kereta Cepat WHOOSH"
        className="mx-auto max-w-5xl space-y-6 px-4 pb-12 sm:px-6"
      >
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            4 Stasiun Layanan Kereta Cepat WHOOSH (KCIC)
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Kereta Cepat Jakarta–Bandung beroperasi menggunakan rangkaian{" "}
            <strong className="text-[var(--text-primary)]">
              CRRC KCIC400AF (8 kereta per trainset)
            </strong>{" "}
            dengan pemberhentian pada empat stasiun utama:
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
            <li>
              <strong className="text-[var(--text-primary)]">
                HLM – KCIC Halim (Jakarta Timur):
              </strong>{" "}
              Terintegrasi langsung dengan LRT Jabodebek Lin Bekasi &amp; Transjakarta.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                KW – KCIC Karawang:
              </strong>{" "}
              Melayani akses kawasan industri &amp; hunian Karawang pada jadwal tertentu.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                PDL – KCIC Padalarang (Bandung Barat):
              </strong>{" "}
              Dilayani seluruh KA WHOOSH dan terhubung KA Feeder menuju Stasiun Cimahi &amp; Bandung.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                TGR – KCIC Tegalluar Summarecon:
              </strong>{" "}
              Stasiun ujung Bandung Timur sekaligus lokasi depo perawatan rangkaian.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            Pertanyaan Umum Seputar Jadwal WHOOSH
          </h2>
          <div className="mt-3 space-y-3">
            {WHOOSH_FAQ.map((faq) => (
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