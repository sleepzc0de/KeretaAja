"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  LRT_STATIONS,
  LRT_STATION_MAP,
  type LrtStationCode,
} from "../lib/lrt-schedules";
import {
  ALL_TRAIN_FARE_ROUTES,
  KRL_FARE_RULES,
  LRT_FARE_RULES,
  TRAIN_MODE_FARE_SUMMARIES,
  calculateKrlFare,
  estimateLrtFare,
  formatRupiah,
  type TrainFareRouteItem,
  type TrainModeCode,
} from "../lib/train-fares";

type ModeFilter = "ALL" | TrainModeCode;
type SortOption = "DEFAULT" | "CHEAPEST" | "MOST_EXPENSIVE";
type LrtPeriodChoice = "PEAK" | "OFF_PEAK" | "HOLIDAY";

const MODE_LABELS: Record<ModeFilter, string> = {
  ALL: "Semua Moda",
  KRL: "KRL Jabodetabek",
  LRT: "LRT Jabodebek",
  WHOOSH: "Whoosh",
  KA_BANDARA: "KA Bandara",
};

const MODE_BADGE_STYLES: Record<TrainModeCode, string> = {
  KRL: "bg-red-100 text-red-800 border-red-200",
  LRT: "bg-emerald-100 text-emerald-800 border-emerald-200",
  WHOOSH: "bg-indigo-100 text-indigo-800 border-indigo-200",
  KA_BANDARA: "bg-sky-100 text-sky-800 border-sky-200",
};

const PRICING_BADGE: Record<
  TrainFareRouteItem["pricingType"],
  { label: string; className: string }
> = {
  PROGRESSIVE: {
    label: "Progresif",
    className: "bg-slate-100 text-slate-700",
  },
  DYNAMIC: {
    label: "Dinamis",
    className: "bg-violet-100 text-violet-800",
  },
  FIXED: {
    label: "Tarif Tetap",
    className: "bg-blue-100 text-blue-800",
  },
  PROMO: {
    label: "Promo",
    className: "bg-amber-100 text-amber-900",
  },
};

const KRL_PRESETS = [
  { label: "≤ 25 km (Bekasi – Tanah Abang)", km: 23.5 },
  { label: "26,6 km (Bekasi – Jakarta Kota)", km: 26.6 },
  { label: "62,4 km (Bogor – Bekasi)", km: 62.4 },
  { label: "72,8 km (Tanah Abang – Rangkasbitung)", km: 72.8 },
] as const;

function formatFareRange(minFare: number, maxFare: number): string {
  if (minFare === maxFare) return formatRupiah(minFare);
  return `${formatRupiah(minFare)} – ${formatRupiah(maxFare)}`;
}

