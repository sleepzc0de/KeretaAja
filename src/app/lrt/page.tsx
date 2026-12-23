import type { Metadata } from "next";
import Link from "next/link";
import LrtRouteFinder from "../../components/LrtRouteFinder";
import {
  LRT_HOLIDAY_TRIPS,
  LRT_STATIONS,
  LRT_WEEKDAY_TRIPS,
} from "../../lib/lrt-schedules";

export const metadata: Metadata = {
  title: "Jadwal & Rute LRT Jabodebek | Hari Biasa, Hari Libur & Info Transit",
  description:
    "Cek jadwal LRT Jabodebek Lin Bekasi dan Lin Cibubur untuk hari biasa maupun hari libur, lengkap dengan panduan otomatis transit di Stasiun Cawang.",
};

const BEKASI_BRANCH_STATIONS = LRT_STATIONS.filter(
  (st) => st.branch === "BEKASI"
);
const CIBUBUR_BRANCH_STATIONS = LRT_STATIONS.filter(
  (st) => st.branch === "CIBUBUR"
);
const SHARED_STATIONS = LRT_STATIONS.filter((st) => st.branch === "SHARED");

export default function LrtPage() {
  return (
    <main className="min-h-screen bg-slate-50 pb-16 text-slate-900">
      {/* Header / Hero */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 border border-rose-200">
              LRT Jabodebek • Lin Bekasi &amp; Lin Cibubur
            </span>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-600 transition hover:text-slate-900"
            >
              &larr; Kembali ke Beranda
            </Link>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Jadwal &amp; Panduan Transit LRT Jabodebek
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Cari jadwal keberangkatan hari biasa maupun hari libur. Jika stasiun
            asal dan tujuan berada di cabang berbeda, sistem otomatis menampilkan
            panduan transit di{" "}
            <strong className="text-slate-900">Stasiun Cawang (CWG)</strong>{" "}
            beserta rekomendasi kereta sambungan dan kereta cadangan.
          </p>

          {/* Ringkasan Operasional */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-medium text-slate-500">
                Total Stasiun Aktif
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {LRT_STATIONS.length} Stasiun
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {BEKASI_BRANCH_STATIONS.length} Bekasi •{" "}
                {CIBUBUR_BRANCH_STATIONS.length} Cibubur •{" "}
                {SHARED_STATIONS.length} Jalur Bersama
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-medium text-slate-500">
                Jadwal Hari Biasa
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {LRT_WEEKDAY_TRIPS.length} Perjalanan
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Operasional 05:12 – 23:50 WIB
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-medium text-slate-500">
                Jadwal Hari Libur
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {LRT_HOLIDAY_TRIPS.length} Perjalanan
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Operasional 05:25 – 23:28 WIB
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Komponen Pencarian Rute & Transit */}
      <div className="mx-auto mt-6 max-w-4xl">
        <LrtRouteFinder />
      </div>

      {/* Referensi Jaringan & Aturan Transit */}
      <section className="mx-auto mt-8 max-w-4xl px-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Peta Jalur &amp; Titik Transit LRT Jabodebek
              </h2>
              <p className="text-xs text-slate-500">
                Semua perpindahan antara Cabang Bekasi dan Cabang Cibubur
                dilakukan di Stasiun Cawang (CWG).
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              Stasiun Transit: Cawang (CWG)
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Cabang Bekasi */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                Cabang Lin Bekasi
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                {BEKASI_BRANCH_STATIONS.map((st) => (
                  <li key={st.code} className="flex items-start justify-between gap-2">
                    <span className="font-medium text-slate-900">
                      {st.name}
                      {st.alias ? (
                        <span className="block text-[11px] font-normal text-slate-500">
                          {st.alias}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-emerald-700">
                      {st.code}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Cabang Cibubur */}
            <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-sky-800">
                Cabang Lin Cibubur
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                {CIBUBUR_BRANCH_STATIONS.map((st) => (
                  <li key={st.code} className="flex items-start justify-between gap-2">
                    <span className="font-medium text-slate-900">
                      {st.name}
                      {st.alias ? (
                        <span className="block text-[11px] font-normal text-slate-500">
                          {st.alias}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-sky-700">
                      {st.code}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Jalur Bersama */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Jalur Bersama (CWG – DKAL)
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                {SHARED_STATIONS.map((st) => (
                  <li key={st.code} className="flex items-start justify-between gap-2">
                    <span
                      className={`font-medium ${
                        st.code === "CWG"
                          ? "text-amber-900 font-bold"
                          : "text-slate-900"
                      }`}
                    >
                      {st.name}
                      {st.code === "CWG" ? " ★" : ""}
                      {st.alias ? (
                        <span className="block text-[11px] font-normal text-slate-500">
                          {st.alias}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={`shrink-0 font-mono text-[11px] font-semibold ${
                        st.code === "CWG" ? "text-amber-700" : "text-slate-600"
                      }`}
                    >
                      {st.code}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Catatan Kaki */}
          <div className="mt-4 rounded-xl bg-slate-100/80 px-4 py-3 text-xs text-slate-600 space-y-1">
            <p>
              <strong className="text-slate-800">Aturan Transit:</strong> Penumpang
              lintas cabang cukup berpindah peron di{" "}
              <strong>Stasiun Cawang (CWG)</strong> melalui lantai concourse tanpa
              perlu tap out.
            </p>
            <p>
              <strong className="text-slate-800">Catatan Jadwal:</strong> Waktu
              berhenti di stasiun perantara serta jam Cawang/tiba pada jadwal Hari
              Libur yang bertanda <code>~</code> merupakan hasil estimasi
              interpolasi.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}