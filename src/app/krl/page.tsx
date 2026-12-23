import type { Metadata } from "next";
import KrlApp from "@/app/components/KrlApp";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Jadwal KRL Commuter Line Hari Ini — 5 Lin Jabodetabek (GAPEKA 2026)",
  description:
    "Cari jadwal KRL Commuter Line hari ini untuk Lin Cikarang, Bogor, Rangkasbitung, Tangerang, dan Tanjung Priok. Lengkap dengan jam keberangkatan WIB, rekomendasi waktu berangkat, panduan transit Manggarai & Tanah Abang, serta info live penumpang.",
  alternates: {
    canonical: "/krl",
  },
  openGraph: {
    title: "Jadwal KRL Commuter Line Hari Ini (GAPEKA 2026)",
    description:
      "Cek jadwal KRL Jabodetabek 5 lin lengkap dengan panduan transit, filter hari kerja/libur, dan komentar live per nomor KA.",
    url: `${siteUrl}/krl`,
    siteName: SITE_NAME,
    locale: "id_ID",
    type: "website",
  },
};

const FAQ_ITEMS = [
  {
    question: "Apakah jadwal KRL hari kerja dan hari libur berbeda?",
    answer:
      "Sebagian besar KRL reguler berjalan setiap hari di jam yang sama, namun beberapa perjalanan tambahan jam sibuk hanya beroperasi pada hari kerja (Senin–Jumat) dan batal saat Sabtu, Minggu, atau hari libur nasional. Gunakan filter Kerja/Libur di atas untuk menyesuaikan jadwal.",
  },
  {
    question: "Jadwal KRL di aplikasi ini mengacu pada GAPEKA tahun berapa?",
    answer:
      "Seluruh 1.168 perjalanan pada 5 koridor KRL Jabodetabek mengacu pada GAPEKA 2026 (KP-DJKA 116 Tahun 2026) dalam zona Waktu Indonesia Barat (WIB).",
  },
  {
    question: "Di mana stasiun transit utama KRL Commuter Line Jabodetabek?",
    answer:
      "Stasiun transit utama meliputi Stasiun Manggarai (Lin Bogor & Cikarang), Tanah Abang (Lin Cikarang & Rangkasbitung), Duri (Lin Cikarang & Tangerang), Kampung Bandan dan Jakarta Kota (Lin Bogor, Cikarang & Tanjung Priok).",
  },
  {
    question: "Bagaimana cara melihat kondisi kepadatan atau gangguan KRL secara live?",
    answer:
      "Pilih stasiun keberangkatan Anda, lalu klik tombol Komen pada kartu nomor KA yang ingin dinaiki untuk membaca atau membagikan info kondisi kereta secara real-time dari sesama penumpang.",
  },
] as const;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Jadwal KRL Commuter Line Jabodetabek",
      url: `${siteUrl}/krl`,
      applicationCategory: "TravelApplication",
      operatingSystem: "Any",
      inLanguage: "id-ID",
      isAccessibleForFree: true,
      description:
        "Aplikasi web ringan untuk mengecek jadwal KRL Commuter Line Jabodetabek GAPEKA 2026 meliputi Lin Cikarang, Bogor, Rangkasbitung, Tangerang, dan Tanjung Priok.",
      areaServed: {
        "@type": "AdministrativeArea",
        name: "Jabodetabek, Indonesia",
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
          name: "Jadwal KRL Commuter Line",
          item: `${siteUrl}/krl`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ_ITEMS.map((item) => ({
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

export default function KrlPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <KrlApp />

      {/* Konten Informasi Statis (Server-Rendered, 0 Query DB) untuk SEO */}
      <section
        aria-label="Informasi Jalur dan FAQ KRL Commuter Line"
        className="mx-auto max-w-5xl space-y-6 px-4 pb-12 sm:px-6"
      >
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            Cakupan 5 Koridor KRL Commuter Line Jabodetabek (GAPEKA 2026)
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Cek jadwal keberangkatan kereta api komuter terbaru secara cepat
            berdasarkan stasiun asal, stasiun tujuan, maupun filter jam akan
            datang:
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
            <li>
              <strong className="text-[var(--text-primary)]">
                Lin Cikarang (Lingkar):
              </strong>{" "}
              Cikarang, Bekasi, Jatinegara, Manggarai, Sudirman, Tanah Abang,
              Duri, Angke, Kampung Bandan.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">Lin Bogor:</strong>{" "}
              Bogor, Nambo, Citayam, Depok, Pasar Minggu, Manggarai, Gondangdia,
              Juanda, Jakarta Kota.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Lin Rangkasbitung:
              </strong>{" "}
              Rangkasbitung, Tigaraksa, Parung Panjang, Serpong, Jurangmangu,
              Kebayoran, Palmerah, Tanah Abang.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Lin Tangerang:
              </strong>{" "}
              Tangerang, Batu Ceper, Poris, Rawa Buaya, Pesing, Grogol, Duri.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Lin Tanjung Priok:
              </strong>{" "}
              Jakarta Kota, Kampung Bandan, Ancol, Tanjung Priok.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
            Pertanyaan Umum Seputar Jadwal KRL
          </h2>
          <div className="mt-3 space-y-3">
            {FAQ_ITEMS.map((faq) => (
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