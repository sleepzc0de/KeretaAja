import type { Metadata } from "next";
import BandaraApp from "@/app/components/BandaraApp";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title:
    "Jadwal KA Bandara Soekarno-Hatta Hari Ini (Basoetta) — GAPEKA 2026",
  description:
    "Cek jadwal lengkap KA Bandara Soekarno-Hatta (Commuter Line Basoetta) GAPEKA 2026 rute Bogor, Depok Baru, Manggarai, Sudirman Baru (BNI City), Duri, Rawa Buaya, Batuceper, dan Bandara Soetta lengkap dengan durasi tempuh dan info balik arah di Duri.",
  keywords: [
    "jadwal ka bandara",
    "jadwal ka bandara soekarno hatta",
    "jadwal kereta bandara hari ini",
    "commuter line basoetta",
    "jadwal ka bandara manggarai",
    "jadwal ka bandara bni city",
    "jadwal ka bandara bogor",
    "jadwal ka bandara duri",
    "jadwal ka bandara batuceper",
    "ka bandara gapeka 2026",
  ],
  alternates: {
    canonical: "/bandara",
  },
  openGraph: {
    title: "Jadwal KA Bandara Soekarno-Hatta (Basoetta) GAPEKA 2026",
    description:
      "Jadwal lengkap 70 perjalanan terusan KA Bandara Soekarno-Hatta dari Bogor, Manggarai, BNI City, Duri, dan Batuceper.",
    url: `${siteUrl}/bandara`,
    siteName: SITE_NAME,
    locale: "id_ID",
    type: "website",
  },
};

const BANDARA_FAQ = [
  {
    question:
      "Apakah penumpang KA Bandara harus turun saat kereta ganti nomor di Stasiun Duri?",
    answer:
      "Tidak perlu turun. Di Stasiun Duri kereta hanya berhenti sekitar 3 menit untuk proses berbalik arah (perubahan nomor KA ganjil ke genap atau sebaliknya). Penumpang tetap duduk di dalam rangkaian EA203 yang sama sampai stasiun tujuan.",
  },
  {
    question: "Apakah ada KA Bandara langsung dari dan ke Stasiun Bogor?",
    answer:
      "Ada. Pada GAPEKA 2026 terdapat 3 perjalanan langsung Bogor–Depok Baru–Bandara Soetta (berangkat Bogor pukul 04.52, 09.00, dan 20.00 WIB) serta 3 perjalanan balik dari Bandara Soetta langsung ke Depok Baru dan Bogor (berangkat Bandara pukul 06.57, 17.57, dan 19.57 WIB).",
  },
  {
    question: "Berapa lama waktu tempuh KA Bandara ke Soekarno-Hatta?",
    answer:
      "Dari Stasiun Manggarai sekitar 46 menit, dari Sudirman Baru (BNI City) sekitar 39 menit, dari Duri sekitar 28 menit, dari Rawa Buaya sekitar 18 menit, dan dari Batuceper sekitar 11 menit.",
  },
  {
    question:
      "Apakah jadwal KA Bandara hari kerja dan akhir pekan berbeda?",
    answer:
      "Sebagian besar jadwal beroperasi setiap hari tiap 30 menit, namun ada 6 perjalanan fakultatif (berakhiran huruf F: KA 805F/806F, 807F/808F, 925F/926F, 927F/928F, 933F/934F, dan 935F/936F) yang hanya jalan hari kerja dan batal saat Sabtu, Minggu, atau hari libur.",
  },
] as const;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Jadwal KA Bandara Soekarno-Hatta (Basoetta)",
      url: `${siteUrl}/bandara`,
      applicationCategory: "TravelApplication",
      operatingSystem: "Any",
      inLanguage: "id-ID",
      isAccessibleForFree: true,
      description:
        "Jadwal Commuter Line Basoetta / KA Bandara Soekarno-Hatta GAPEKA 2026 meliputi Stasiun Bogor, Depok Baru, Manggarai, Sudirman Baru (BNI City), Duri, Rawa Buaya, Batuceper, dan Bandara Soekarno-Hatta.",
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
          name: "Jadwal KA Bandara Soekarno-Hatta",
          item: `${siteUrl}/bandara`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: BANDARA_FAQ.map((item) => ({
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

export default function BandaraPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <BandaraApp />

      {/* Konten Semantik Statis untuk SEO */}
      <section
        aria-label="Informasi Stasiun dan FAQ KA Bandara Soekarno-Hatta"
        className="mx-auto max-w-5xl space-y-6 px-4 pb-12 sm:px-6"
      >
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            Daftar 8 Stasiun Layanan KA Bandara Soekarno-Hatta (GAPEKA 2026)
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Commuter Line Basoetta menggunakan rangkaian KRL khusus seri{" "}
            <strong className="text-[var(--text-primary)]">
              EA203 (6 kereta)
            </strong>{" "}
            yang melayani pemberhentian di stasiun berikut:
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
            <li>
              <strong className="text-[var(--text-primary)]">
                BST – Bandara Soekarno-Hatta:
              </strong>{" "}
              Terhubung Skytrain (Kalayang) ke Terminal 1, 2, dan 3.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                BPR – Batuceper &amp; RW – Rawa Buaya:
              </strong>{" "}
              Akses cepat penumpang dari Tangerang dan Jakarta Barat.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                DU – Duri:
              </strong>{" "}
              Titik balik arah rangkaian (transit 3 menit di dalam kereta) &amp;
              terhubung Lin Tangerang/Cikarang.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                SUDB – Sudirman Baru (BNI City):
              </strong>{" "}
              Akses pusat bisnis Sudirman, MRT Dukuh Atas, dan LRT Jabodebek.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                MRI – Manggarai:
              </strong>{" "}
              Stasiun sentral transit Lin Bogor dan Lin Cikarang.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                DPB – Depok Baru &amp; BOO – Bogor:
              </strong>{" "}
              Dilayani 3 perjalanan langsung ke Bandara &amp; 3 perjalanan
              langsung kembali setiap hari.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            Pertanyaan Umum KA Bandara Soekarno-Hatta
          </h2>
          <div className="mt-3 space-y-3">
            {BANDARA_FAQ.map((faq) => (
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