import type { Metadata } from "next";
import LrtApp from "@/app/components/LrtApp";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title:
    "Jadwal LRT Jabodebek Hari Ini (PP 2 Arah) — Lin Bekasi & Lin Cibubur",
  description:
    "Cek jadwal lengkap LRT Jabodebek PP 2 arah (431 KA Hari Biasa): Lin Bekasi (Jati Mulya ⇄ Halim ⇄ Cawang ⇄ Dukuh Atas) dan Lin Cibubur (Harjamukti ⇄ TMII ⇄ Cawang ⇄ Dukuh Atas) pukul 05.12 – 23.50 WIB.",
  keywords: [
    "jadwal lrt jabodebek",
    "jadwal lrt bekasi dukuh atas",
    "jadwal lrt dukuh atas jati mulya",
    "jadwal lrt cibubur dukuh atas",
    "jadwal lrt dukuh atas harjamukti",
    "jadwal lrt cawang dukuh atas",
    "jadwal lrt dukuh atas halim whoosh",
    "jadwal lrt jabodebek hari ini",
  ],
  alternates: {
    canonical: "/lrt",
  },
  openGraph: {
    title: "Jadwal LRT Jabodebek Hari Ini — PP 2 Arah (Lin Bekasi & Lin Cibubur)",
    description:
      "431 perjalanan PP Hari Biasa LRT Jabodebek (05.12 – 23.50 WIB) arah Dukuh Atas BNI dan arah Jati Mulya / Harjamukti.",
    url: `${siteUrl}/lrt`,
    siteName: SITE_NAME,
    locale: "id_ID",
    type: "website",
  },
};

const LRT_FAQ = [
  {
    question: "Berapa lama waktu tempuh LRT Jabodebek?",
    answer:
      "Rute Jati Mulya ⇄ Dukuh Atas BNI (Lin Bekasi) memakan waktu sekitar 49 menit, sedangkan Harjamukti ⇄ Dukuh Atas BNI (Lin Cibubur) sekitar 47–48 menit. Dari titik transit Cawang ke Dukuh Atas BNI sekitar 22 menit.",
  },
  {
    question: "Di mana titik pertemuan antara LRT Lin Bekasi dan Lin Cibubur?",
    answer:
      "Kedua lin bertemu di Stasiun Cawang (CWG). Mulai dari Cawang menuju Ciliwung, Cikoko, Pancoran, Kuningan, Rasuna Said, Setiabudi, hingga Dukuh Atas BNI dilayani secara bersama oleh kedua lin.",
  },
  {
    question: "Stasiun LRT mana yang terhubung dengan Kereta Cepat WHOOSH dan KRL?",
    answer:
      "Stasiun Halim (HAL) pada Lin Bekasi terhubung langsung dengan Stasiun KCIC Kereta Cepat WHOOSH. Stasiun Cikoko (CKK) terintegrasi dengan Stasiun KRL Cawang, dan Stasiun Dukuh Atas BNI (DKAL) terhubung dengan KRL Sudirman, MRT Dukuh Atas, serta KA Bandara BNI City.",
  },
  {
    question: "Apa arti kode nomor KA LRT40–53 dan LRT60–73?",
    answer:
      "Berdasarkan GAPEKA, nomor KA LRT40–53 adalah dinasan Lin Cibubur (Harjamukti ⇄ Dukuh Atas), sedangkan LRT60–73 adalah dinasan Lin Bekasi (Jati Mulya ⇄ Dukuh Atas). Seluruh perjalanan menggunakan sarana iE203 berformasi 6 kereta.",
  },
] as const;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Jadwal LRT Jabodebek (Lin Bekasi & Lin Cibubur)",
      url: `${siteUrl}/lrt`,
      applicationCategory: "TravelApplication",
      operatingSystem: "Any",
      inLanguage: "id-ID",
      isAccessibleForFree: true,
      description:
        "Jadwal LRT Jabodebek PP 2 arah Lin Bekasi (Jati Mulya ⇄ Dukuh Atas) dan Lin Cibubur (Harjamukti ⇄ Dukuh Atas) meliputi 18 stasiun.",
      areaServed: {
        "@type": "AdministrativeArea",
        name: "Jabodetabek (Jakarta, Depok, Bekasi)",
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
          name: "Jadwal LRT Jabodebek",
          item: `${siteUrl}/lrt`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: LRT_FAQ.map((item) => ({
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

export default function LrtPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <LrtApp />

      {/* Konten Semantik Statis untuk SEO */}
      <section
        aria-label="Informasi Stasiun dan FAQ LRT Jabodebek"
        className="mx-auto max-w-5xl space-y-6 px-4 pb-12 sm:px-6"
      >
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            Daftar 18 Stasiun LRT Jabodebek (Lin Bekasi &amp; Lin Cibubur)
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            LRT Jabodebek beroperasi 2 arah dengan rangkaian otomatis{" "}
            <strong className="text-[var(--text-primary)]">
              iE203 (6 kereta per trainset)
            </strong>{" "}
            melalui dua cabang utama yang bertemu di Stasiun Cawang:
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-3">
            <li>
              <strong className="text-[var(--text-primary)]">
                Lin Bekasi (6 stasiun cabang):
              </strong>{" "}
              Jati Mulya (JTM), Bekasi Barat (BEK), Cikunir 2 (CK2), Cikunir 1
              (CK1), Jatibening Baru (JBA), dan Halim (HAL).
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Lin Cibubur (4 stasiun cabang):
              </strong>{" "}
              Harjamukti (HAR), Ciracas (CRC), Kampung Rambutan (KAM), dan TMII
              (TMI).
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Jalur Bersama (8 stasiun):
              </strong>{" "}
              Cawang (CWG), Ciliwung (CIL), Cikoko (CKK), Pancoran (PAN),
              Kuningan (KUA), Rasuna Said (RAS), Setiabudi (SET), dan Dukuh Atas
              BNI (DKAL).
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            Pertanyaan Umum Seputar LRT Jabodebek
          </h2>
          <div className="mt-3 space-y-3">
            {LRT_FAQ.map((faq) => (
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