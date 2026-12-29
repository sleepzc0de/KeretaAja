import type { Metadata } from "next";
import Link from "next/link";
import TrainFareExplorer from "../../components/TrainFareExplorer";
import {
  ALL_TRAIN_FARE_ROUTES,
  TRAIN_MODE_FARE_SUMMARIES,
} from "../../lib/train-fares";

export const metadata: Metadata = {
  title:
    "Informasi Tarif Kereta Terbaru | KRL, LRT Jabodebek, Whoosh & KA Bandara",
  description:
    "Cek rincian tarif terbaru KRL Commuter Line Jabodetabek, LRT Jabodebek, Kereta Cepat Whoosh, dan KA Bandara Soekarno-Hatta beserta kalkulator ongkos otomatis.",
};

export default function TarifPage() {
  return (
    <main className="min-h-screen bg-slate-50 pb-16 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
              Pembaruan Tarif • Desember 2026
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
            Informasi Tarif Kereta Lintas Moda
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Panduan lengkap biaya perjalanan untuk{" "}
            <strong className="text-slate-900">KRL Jabodetabek</strong>,{" "}
            <strong className="text-slate-900">LRT Jabodebek</strong>,{" "}
            <strong className="text-slate-900">Kereta Cepat Whoosh</strong>, dan{" "}
            <strong className="text-slate-900">KA Bandara Soekarno-Hatta</strong>
            , termasuk kalkulator estimasi ongkos otomatis dan tarif promo rute
            perpanjangan terbaru.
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
                KRL, LRT, Whoosh, Basoetta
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
                Termasuk rute baru Bogor/Depok
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-medium text-slate-500">
                Tarif Komuter Mulai
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                Rp3.000
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                KRL 25 km pertama
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-medium text-slate-500">
                LRT Akhir Pekan
              </div>
              <div className="mt-1 text-xl font-bold text-emerald-700">
                Maks. Rp10.000
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Berlaku juga saat Non-Sibuk
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Konten Utama Interaktif */}
      <div className="mx-auto mt-6 max-w-5xl px-4">
        <TrainFareExplorer />

        {/* Catatan Penting & Disclaimer */}
        <footer className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600 shadow-sm space-y-1.5">
          <h2 className="text-sm font-bold text-slate-900">
            Catatan Operasional &amp; Pembayaran
          </h2>
          <p>
            &bull; <strong className="text-slate-800">Tarif Dinamis Whoosh:</strong>{" "}
            Harga kelas Ekonomi Premium dapat berubah sewaktu-waktu tergantung
            jam keberangkatan, hari biasa/libur, dan ketersediaan kursi di
            aplikasi resmi KCIC atau Access by KAI.
          </p>
          <p>
            &bull;{" "}
            <strong className="text-slate-800">Promo KA Bandara Bogor &amp; Depok Baru:</strong>{" "}
            Tarif promo Rp85.000 berlaku dengan kuota terbatas hingga awal
            Januari 2027 sebelum menyesuaikan ke tarif normal (Rp110.000 Depok
            Baru / Rp130.000 Bogor).
          </p>
          <p>
            &bull; <strong className="text-slate-800">Transit LRT Jabodebek:</strong>{" "}
            Perpindahan antara Lin Bekasi dan Lin Cibubur di{" "}
            <strong>Stasiun Cawang (CWG)</strong> tidak memerlukan tap out
            sehingga biaya tetap dihitung satu perjalanan menerus.
          </p>
        </footer>
      </div>
    </main>
  );
}