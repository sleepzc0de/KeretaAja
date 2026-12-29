"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { LrtDayType } from "../lib/lrt-schedules";
import {
  KA_BANDARA_STATION_MAP,
  KRL_JABODETABEK_STATION_MAP,
  KRL_JOGJA_STATION_MAP,
  WHOOSH_STATION_MAP,
  estimateKaBandaraFareByCode,
  estimateKrlJabodetabekFareByInput,
  estimateKrlJogjaFareByCode,
  estimateLrtFareByCode,
  estimateWhooshFareByCode,
  formatFareRange,
  formatRupiah,
  type KaBandaraServiceClass,
  type TrainModeCode,
  type WhooshClass,
  type WhooshSeason,
} from "../lib/train-fares";

export interface TrainFareBadgeProps {
  mode: TrainModeCode;
  /** Kode stasiun ("TB", "KW", "SUDB", "BOO") atau nama stasiun ("Tambun", "Karawang") */
  origin: string;
  destination: string;
  /** Khusus LRT: tipe hari & jam keberangkatan ("HH:mm") */
  dayType?: LrtDayType;
  departureTime?: string;
  /** Khusus Whoosh */
  whooshClass?: WhooshClass;
  whooshSeason?: WhooshSeason;
  /** Khusus KA Bandara */
  bandaraClass?: KaBandaraServiceClass;
  usePromo?: boolean;
  /** Tampilkan info ringkas jarak/label di samping nominal */
  compact?: boolean;
  className?: string;
}

/**
 * Badge pill estimasi tarif yang aman untuk Next.js 16 (tanpa `new Date()`).
 * Cocok diletakkan langsung di dalam kartu jadwal tiap kereta.
 */
