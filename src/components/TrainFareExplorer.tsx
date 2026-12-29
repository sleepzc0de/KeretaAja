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
  KA_BANDARA_STATIONS,
  KA_BANDARA_STATION_MAP,
  KRL_FARE_RULES,
  KRL_JABODETABEK_STATIONS,
  KRL_JABODETABEK_STATION_MAP,
  KRL_JOGJA_FLAT_FARE,
  KRL_JOGJA_STATIONS,
  KRL_JOGJA_STATION_MAP,
  LRT_FARE_RULES,
  TRAIN_MODE_FARE_SUMMARIES,
  WHOOSH_STATIONS,
  WHOOSH_STATION_MAP,
  calculateKrlFare,
  estimateKaBandaraFare,
  estimateKrlJabodetabekFare,
  estimateKrlJogjaFare,
  estimateLrtFare,
  estimateWhooshFare,
  formatFareRange,
  formatRupiah,
  type KaBandaraServiceClass,
  type KaBandaraStationCode,
  type KrlJogjaStationCode,
  type KrlLineGroup,
  type KrlStationCode,
  type TrainFareRouteItem,
  type TrainModeCode,
  type WhooshClass,
  type WhooshSeason,
  type WhooshStationCode,
} from "../lib/train-fares";

type ModeFilter = "ALL" | TrainModeCode;
type SortOption = "DEFAULT" | "CHEAPEST" | "MOST_EXPENSIVE";
type LrtPeriodChoice = "PEAK" | "OFF_PEAK" | "HOLIDAY";

const MODE_LABELS: Record<ModeFilter, string> = {
  ALL: "Semua Moda",
  KRL: "KRL Jabodetabek",
  LRT: "LRT Jabodebek",
  KA_BANDARA: "KA Bandara Soetta",
  WHOOSH: "Whoosh",
  KRL_JOGJA: "KRL Yogyakarta",
};

const MODE_BADGE_STYLES: Record<TrainModeCode, string> = {
  KRL: "bg-red-100 text-red-800 border-red-200",
  LRT: "bg-emerald-100 text-emerald-800 border-emerald-200",
  KA_BANDARA: "bg-sky-100 text-sky-800 border-sky-200",
  WHOOSH: "bg-indigo-100 text-indigo-800 border-indigo-200",
  KRL_JOGJA: "bg-orange-100 text-orange-800 border-orange-200",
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
  FLAT: {
    label: "Tarif Flat",
    className: "bg-orange-100 text-orange-900",
  },
};

const KRL_LINE_LABELS: Record<KrlLineGroup, string> = {
  BOGOR: "Lin Bogor & Nambo",
  CIKARANG: "Lin Cikarang / Lingkar Kota",
  RANGKASBITUNG: "Lin Rangkasbitung",
  TANGERANG: "Lin Tangerang",
  TANJUNG_PRIOK: "Lin Tanjung Priok",
};

const KRL_PRESETS = [
  { label: "Bekasi – Tanah Abang", origin: "BKS", dest: "THB" },
  { label: "Bekasi – Jakarta Kota", origin: "BKS", dest: "JAKK" },
  { label: "Bogor – Bekasi", origin: "BOO", dest: "BKS" },
  { label: "Tanah Abang – Rangkasbitung", origin: "THB", dest: "RK" },
] as const;

