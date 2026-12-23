import type { Metadata } from "next";
import LrtApp from "@/app/components/LrtApp";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title:
    "Jadwal LRT Jabodebek Hari Biasa & Libur — Lin Bekasi & Lin Cibubur",
  description:
    "Cek jadwal lengkap LRT Jabodebek Hari Biasa (431 KA PP 2 arah) dan Hari Libur (136 KA arah Dukuh Atas BNI): Lin Bekasi (Jati Mulya ⇄ Dukuh Atas) dan Lin Cibubur (Harjamukti ⇄ Dukuh Atas).",
  keywords: [
    "jadwal lrt jabodebek",
    "jadwal lrt jabodebek hari libur",
    "jadwal lrt bekasi dukuh atas",
    "jadwal lrt dukuh atas jati mulya",
    "jadwal lrt cibubur dukuh atas",
    "jadwal lrt dukuh atas harjamukti",
    "jadwal lrt weekend",
    "jadwal lrt jabodebek hari ini",
  ],
  alternates: {
    canonical: "/lrt",
  },
  openGraph: {
    title: "Jadwal LRT Jabodebek Hari Biasa & Libur (Lin Bekasi & Cibubur)",
    description:
      "431 perjalanan PP Hari Biasa (05.12 – 23.50 WIB) dan 136 perjalanan Hari Libur arah Dukuh Atas BNI (05.25 – 23.05 WIB).",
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
      "Pada Hari Biasa, Jati Mulya ⇄ Dukuh Atas BNI (Lin Bekasi) sekitar 49 menit dan Harjamukti ⇄ Dukuh Atas BNI (Lin Cibubur) sekitar 47–48 menit. Pada Hari Libur, estimasi tempuh ke Dukuh Atas sekitar 52 menit dari Jati Mulya dan 49 menit dari Harjamukti.",
  },
  {
    question: "Apakah jadwal LRT Jabodebek berbeda saat hari libur/akhir pekan?",
    answer:
      "Ya. Jadwal Hari Libur memiliki frekuensi berbeda dengan 136 perjalanan arah Dukuh Atas BNI mulai pukul 05.25 WIB hingga tiba terakhir 23.05 WIB. Aplikasi mendeteksi akhir pekan (Sabtu/Minggu) otomatis dan tetap menyediakan pilihan manual untuk libur nasional.",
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
    question: "Apa arti kode nomor KA LRT40–53, LRT60–73, dan 3xxx/4xxx?",
    answer:
      "Pada Hari Biasa (GAPEKA), LRT40–53 adalah Lin Cibubur dan LRT60–73 adalah Lin Bekasi. Pada jadwal Hari Libur, kode 3xxx (Lin Bekasi) dan 4xxx (Lin Cibubur) beserta loop L1–L18 merupakan nomor rekonstruksi berbasis jam keberangkatan dari lrtjabodebek.kai.id.",
  },
] as const;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Jadwal LRT Jabodebek (Hari Biasa & Hari Libur)",
      url: `${siteUrl}/lrt`,
      applicationCategory: "TravelApplication",
      operatingSystem: "Any",
      inLanguage: "id-ID",
      isAccessibleForFree: true,
      description:
        "Jadwal LRT Jabodebek Lin Bekasi dan Lin Cibubur untuk Hari Biasa (431 KA PP) serta Hari Libur (136 KA arah Dukuh Atas BNI).",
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
            LRT Jabodebek beroperasi dengan rangkaian otomatis{" "}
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