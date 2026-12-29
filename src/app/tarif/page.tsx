import type { Metadata } from "next";
import Link from "next/link";
import TrainFareExplorer from "../../components/TrainFareExplorer";
import {
  ALL_TRAIN_FARE_ROUTES,
  TRAIN_MODE_FARE_SUMMARIES,
} from "../../lib/train-fares";

export const metadata: Metadata = {
  title:
    "Kalkulator & Tarif Kereta Terbaru | KRL Jabodetabek, LRT, Whoosh, KA Bandara & KRL Yogyakarta",
  description:
    "Hitung estimasi biaya perjalanan KRL Commuter Line Jabodetabek, LRT Jabodebek, KA Bandara Soekarno-Hatta, Kereta Cepat Whoosh, dan KRL Yogyakarta (Yogyakarta–Palur).",
};

export default function TarifPage() {
  return (
    <main className="min-h-screen bg-slate-50 pb-16 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
              Pembaruan Tarif &amp; Kalkulator • 5 Moda
            </span>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <Link
                href="/lrt"
                className="text-emerald-700 transition hover:text-emerald-900"
              >
                Jadwal &amp; Transit LRT
              </Link>
              <Link
                href="/"
                className="text-slate-600 transition hover:text-slate-900"
              >
                &larr; Kembali ke Beranda
              </Link>
            </div>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Informasi &amp; Estimasi Tarif Kereta Lintas Moda
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Hitung estimasi ongkos langsung untuk{" "}
            <strong className="text-slate-900">KRL Jabodetabek</strong>,{" "}
            <strong className="text-slate-900">LRT Jabodebek</strong>,{" "}
            <strong className="text-slate-900">KA Bandara Soekarno-Hatta</strong>,{" "}
            <strong className="text-slate-900">Kereta Cepat Whoosh</strong>, dan{" "}
            <strong className="text-slate-900">KRL Yogyakarta</strong>.
          </p>

          {/* Statistik Cepat */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-medium text-slate-500">
                Moda Tercakup
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {TRAIN_MODE_FARE_SUMMARIES.length} Moda
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                KRL, LRT, Basoetta, Whoosh, Jogja
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-medium text-slate-500">
                Rute Referensi
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {ALL_TRAIN_FARE_ROUTES.length} Relasi
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Termasuk Jogja–Palur &amp; Bogor/Depok
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-medium text-slate-500">
                KRL Jabodetabek
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                Mulai Rp3.000
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                25 km pertama (+Rp1.000 / 10 km)
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-medium text-slate-500">
                KRL Yogyakarta
              </div>
              <div className="mt-1 text-xl font-bold text-orange-700">
                Flat Rp8.000
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Semua relasi Yogyakarta–Palur
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Konten Utama Interaktif */}
      <div className="mx-auto mt-6 max-w-5xl px-4">
        <TrainFareExplorer />

        {/* Catatan Penting */}
        <footer className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600 shadow-sm space-y-1.5">
          <h2 className="text-sm font-bold text-slate-900">
            Catatan Estimasi &amp; Pembayaran
          </h2>
          <p>
            &bull;{" "}
            <strong className="text-slate-800">KRL Jabodetabek:</strong> Jarak
            rel dihitung dengan pendekatan graf jaringan antarstasiun (sudah
            terkalibrasi pada rute acuan seperti Bekasi–Tanah Abang 23,5 km dan
            Tanah Abang–Rangkasbitung 72,8 km).
          </p>
          <p>
            &bull;{" "}
            <strong className="text-slate-800">KA Bandara Soetta:</strong> Tarif
            promo Bogor &amp; Depok Baru (Rp85.000) bersifat kuota terbatas
            hingga awal Januari 2027. Untuk kombinasi non-bandara yang belum
            tercatat, cek harga pasti di C-Access / Access by KAI.
          </p>
          <p>
            &bull;{" "}
            <strong className="text-slate-800">Kereta Cepat Whoosh:</strong>{" "}
            Harga Ekonomi Premium bersifat dinamis mengikuti jadwal dan musim
            liburan; kelas Business/First pada rute pendek ditampilkan mengacu
            ke plafon rute penuh.
          </p>
          <p>
            &bull;{" "}
            <strong className="text-slate-800">KRL Yogyakarta:</strong> Berlaku
            tarif flat Rp8.000 untuk seluruh 13 stasiun dari Yogyakarta hingga
            Palur (verifikasi kembali jika operator melakukan penyesuaian resmi).
          </p>
        </footer>
      </div>
    </main>
  );
}