export default function TrainFareExplorer() {
  // State Filter & Tabel
  const [selectedMode, setSelectedMode] = useState<ModeFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("DEFAULT");

  // State Kalkulator KRL
  const [krlDistanceKm, setKrlDistanceKm] = useState<number>(25);

  // State Kalkulator LRT
  const [lrtOrigin, setLrtOrigin] = useState<LrtStationCode>("DKAL");
  const [lrtDest, setLrtDest] = useState<LrtStationCode>("HAL");
  const [lrtPeriod, setLrtPeriod] = useState<LrtPeriodChoice>("PEAK");

  const groupedLrtStations = useMemo(
    () => ({
      bekasi: LRT_STATIONS.filter((s) => s.branch === "BEKASI"),
      cibubur: LRT_STATIONS.filter((s) => s.branch === "CIBUBUR"),
      shared: LRT_STATIONS.filter((s) => s.branch === "SHARED"),
    }),
    []
  );

  // Kalkulasi KRL
  const krlFare = useMemo(
    () => calculateKrlFare(krlDistanceKm),
    [krlDistanceKm]
  );

  const krlExtraSteps =
    krlDistanceKm > KRL_FARE_RULES.baseDistanceKm
      ? Math.ceil(
          (krlDistanceKm - KRL_FARE_RULES.baseDistanceKm) /
            KRL_FARE_RULES.stepDistanceKm
        )
      : 0;

  // Kalkulasi LRT
  const lrtFare = useMemo(() => {
    if (lrtPeriod === "HOLIDAY") {
      return estimateLrtFare(lrtOrigin, lrtDest, "HOLIDAY");
    }
    const sampleTime = lrtPeriod === "PEAK" ? "07:30" : "12:00";
    return estimateLrtFare(lrtOrigin, lrtDest, "WEEKDAY", sampleTime);
  }, [lrtOrigin, lrtDest, lrtPeriod]);

  // Filter ringkasan moda
  const filteredSummaries = useMemo(() => {
    if (selectedMode === "ALL") return TRAIN_MODE_FARE_SUMMARIES;
    return TRAIN_MODE_FARE_SUMMARIES.filter((item) => item.mode === selectedMode);
  }, [selectedMode]);

  // Filter & urutkan daftar rute
  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = ALL_TRAIN_FARE_ROUTES.filter((item) => {
      if (selectedMode !== "ALL" && item.mode !== selectedMode) return false;
      if (!q) return true;
      return (
        item.routeName.toLowerCase().includes(q) ||
        item.serviceClass.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        MODE_LABELS[item.mode].toLowerCase().includes(q)
      );
    });

    if (sortBy === "CHEAPEST") {
      return [...list].sort((a, b) => a.minFare - b.minFare);
    }
    if (sortBy === "MOST_EXPENSIVE") {
      return [...list].sort((a, b) => b.maxFare - a.maxFare);
    }
    return list;
  }, [selectedMode, searchQuery, sortBy]);

  const handleSwapLrt = () => {
    setLrtOrigin(lrtDest);
    setLrtDest(lrtOrigin);
  };

  return (
    <div className="space-y-8">
      {/* BAGIAN 1: KALKULATOR TARIF KRL & LRT */}
      <section aria-labelledby="kalkulator-tarif-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="kalkulator-tarif-heading"
              className="text-lg font-bold text-slate-900"
            >
              Kalkulator Estimasi Tarif KRL &amp; LRT Jabodebek
            </h2>
            <p className="text-xs text-slate-500">
              Hitung perkiraan biaya perjalanan komuter berdasarkan jarak tempuh
              dan waktu operasional.
            </p>
          </div>
          <Link
            href="/lrt"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Cek Jadwal &amp; Transit LRT &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Kalkulator KRL */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                  KRL Commuter Line
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Maks. {formatRupiah(KRL_FARE_RULES.maxFare)}
                </span>
              </div>

              <h3 className="mt-2.5 text-base font-bold text-slate-900">
                Kalkulator Tarif KRL (Per Jarak)
              </h3>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <label htmlFor="krl-distance-range">Jarak Tempuh</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="krl-distance-number"
                      type="number"
                      min={1}
                      max={125}
                      step={0.5}
                      value={krlDistanceKm}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          setKrlDistanceKm(Math.min(125, Math.max(1, val)));
                        }
                      }}
                      className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-right text-xs font-bold text-slate-900"
                    />
                    <span>km</span>
                  </div>
                </div>

                <input
                  id="krl-distance-range"
                  type="range"
                  min={1}
                  max={125}
                  step={1}
                  value={Math.round(krlDistanceKm)}
                  onChange={(e) => setKrlDistanceKm(Number(e.target.value))}
                  className="mt-2.5 w-full accent-red-600"
                />

                <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                  <span>1 km</span>
                  <span>25 km</span>
                  <span>65 km</span>
                  <span>125 km</span>
                </div>
              </div>

              {/* Preset Rute KRL */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {KRL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setKrlDistanceKm(preset.km)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      krlDistanceKm === preset.km
                        ? "border-red-300 bg-red-50 text-red-900"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Hasil KRL */}
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50/70 p-4">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-red-800">
                    Estimasi Tarif KRL
                  </div>
                  <div className="mt-0.5 text-2xl font-extrabold text-red-950">
                    {formatRupiah(krlFare)}
                  </div>
                </div>
                <span className="text-right text-[11px] text-red-900/80">
                  {krlExtraSteps === 0
                    ? "Masuk 25 km pertama"
                    : `25 km awal + ${krlExtraSteps}×10 km`}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-red-900/80">
                Skema: {formatRupiah(KRL_FARE_RULES.baseFareFirst25Km)} (25 km
                pertama) + {formatRupiah(KRL_FARE_RULES.perAdditional10Km)} / 10
                km berikutnya.
              </p>
            </div>
          </div>

          {/* Kalkulator LRT Jabodebek */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  LRT Jabodebek
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Peak maks. {formatRupiah(LRT_FARE_RULES.peakCap)} • Off-Peak{" "}
                  {formatRupiah(LRT_FARE_RULES.offPeakCap)}
                </span>
              </div>

              <h3 className="mt-2.5 text-base font-bold text-slate-900">
                Kalkulator Tarif LRT (Antarstasiun)
              </h3>

              {/* Pilihan Stasiun LRT */}
              <div className="mt-3 grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_auto_1fr]">
                <div>
                  <label
                    htmlFor="calc-lrt-origin"
                    className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Stasiun Asal
                  </label>
                  <select
                    id="calc-lrt-origin"
                    value={lrtOrigin}
                    onChange={(e) =>
                      setLrtOrigin(e.target.value as LrtStationCode)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
                  >
                    <optgroup label="Cabang Bekasi">
                      {groupedLrtStations.bekasi.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Cabang Cibubur">
                      {groupedLrtStations.cibubur.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Jalur Bersama">
                      {groupedLrtStations.shared.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSwapLrt}
                  title="Tukar stasiun"
                  className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  ⇄
                </button>

                <div>
                  <label
                    htmlFor="calc-lrt-dest"
                    className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Stasiun Tujuan
                  </label>
                  <select
                    id="calc-lrt-dest"
                    value={lrtDest}
                    onChange={(e) =>
                      setLrtDest(e.target.value as LrtStationCode)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
                  >
                    <optgroup label="Cabang Bekasi">
                      {groupedLrtStations.bekasi.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Cabang Cibubur">
                      {groupedLrtStations.cibubur.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Jalur Bersama">
                      {groupedLrtStations.shared.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              </div>

              {/* Pilihan Periode Waktu LRT */}
              <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    { id: "PEAK", label: "Jam Sibuk" },
                    { id: "OFF_PEAK", label: "Non-Sibuk" },
                    { id: "HOLIDAY", label: "Hari Libur" },
                  ] as const
                ).map((period) => (
                  <button
                    key={period.id}
                    type="button"
                    onClick={() => setLrtPeriod(period.id)}
                    className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                      lrtPeriod === period.id
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {period.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Hasil LRT */}
            <div
              className={`mt-5 rounded-xl border p-4 ${
                lrtOrigin === lrtDest
                  ? "border-slate-200 bg-slate-50"
                  : lrtPeriod === "PEAK"
                    ? "border-rose-200 bg-rose-50/70"
                    : "border-emerald-200 bg-emerald-50/70"
              }`}
            >
              {lrtOrigin === lrtDest ? (
                <p className="text-xs font-medium text-slate-600">
                  {lrtFare.note}
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-700">
                        {LRT_STATION_MAP[lrtOrigin].name} &rarr;{" "}
                        {LRT_STATION_MAP[lrtDest].name} ({lrtFare.periodLabel})
                      </div>
                      <div className="mt-0.5 text-2xl font-extrabold text-slate-950">
                        {formatRupiah(lrtFare.appliedFare)}
                      </div>
                    </div>
                    <div className="text-right text-[11px] text-slate-600">
                      <div>Estimasi jarak ~{lrtFare.distanceKm} km</div>
                      {lrtFare.isCapped && (
                        <span className="font-semibold text-emerald-700">
                          Terkena batas tarif maks.
                        </span>
                      )}
                    </div>
                  </div>

                  {lrtFare.requiresTransit && (
                    <div className="mt-2 rounded-lg bg-amber-100 px-2.5 py-1.5 text-[11px] font-semibold text-amber-950">
                      Wajib transit di Stasiun Cawang (CWG) — tidak perlu tap
                      out, tetap dihitung 1 tarif.
                    </div>
                  )}

                  <p className="mt-2 text-[11px] text-slate-600">
                    {lrtFare.note}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* BAGIAN 2: FILTER MODA & RINGKASAN SKEMA TARIF */}
      <section aria-labelledby="daftar-tarif-moda-heading" className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="daftar-tarif-moda-heading"
                className="text-lg font-bold text-slate-900"
              >
                Perbandingan Tarif Semua Moda Kereta
              </h2>
              <p className="text-xs text-slate-500">
                Filter berdasarkan moda, cari nama stasiun/rute, atau urutkan
                berdasarkan tarif.
              </p>
            </div>
          </div>

          {/* Filter Tab Moda */}
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              ["ALL", "KRL", "LRT", "WHOOSH", "KA_BANDARA"] as readonly ModeFilter[]
            ).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSelectedMode(mode)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedMode === mode
                    ? "bg-slate-900 text-white shadow-sm"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {MODE_LABELS[mode]}
              </button>
            ))}
          </div>

          {/* Pencarian & Pengurutan */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari rute, stasiun, atau catatan (mis. Halim, Bogor, promo, Business)..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Urutkan tarif"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800"
            >
              <option value="DEFAULT">Urutan Default (Per Moda)</option>
              <option value="CHEAPEST">Tarif Termurah</option>
              <option value="MOST_EXPENSIVE">Tarif Termahal</option>
            </select>
          </div>
        </div>

        {/* Kartu Ringkasan Skema per Moda */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredSummaries.map((summary) => (
            <div
              key={summary.mode}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${MODE_BADGE_STYLES[summary.mode]}`}
                  >
                    {MODE_LABELS[summary.mode]}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-slate-900">
                    {summary.name}
                  </h3>
                  <p className="text-xs text-slate-500">{summary.schemeLabel}</p>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-medium text-slate-500">
                    Rentang Tarif
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {formatFareRange(summary.minFare, summary.maxFare)}
                  </div>
                </div>
              </div>

              <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-700">
                {summary.highlights.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>

              <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                <span className="text-[11px] font-semibold text-slate-500">
                  Pembayaran:
                </span>
                {summary.paymentMethods.map((method) => (
                  <span
                    key={method}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                  >
                    {method}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Tabel Rincian Rute & Tarif */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-bold text-slate-900">
              Rincian Rute &amp; Tarif ({filteredRoutes.length} relasi)
            </h3>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Reset Pencarian
              </button>
            )}
          </div>

          {filteredRoutes.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Tidak ada rute yang cocok dengan kata kunci &ldquo;{searchQuery}
                &rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedMode("ALL");
                  setSearchQuery("");
                }}
                className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Tampilkan Semua Moda
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-3">Moda</th>
                    <th className="px-4 py-3">Relasi / Rute</th>
                    <th className="px-4 py-3">Kelas &amp; Skema</th>
                    <th className="px-4 py-3 text-right">Tarif</th>
                    <th className="px-4 py-3">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRoutes.map((route) => {
                    const pricing = PRICING_BADGE[route.pricingType];
                    return (
                      <tr
                        key={route.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 align-top">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${MODE_BADGE_STYLES[route.mode]}`}
                          >
                            {MODE_LABELS[route.mode]}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 align-top font-semibold text-slate-900">
                          {route.routeName}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 align-top">
                          <div className="font-medium text-slate-800">
                            {route.serviceClass}
                          </div>
                          <span
                            className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold ${pricing.className}`}
                          >
                            {pricing.label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right align-top font-bold text-slate-900">
                          {formatFareRange(route.minFare, route.maxFare)}
                        </td>
                        <td className="max-w-xs px-4 py-3.5 align-top text-slate-600">
                          {route.notes}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}