export function TrainFareBadge({
  mode,
  origin,
  destination,
  dayType = "WEEKDAY",
  departureTime,
  whooshClass = "ECONOMY_PREMIUM",
  whooshSeason = "REGULAR",
  bandaraClass = "EKSEKUTIF",
  usePromo = true,
  compact = false,
  className = "",
}: TrainFareBadgeProps) {
  const badge = useMemo(() => {
    if (!origin || !destination) return null;

    if (mode === "KRL") {
      const res = estimateKrlJabodetabekFareByInput(origin, destination);
      if (!res || res.fare <= 0) return null;
      return {
        label: formatRupiah(res.fare),
        sub: compact ? "" : `~${res.distanceKm} km`,
        title: `Estimasi KRL ${KRL_JABODETABEK_STATION_MAP[res.originCode].name} → ${KRL_JABODETABEK_STATION_MAP[res.destinationCode].name} (~${res.distanceKm} km, ${res.stopCount} stasiun)`,
        style: "bg-red-50 text-red-800 border-red-200",
      };
    }

    if (mode === "LRT") {
      const res = estimateLrtFareByCode(
        origin,
        destination,
        dayType,
        departureTime
      );
      if (!res || res.appliedFare <= 0) return null;
      const isPeak = res.tariffPeriod === "PEAK";
      return {
        label: formatRupiah(res.appliedFare),
        sub: compact
          ? ""
          : res.tariffPeriod === "PEAK"
            ? "Peak"
            : res.tariffPeriod === "HOLIDAY"
              ? "Libur"
              : "Off-Peak",
        title: `${res.periodLabel} • ~${res.distanceKm} km`,
        style: isPeak
          ? "bg-rose-50 text-rose-800 border-rose-200"
          : "bg-teal-50 text-teal-800 border-teal-200",
      };
    }

    if (mode === "WHOOSH") {
      const res = estimateWhooshFareByCode(
        origin,
        destination,
        whooshClass,
        whooshSeason
      );
      if (!res || res.minFare <= 0) return null;
      const prefix = res.isEstimatedUpperClass ? "s.d. " : "";
      return {
        label: `${prefix}${formatFareRange(res.minFare, res.maxFare)}`,
        sub: compact
          ? ""
          : whooshClass === "ECONOMY_PREMIUM"
            ? "Ekonomi"
            : whooshClass === "BUSINESS"
              ? "Business"
              : "First",
        title: res.note,
        style: "bg-indigo-50 text-indigo-800 border-indigo-200",
      };
    }

    if (mode === "KA_BANDARA") {
      const res = estimateKaBandaraFareByCode(
        origin,
        destination,
        bandaraClass,
        usePromo
      );
      if (
        !res ||
        !res.hasOfficialReference ||
        res.minFare === null ||
        res.maxFare === null
      ) {
        return null;
      }
      return {
        label: formatFareRange(res.minFare, res.maxFare),
        sub: compact
          ? ""
          : res.isPromoApplied
            ? "Promo"
            : res.serviceClass === "PREMIUM"
              ? "Premium"
              : "Eksekutif",
        title: res.note,
        style: res.isPromoApplied
          ? "bg-amber-50 text-amber-900 border-amber-300"
          : "bg-sky-50 text-sky-800 border-sky-200",
      };
    }

    if (mode === "KRL_JOGJA") {
      const res = estimateKrlJogjaFareByCode(origin, destination);
      if (!res || res.fare <= 0) return null;
      return {
        label: formatRupiah(res.fare),
        sub: compact ? "" : "Flat",
        title: res.note,
        style: "bg-orange-50 text-orange-800 border-orange-200",
      };
    }

    return null;
  }, [
    mode,
    origin,
    destination,
    dayType,
    departureTime,
    whooshClass,
    whooshSeason,
    bandaraClass,
    usePromo,
    compact,
  ]);

  if (!badge) return null;

  return (
    <span
      title={badge.title}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${badge.style} ${className}`}
    >
      <span>{badge.label}</span>
      {badge.sub && (
        <span className="font-medium opacity-80">• {badge.sub}</span>
      )}
    </span>
  );
}

export interface TrainFareSummaryCardProps {
  mode: TrainModeCode;
  origin: string;
  destination: string;
  dayType?: LrtDayType;
  departureTime?: string;
  className?: string;
}

/**
 * Panel ringkasan estimasi biaya perjalanan untuk diletakkan di atas daftar jadwal
 * (serasi dengan desain kartu "Estimasi Waktu ke Stasiun").
 */
export function TrainFareSummaryCard({
  mode,
  origin,
  destination,
  dayType = "WEEKDAY",
  departureTime,
  className = "",
}: TrainFareSummaryCardProps) {
  const [whooshClass, setWhooshClass] =
    useState<WhooshClass>("ECONOMY_PREMIUM");
  const [whooshSeason, setWhooshSeason] = useState<WhooshSeason>("REGULAR");
  const [bandaraClass, setBandaraClass] =
    useState<KaBandaraServiceClass>("EKSEKUTIF");
  const [usePromo, setUsePromo] = useState<boolean>(true);

  const summary = useMemo(() => {
    if (!origin || !destination) return null;

    if (mode === "KRL") {
      const res = estimateKrlJabodetabekFareByInput(origin, destination);
      if (!res || res.fare <= 0) return null;
      return {
        accent: "border-red-200 bg-red-50/60 text-red-950",
        label: `Estimasi Tarif KRL • ${KRL_JABODETABEK_STATION_MAP[res.originCode].name} → ${KRL_JABODETABEK_STATION_MAP[res.destinationCode].name}`,
        priceText: formatRupiah(res.fare),
        strikeText: "",
        badgeText: `~${res.distanceKm} km • ${res.stopCount} stasiun`,
        note: res.note,
        hints: res.transitHints,
        showWhooshControls: false,
        showBandaraControls: false,
        promoAvailable: false,
      };
    }

    if (mode === "LRT") {
      const res = estimateLrtFareByCode(
        origin,
        destination,
        dayType,
        departureTime
      );
      if (!res || res.appliedFare <= 0) return null;
      return {
        accent:
          res.tariffPeriod === "PEAK"
            ? "border-rose-200 bg-rose-50/60 text-rose-950"
            : "border-teal-200 bg-teal-50/60 text-teal-950",
        label: `Estimasi Tarif LRT • ${res.periodLabel}`,
        priceText: formatRupiah(res.appliedFare),
        strikeText: "",
        badgeText: `~${res.distanceKm} km`,
        note: res.note,
        hints: res.requiresTransit
          ? ["Transit di Stasiun Cawang (CWG) tanpa tap out tetap 1 tarif."]
          : [],
        showWhooshControls: false,
        showBandaraControls: false,
        promoAvailable: false,
      };
    }

    if (mode === "WHOOSH") {
      const res = estimateWhooshFareByCode(
        origin,
        destination,
        whooshClass,
        whooshSeason
      );
      if (!res || res.minFare <= 0) return null;
      const prefix = res.isEstimatedUpperClass ? "s.d. " : "";
      return {
        accent: "border-indigo-200 bg-indigo-50/60 text-indigo-950",
        label: `Estimasi Tarif Whoosh • ${WHOOSH_STATION_MAP[res.originCode].name} → ${WHOOSH_STATION_MAP[res.destinationCode].name}`,
        priceText: `${prefix}${formatFareRange(res.minFare, res.maxFare)}`,
        strikeText: "",
        badgeText: "Dynamic Pricing",
        note: res.note,
        hints: [] as string[],
        showWhooshControls: true,
        showBandaraControls: false,
        promoAvailable: false,
      };
    }

    if (mode === "KA_BANDARA") {
      const res = estimateKaBandaraFareByCode(
        origin,
        destination,
        bandaraClass,
        usePromo
      );
      if (!res) return null;
      if (
        !res.hasOfficialReference ||
        res.minFare === null ||
        res.maxFare === null
      ) {
        return {
          accent: "border-sky-200 bg-sky-50/60 text-sky-950",
          label: `Tarif KA Bandara • ${KA_BANDARA_STATION_MAP[res.originCode].name} → ${KA_BANDARA_STATION_MAP[res.destinationCode].name}`,
          priceText: "Cek C-Access",
          strikeText: "",
          badgeText: "Non-bandara",
          note: res.note,
          hints: [] as string[],
          showWhooshControls: false,
          showBandaraControls: false,
          promoAvailable: false,
        };
      }
      return {
        accent: res.isPromoApplied
          ? "border-amber-300 bg-amber-50/70 text-amber-950"
          : "border-sky-200 bg-sky-50/60 text-sky-950",
        label: `Estimasi Tarif KA Bandara • ${KA_BANDARA_STATION_MAP[res.originCode].name} → ${KA_BANDARA_STATION_MAP[res.destinationCode].name}`,
        priceText: formatFareRange(res.minFare, res.maxFare),
        strikeText:
          res.isPromoApplied && res.normalMaxFare !== null
            ? `Normal ${formatRupiah(res.normalMaxFare)}`
            : "",
        badgeText: res.isPromoApplied
          ? "Promo Aktif"
          : res.serviceClass === "PREMIUM"
            ? "Kelas Premium"
            : "Kelas Eksekutif",
        note: res.note,
        hints: [] as string[],
        showWhooshControls: false,
        showBandaraControls: true,
        promoAvailable: res.promoAvailable,
      };
    }

    if (mode === "KRL_JOGJA") {
      const res = estimateKrlJogjaFareByCode(origin, destination);
      if (!res || res.fare <= 0) return null;
      return {
        accent: "border-orange-200 bg-orange-50/60 text-orange-950",
        label: `Tarif KRL Yogyakarta • ${KRL_JOGJA_STATION_MAP[res.originCode].name} → ${KRL_JOGJA_STATION_MAP[res.destinationCode].name}`,
        priceText: formatRupiah(res.fare),
        strikeText: "",
        badgeText: `Tarif Flat • ~${res.distanceKm} km`,
        note: res.note,
        hints: [] as string[],
        showWhooshControls: false,
        showBandaraControls: false,
        promoAvailable: false,
      };
    }

    return null;
  }, [
    mode,
    origin,
    destination,
    dayType,
    departureTime,
    whooshClass,
    whooshSeason,
    bandaraClass,
    usePromo,
  ]);

  if (!summary) return null;

  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm ${summary.accent} ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wide opacity-75">
            {summary.label}
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-extrabold">{summary.priceText}</span>
            {summary.strikeText && (
              <span className="text-xs font-medium text-slate-500 line-through">
                {summary.strikeText}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-800 border border-slate-200/70">
            {summary.badgeText}
          </span>
          <Link
            href="/tarif"
            className="text-[11px] font-semibold underline underline-offset-2 opacity-80 hover:opacity-100"
          >
            Bandingkan semua tarif &rarr;
          </Link>
        </div>
      </div>

      {/* Kontrol Kelas & Musim khusus Whoosh */}
      {summary.showWhooshControls && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white/80 p-1 border border-indigo-200/70">
            {(
              [
                { id: "ECONOMY_PREMIUM", label: "Ekonomi Premium" },
                { id: "BUSINESS", label: "Business" },
                { id: "FIRST", label: "First" },
              ] as const
            ).map((cls) => (
              <button
                key={cls.id}
                type="button"
                onClick={() => setWhooshClass(cls.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  whooshClass === cls.id
                    ? "bg-indigo-700 text-white"
                    : "text-indigo-900 hover:bg-indigo-100/70"
                }`}
              >
                {cls.label}
              </button>
            ))}
          </div>

          {whooshClass === "ECONOMY_PREMIUM" && (
            <div className="inline-flex rounded-xl bg-white/80 p-1 border border-indigo-200/70">
              <button
                type="button"
                onClick={() => setWhooshSeason("REGULAR")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  whooshSeason === "REGULAR"
                    ? "bg-indigo-700 text-white"
                    : "text-indigo-900 hover:bg-indigo-100/70"
                }`}
              >
                Reguler
              </button>
              <button
                type="button"
                onClick={() => setWhooshSeason("PEAK_SEASON")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  whooshSeason === "PEAK_SEASON"
                    ? "bg-indigo-700 text-white"
                    : "text-indigo-900 hover:bg-indigo-100/70"
                }`}
              >
                Peak Season
              </button>
            </div>
          )}
        </div>
      )}

      {/* Kontrol Kelas & Promo khusus KA Bandara */}
      {summary.showBandaraControls && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!summary.promoAvailable && (
            <div className="inline-flex rounded-xl bg-white/80 p-1 border border-sky-200/70">
              <button
                type="button"
                onClick={() => setBandaraClass("EKSEKUTIF")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  bandaraClass === "EKSEKUTIF"
                    ? "bg-sky-700 text-white"
                    : "text-sky-900 hover:bg-sky-100/70"
                }`}
              >
                Eksekutif
              </button>
              <button
                type="button"
                onClick={() => setBandaraClass("PREMIUM")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  bandaraClass === "PREMIUM"
                    ? "bg-sky-700 text-white"
                    : "text-sky-900 hover:bg-sky-100/70"
                }`}
              >
                Premium
              </button>
            </div>
          )}

          {summary.promoAvailable && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-300 bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-amber-950">
              <input
                type="checkbox"
                checked={usePromo}
                onChange={(e) => setUsePromo(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-amber-400"
              />
              Gunakan Tarif Promo (s.d. awal Jan 2027)
            </label>
          )}
        </div>
      )}

      {summary.hints.map((hint, idx) => (
        <div
          key={idx}
          className="mt-2 rounded-lg bg-amber-100/90 px-2.5 py-1.5 text-[11px] font-semibold text-amber-950"
        >
          {hint}
        </div>
      ))}

      <p className="mt-2 text-[11px] opacity-85">{summary.note}</p>
    </div>
  );
}