export default function TrainFareExplorer() {
  // Tab Kalkulator Aktif (Semua 5 Moda)
  const [calcMode, setCalcMode] = useState<TrainModeCode>("KRL");

  // State Filter & Tabel
  const [selectedMode, setSelectedMode] = useState<ModeFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("DEFAULT");

  // 1. State KRL Jabodetabek
  const [krlInputMode, setKrlInputMode] = useState<"STATION" | "DISTANCE">(
    "STATION"
  );
  const [krlOrigin, setKrlOrigin] = useState<KrlStationCode>("BKS");
  const [krlDest, setKrlDest] = useState<KrlStationCode>("THB");
  const [krlDistanceKm, setKrlDistanceKm] = useState<number>(25);

  // 2. State LRT Jabodebek
  const [lrtOrigin, setLrtOrigin] = useState<LrtStationCode>("DKAL");
  const [lrtDest, setLrtDest] = useState<LrtStationCode>("HAL");
  const [lrtPeriod, setLrtPeriod] = useState<LrtPeriodChoice>("PEAK");

  // 3. State KA Bandara Soetta
  const [kabOrigin, setKabOrigin] = useState<KaBandaraStationCode>("BNC");
  const [kabDest, setKabDest] = useState<KaBandaraStationCode>("BST");
  const [kabClass, setKabClass] = useState<KaBandaraServiceClass>("EKSEKUTIF");
  const [kabUsePromo, setKabUsePromo] = useState<boolean>(true);

  // 4. State Whoosh
  const [whooshOrigin, setWhooshOrigin] = useState<WhooshStationCode>("HLM");
  const [whooshDest, setWhooshDest] = useState<WhooshStationCode>("PDL");
  const [whooshClass, setWhooshClass] =
    useState<WhooshClass>("ECONOMY_PREMIUM");
  const [whooshSeason, setWhooshSeason] = useState<WhooshSeason>("REGULAR");

  // 5. State KRL Yogyakarta
  const [jogjaOrigin, setJogjaOrigin] = useState<KrlJogjaStationCode>("YK");
  const [jogjaDest, setJogjaDest] = useState<KrlJogjaStationCode>("SLO");

  // Grup Stasiun
  const groupedKrlStations = useMemo(() => {
    const groups: Record<KrlLineGroup, typeof KRL_JABODETABEK_STATIONS[number][]> =
      {
        BOGOR: [],
        CIKARANG: [],
        RANGKASBITUNG: [],
        TANGERANG: [],
        TANJUNG_PRIOK: [],
      };
    for (const st of KRL_JABODETABEK_STATIONS) {
      groups[st.line].push(st);
    }
    return groups;
  }, []);

  const groupedLrtStations = useMemo(
    () => ({
      bekasi: LRT_STATIONS.filter((s) => s.branch === "BEKASI"),
      cibubur: LRT_STATIONS.filter((s) => s.branch === "CIBUBUR"),
      shared: LRT_STATIONS.filter((s) => s.branch === "SHARED"),
    }),
    []
  );

  // Kalkulasi Tiap Moda
  const krlStationEstimate = useMemo(
    () => estimateKrlJabodetabekFare(krlOrigin, krlDest),
    [krlOrigin, krlDest]
  );

  const krlManualFare = useMemo(
    () => calculateKrlFare(krlDistanceKm),
    [krlDistanceKm]
  );

  const krlManualExtraSteps =
    krlDistanceKm > KRL_FARE_RULES.baseDistanceKm
      ? Math.ceil(
          (krlDistanceKm - KRL_FARE_RULES.baseDistanceKm) /
            KRL_FARE_RULES.stepDistanceKm
        )
      : 0;

  const lrtFare = useMemo(() => {
    if (lrtPeriod === "HOLIDAY") {
      return estimateLrtFare(lrtOrigin, lrtDest, "HOLIDAY");
    }
    const sampleTime = lrtPeriod === "PEAK" ? "07:30" : "12:00";
    return estimateLrtFare(lrtOrigin, lrtDest, "WEEKDAY", sampleTime);
  }, [lrtOrigin, lrtDest, lrtPeriod]);

  const kabFare = useMemo(
    () => estimateKaBandaraFare(kabOrigin, kabDest, kabClass, kabUsePromo),
    [kabOrigin, kabDest, kabClass, kabUsePromo]
  );

  const whooshFare = useMemo(
    () => estimateWhooshFare(whooshOrigin, whooshDest, whooshClass, whooshSeason),
    [whooshOrigin, whooshDest, whooshClass, whooshSeason]
  );

  const jogjaFare = useMemo(
    () => estimateKrlJogjaFare(jogjaOrigin, jogjaDest),
    [jogjaOrigin, jogjaDest]
  );

  // Filter ringkasan moda
  const filteredSummaries = useMemo(() => {
    if (selectedMode === "ALL") return TRAIN_MODE_FARE_SUMMARIES;
    return TRAIN_MODE_FARE_SUMMARIES.filter(
      (item) => item.mode === selectedMode
    );
  }, [selectedMode]);

  // Filter & urutkan tabel rute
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

  return (
    <div className="space-y-8">
      {/* BAGIAN 1: KALKULATOR ESTIMASI BIAYA SEMUA 5 MODA */}
      <section aria-labelledby="kalkulator-tarif-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="kalkulator-tarif-heading"
              className="text-lg font-bold text-slate-900"
            >
              Kalkulator Estimasi Biaya Perjalanan (Semua Moda)
            </h2>
            <p className="text-xs text-slate-500">
              Pilih moda kereta lalu tentukan stasiun asal dan tujuan untuk
              melihat estimasi tarifnya.
            </p>
          </div>
          <Link
            href="/lrt"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Cek Jadwal &amp; Transit LRT &rarr;
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {/* Tab Pilihan 5 Moda */}
          <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4">
            {(
              [
                "KRL",
                "LRT",
                "KA_BANDARA",
                "WHOOSH",
                "KRL_JOGJA",
              ] as readonly TrainModeCode[]
            ).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setCalcMode(mode)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  calcMode === mode
                    ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {MODE_LABELS[mode]}
              </button>
            ))}
          </div>

          {/* 1. KALKULATOR KRL JABODETABEK */}
          {calcMode === "KRL" && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                    KRL Commuter Line Jabodetabek
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    Estimasi Tarif Progresif ({formatRupiah(KRL_FARE_RULES.baseFareFirst25Km)} –{" "}
                    {formatRupiah(KRL_FARE_RULES.maxFare)})
                  </h3>
                </div>

                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setKrlInputMode("STATION")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      krlInputMode === "STATION"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    Pilih Stasiun
                  </button>
                  <button
                    type="button"
                    onClick={() => setKrlInputMode("DISTANCE")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      krlInputMode === "DISTANCE"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    Input Jarak (km)
                  </button>
                </div>
              </div>

              {krlInputMode === "STATION" ? (
                <>
                  <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
                    <div>
                      <label
                        htmlFor="krl-origin"
                        className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                      >
                        Stasiun Asal
                      </label>
                      <select
                        id="krl-origin"
                        value={krlOrigin}
                        onChange={(e) =>
                          setKrlOrigin(e.target.value as KrlStationCode)
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                      >
                        {(
                          Object.keys(KRL_LINE_LABELS) as KrlLineGroup[]
                        ).map((line) => (
                          <optgroup key={line} label={KRL_LINE_LABELS[line]}>
                            {groupedKrlStations[line].map((st) => (
                              <option key={st.code} value={st.code}>
                                {st.name} ({st.code})
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setKrlOrigin(krlDest);
                        setKrlDest(krlOrigin);
                      }}
                      title="Tukar stasiun KRL"
                      className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100"
                    >
                      ⇄
                    </button>

                    <div>
                      <label
                        htmlFor="krl-dest"
                        className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                      >
                        Stasiun Tujuan
                      </label>
                      <select
                        id="krl-dest"
                        value={krlDest}
                        onChange={(e) =>
                          setKrlDest(e.target.value as KrlStationCode)
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                      >
                        {(
                          Object.keys(KRL_LINE_LABELS) as KrlLineGroup[]
                        ).map((line) => (
                          <optgroup key={line} label={KRL_LINE_LABELS[line]}>
                            {groupedKrlStations[line].map((st) => (
                              <option key={st.code} value={st.code}>
                                {st.name} ({st.code})
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Preset Rute Populer */}
                  <div className="flex flex-wrap gap-1.5">
                    {KRL_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setKrlOrigin(preset.origin);
                          setKrlDest(preset.dest);
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          krlOrigin === preset.origin && krlDest === preset.dest
                            ? "border-red-300 bg-red-50 text-red-900"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-red-200 bg-red-50/70 p-4">
                    {krlOrigin === krlDest ? (
                      <p className="text-xs font-medium text-slate-700">
                        {krlStationEstimate.note}
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-end justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-red-800">
                              {KRL_JABODETABEK_STATION_MAP[krlOrigin].name}{" "}
                              &rarr; {KRL_JABODETABEK_STATION_MAP[krlDest].name}
                            </div>
                            <div className="mt-0.5 text-3xl font-extrabold text-red-950">
                              {formatRupiah(krlStationEstimate.fare)}
                            </div>
                          </div>
                          <div className="text-right text-xs text-red-900/85">
                            <div className="font-semibold">
                              Estimasi ~{krlStationEstimate.distanceKm} km •{" "}
                              {krlStationEstimate.stopCount} stasiun
                            </div>
                            <div className="text-[11px]">
                              {krlStationEstimate.extraSteps === 0
                                ? "Masuk 25 km pertama"
                                : `25 km awal + ${krlStationEstimate.extraSteps}×10 km`}
                            </div>
                          </div>
                        </div>

                        {krlStationEstimate.transitHints.map((hint, idx) => (
                          <div
                            key={idx}
                            className="mt-2.5 rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-950"
                          >
                            {hint}
                          </div>
                        ))}

                        <p className="mt-2 text-[11px] text-red-900/80">
                          {krlStationEstimate.note}
                        </p>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div>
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
                  </div>

                  <div className="rounded-xl border border-red-200 bg-red-50/70 p-4">
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-red-800">
                          Estimasi Tarif KRL ({krlDistanceKm} km)
                        </div>
                        <div className="mt-0.5 text-3xl font-extrabold text-red-950">
                          {formatRupiah(krlManualFare)}
                        </div>
                      </div>
                      <span className="text-xs text-red-900/80">
                        {krlManualExtraSteps === 0
                          ? "Masuk 25 km pertama"
                          : `25 km awal + ${krlManualExtraSteps}×10 km`}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 2. KALKULATOR LRT JABODEBEK */}
          {calcMode === "LRT" && (
            <div className="mt-4 space-y-4">
              <div>
                <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  LRT Jabodebek
                </span>
                <h3 className="mt-1.5 text-base font-bold text-slate-900">
                  Estimasi Tarif Progresif (Peak maks.{" "}
                  {formatRupiah(LRT_FARE_RULES.peakCap)} • Off-Peak/Libur{" "}
                  {formatRupiah(LRT_FARE_RULES.offPeakCap)})
                </h3>
              </div>

              <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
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
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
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
                  onClick={() => {
                    setLrtOrigin(lrtDest);
                    setLrtDest(lrtOrigin);
                  }}
                  title="Tukar stasiun LRT"
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100"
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
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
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

              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    { id: "PEAK", label: "Jam Sibuk (Sen–Jum)" },
                    { id: "OFF_PEAK", label: "Non-Sibuk (Sen–Jum)" },
                    { id: "HOLIDAY", label: "Akhir Pekan / Libur" },
                  ] as const
                ).map((period) => (
                  <button
                    key={period.id}
                    type="button"
                    onClick={() => setLrtPeriod(period.id)}
                    className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                      lrtPeriod === period.id
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {period.label}
                  </button>
                ))}
              </div>

              <div
                className={`rounded-xl border p-4 ${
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
                        <div className="mt-0.5 text-3xl font-extrabold text-slate-950">
                          {formatRupiah(lrtFare.appliedFare)}
                        </div>
                      </div>
                      <div className="text-right text-xs text-slate-600">
                        <div>Estimasi jarak ~{lrtFare.distanceKm} km</div>
                        {lrtFare.isCapped && (
                          <span className="font-semibold text-emerald-700">
                            Terkena batas tarif maks.
                          </span>
                        )}
                      </div>
                    </div>

                    {lrtFare.requiresTransit && (
                      <div className="mt-2.5 rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-950">
                        Wajib transit di Stasiun Cawang (CWG) — tanpa tap out,
                        tetap dihitung 1 tarif.
                      </div>
                    )}

                    <p className="mt-2 text-[11px] text-slate-600">
                      {lrtFare.note}
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 3. KALKULATOR KA BANDARA SOETTA */}
          {calcMode === "KA_BANDARA" && (
            <div className="mt-4 space-y-4">
              <div>
                <span className="inline-flex rounded-full border border-sky-200 bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                  KA Bandara Soekarno-Hatta (Basoetta)
                </span>
                <h3 className="mt-1.5 text-base font-bold text-slate-900">
                  Estimasi Tarif per Relasi (Termasuk Bogor &amp; Depok Baru)
                </h3>
              </div>

              <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
                <div>
                  <label
                    htmlFor="kab-origin"
                    className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Stasiun Asal
                  </label>
                  <select
                    id="kab-origin"
                    value={kabOrigin}
                    onChange={(e) =>
                      setKabOrigin(e.target.value as KaBandaraStationCode)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    {KA_BANDARA_STATIONS.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.name} ({st.code})
                        {st.alias ? ` • ${st.alias}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setKabOrigin(kabDest);
                    setKabDest(kabOrigin);
                  }}
                  title="Tukar stasiun KA Bandara"
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100"
                >
                  ⇄
                </button>

                <div>
                  <label
                    htmlFor="kab-dest"
                    className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Stasiun Tujuan
                  </label>
                  <select
                    id="kab-dest"
                    value={kabDest}
                    onChange={(e) =>
                      setKabDest(e.target.value as KaBandaraStationCode)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    {KA_BANDARA_STATIONS.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.name} ({st.code})
                        {st.alias ? ` • ${st.alias}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setKabClass("EKSEKUTIF")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      kabClass === "EKSEKUTIF"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    Kelas Eksekutif
                  </button>
                  <button
                    type="button"
                    onClick={() => setKabClass("PREMIUM")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      kabClass === "PREMIUM"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    Premium (Jika Tersedia)
                  </button>
                </div>

                {kabFare.promoAvailable && (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950">
                    <input
                      type="checkbox"
                      checked={kabUsePromo}
                      onChange={(e) => setKabUsePromo(e.target.checked)}
                      className="h-4 w-4 rounded border-amber-300"
                    />
                    Gunakan Tarif Promo (s.d. awal Jan 2027)
                  </label>
                )}
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
                {kabFare.hasOfficialReference &&
                kabFare.minFare !== null &&
                kabFare.maxFare !== null ? (
                  <>
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-sky-900">
                          {KA_BANDARA_STATION_MAP[kabOrigin].name} &rarr;{" "}
                          {KA_BANDARA_STATION_MAP[kabDest].name} (
                          {kabFare.serviceClass === "PREMIUM"
                            ? "Premium"
                            : "Eksekutif"}
                          )
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                          <span className="text-3xl font-extrabold text-sky-950">
                            {formatFareRange(kabFare.minFare, kabFare.maxFare)}
                          </span>
                          {kabFare.isPromoApplied &&
                            kabFare.normalMaxFare !== null && (
                              <span className="text-sm font-medium text-slate-500 line-through">
                                Normal {formatRupiah(kabFare.normalMaxFare)}
                              </span>
                            )}
                        </div>
                      </div>
                      {kabFare.isPromoApplied && (
                        <span className="rounded-full bg-amber-200 px-3 py-1 text-[11px] font-bold text-amber-950">
                          Tarif Promo Aktif
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-sky-900/85">
                      {kabFare.note}
                    </p>
                  </>
                ) : (
                  <p className="text-xs font-medium text-slate-700">
                    {kabFare.note}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 4. KALKULATOR KERETA CEPAT WHOOSH */}
          {calcMode === "WHOOSH" && (
            <div className="mt-4 space-y-4">
              <div>
                <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                  Kereta Cepat Whoosh (KCIC)
                </span>
                <h3 className="mt-1.5 text-base font-bold text-slate-900">
                  Estimasi Tarif Dinamis &amp; Kelas Kabin
                </h3>
              </div>

              <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
                <div>
                  <label
                    htmlFor="whoosh-origin"
                    className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Stasiun Asal
                  </label>
                  <select
                    id="whoosh-origin"
                    value={whooshOrigin}
                    onChange={(e) =>
                      setWhooshOrigin(e.target.value as WhooshStationCode)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    {WHOOSH_STATIONS.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.name} ({st.code})
                        {st.alias ? ` • ${st.alias}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setWhooshOrigin(whooshDest);
                    setWhooshDest(whooshOrigin);
                  }}
                  title="Tukar stasiun Whoosh"
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100"
                >
                  ⇄
                </button>

                <div>
                  <label
                    htmlFor="whoosh-dest"
                    className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Stasiun Tujuan
                  </label>
                  <select
                    id="whoosh-dest"
                    value={whooshDest}
                    onChange={(e) =>
                      setWhooshDest(e.target.value as WhooshStationCode)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    {WHOOSH_STATIONS.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.name} ({st.code})
                        {st.alias ? ` • ${st.alias}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  {(
                    [
                      { id: "ECONOMY_PREMIUM", label: "Ekonomi Premium" },
                      { id: "BUSINESS", label: "Business Class" },
                      { id: "FIRST", label: "First Class" },
                    ] as const
                  ).map((cls) => (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => setWhooshClass(cls.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        whooshClass === cls.id
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600"
                      }`}
                    >
                      {cls.label}
                    </button>
                  ))}
                </div>

                {whooshClass === "ECONOMY_PREMIUM" && (
                  <div className="inline-flex rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setWhooshSeason("REGULAR")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        whooshSeason === "REGULAR"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600"
                      }`}
                    >
                      Reguler
                    </button>
                    <button
                      type="button"
                      onClick={() => setWhooshSeason("PEAK_SEASON")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        whooshSeason === "PEAK_SEASON"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600"
                      }`}
                    >
                      Peak Season / Libur
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
                {whooshOrigin === whooshDest ? (
                  <p className="text-xs font-medium text-slate-700">
                    {whooshFare.note}
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-indigo-900">
                          {WHOOSH_STATION_MAP[whooshOrigin].name} &rarr;{" "}
                          {WHOOSH_STATION_MAP[whooshDest].name}
                        </div>
                        <div className="mt-0.5 text-3xl font-extrabold text-indigo-950">
                          {whooshFare.isEstimatedUpperClass ? "s.d. " : ""}
                          {formatFareRange(
                            whooshFare.minFare,
                            whooshFare.maxFare
                          )}
                        </div>
                      </div>
                      <span className="rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-bold text-indigo-900">
                        Dynamic Pricing
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-indigo-900/85">
                      {whooshFare.note}
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 5. KALKULATOR KRL YOGYAKARTA */}
          {calcMode === "KRL_JOGJA" && (
            <div className="mt-4 space-y-4">
              <div>
                <span className="inline-flex rounded-full border border-orange-200 bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                  KRL Yogyakarta (Yogyakarta – Palur)
                </span>
                <h3 className="mt-1.5 text-base font-bold text-slate-900">
                  Tarif Flat {formatRupiah(KRL_JOGJA_FLAT_FARE)} Semua Relasi
                </h3>
              </div>

              <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
                <div>
                  <label
                    htmlFor="jogja-origin"
                    className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Stasiun Asal
                  </label>
                  <select
                    id="jogja-origin"
                    value={jogjaOrigin}
                    onChange={(e) =>
                      setJogjaOrigin(e.target.value as KrlJogjaStationCode)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    {KRL_JOGJA_STATIONS.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.name} ({st.code})
                        {st.alias ? ` • ${st.alias}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setJogjaOrigin(jogjaDest);
                    setJogjaDest(jogjaOrigin);
                  }}
                  title="Tukar stasiun KRL Yogyakarta"
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100"
                >
                  ⇄
                </button>

                <div>
                  <label
                    htmlFor="jogja-dest"
                    className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Stasiun Tujuan
                  </label>
                  <select
                    id="jogja-dest"
                    value={jogjaDest}
                    onChange={(e) =>
                      setJogjaDest(e.target.value as KrlJogjaStationCode)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    {KRL_JOGJA_STATIONS.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.name} ({st.code})
                        {st.alias ? ` • ${st.alias}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4">
                {jogjaOrigin === jogjaDest ? (
                  <p className="text-xs font-medium text-slate-700">
                    {jogjaFare.note}
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-orange-900">
                          {KRL_JOGJA_STATION_MAP[jogjaOrigin].name} &rarr;{" "}
                          {KRL_JOGJA_STATION_MAP[jogjaDest].name}
                        </div>
                        <div className="mt-0.5 text-3xl font-extrabold text-orange-950">
                          {formatRupiah(jogjaFare.fare)}
                        </div>
                      </div>
                      <div className="text-right text-xs text-orange-900/85">
                        <div className="font-semibold">
                          ~{jogjaFare.distanceKm} km • {jogjaFare.stopCount}{" "}
                          stasiun
                        </div>
                        <div className="text-[11px]">Tarif Flat</div>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-orange-900/85">
                      {jogjaFare.note}
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BAGIAN 2: FILTER MODA & RINGKASAN SKEMA TARIF */}
      <section aria-labelledby="daftar-tarif-moda-heading" className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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

          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                "ALL",
                "KRL",
                "LRT",
                "KA_BANDARA",
                "WHOOSH",
                "KRL_JOGJA",
              ] as readonly ModeFilter[]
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

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari rute, stasiun, atau catatan (mis. Halim, Bogor, Solo, promo)..."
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
                  <p className="text-xs text-slate-500">
                    {summary.schemeLabel}
                  </p>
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