"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  LRT_STATIONS,
  LRT_STATION_MAP,
  getLrtLoopColor,
  type LrtDayType,
  type LrtLineCode,
  type LrtStationCode,
  type LrtStationMeta,
} from "../lib/lrt-schedules";
import {
  getLrtRoutePlan,
  type LrtDirectOption,
  type LrtTransitOption,
} from "../lib/lrt-routing";
import {
  estimateLrtFare,
  formatRupiah,
  getIntermodalFareHints,
  type LrtFareEstimate,
} from "../lib/train-fares";

function getDefaultDayType(): LrtDayType {
  const day = new Date().getDay();
  return day === 0 || day === 6 ? "HOLIDAY" : "WEEKDAY";
}

function getCurrentHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function formatStopTime(time: string, isEstimated: boolean): string {
  return isEstimated ? `~${time}` : time;
}

function LineBadge({ line }: { line: LrtLineCode }) {
  const isBekasi = line === "BEKASI";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        isBekasi
          ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
          : "bg-sky-100 text-sky-800 border border-sky-200"
      }`}
    >
      {isBekasi ? "Lin Bekasi" : "Lin Cibubur"}
    </span>
  );
}

function TripFareBadge({ fare }: { fare: LrtFareEstimate }) {
  const isPeak = fare.tariffPeriod === "PEAK";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold border ${
        isPeak
          ? "bg-rose-50 text-rose-800 border-rose-200"
          : "bg-teal-50 text-teal-800 border-teal-200"
      }`}
    >
      <span>{formatRupiah(fare.appliedFare)}</span>
      <span className="font-medium opacity-80">
        •{" "}
        {fare.tariffPeriod === "PEAK"
          ? "Jam Sibuk"
          : fare.tariffPeriod === "HOLIDAY"
            ? "Libur"
            : "Non-Sibuk"}
      </span>
    </span>
  );
}

function StationSelect({
  id,
  label,
  value,
  onChange,
  groupedStations,
}: {
  id: string;
  label: string;
  value: LrtStationCode;
  onChange: (code: LrtStationCode) => void;
  groupedStations: {
    bekasi: LrtStationMeta[];
    cibubur: LrtStationMeta[];
    shared: LrtStationMeta[];
  };
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs font-semibold uppercase tracking-wide text-slate-500"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as LrtStationCode)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
      >
        <optgroup label="Cabang Lin Bekasi (Jati Mulya – Halim)">
          {groupedStations.bekasi.map((st) => (
            <option key={st.code} value={st.code}>
              {st.name} ({st.code})
              {st.alias ? ` • ${st.alias}` : ""}
            </option>
          ))}
        </optgroup>
        <optgroup label="Cabang Lin Cibubur (Harjamukti – TMII)">
          {groupedStations.cibubur.map((st) => (
            <option key={st.code} value={st.code}>
              {st.name} ({st.code})
              {st.alias ? ` • ${st.alias}` : ""}
            </option>
          ))}
        </optgroup>
        <optgroup label="Jalur Bersama (Cawang – Dukuh Atas BNI)">
          {groupedStations.shared.map((st) => (
            <option key={st.code} value={st.code}>
              {st.name} ({st.code})
              {st.alias ? ` • ${st.alias}` : ""}
            </option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}

function DirectTripCard({
  option,
  dayType,
}: {
  option: LrtDirectOption;
  dayType: LrtDayType;
}) {
  const { segment, totalDurationMinutes, isEstimated } = option;
  const { trip, fromStop, toStop, stopCount } = segment;
  const originName = LRT_STATION_MAP[fromStop.stationCode].name;
  const destName = LRT_STATION_MAP[toStop.stationCode].name;
  const loopColor = getLrtLoopColor(trip.loopCode);

  const tripFare = estimateLrtFare(
    fromStop.stationCode,
    toStop.stationCode,
    dayType,
    fromStop.departureTime
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <LineBadge line={trip.line} />
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono font-semibold text-slate-700">
            KA {trip.trainNumber}
          </span>
          <span
            className="rounded-md px-2 py-0.5 text-xs font-semibold text-white"
            style={{ backgroundColor: loopColor }}
          >
            {trip.loopCode}
          </span>
          <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
            Langsung
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TripFareBadge fare={tripFare} />
          <span className="text-xs font-semibold text-slate-600">
            {isEstimated ? "~" : ""}
            {totalDurationMinutes} mnt • {stopCount} stasiun
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-4">
        <div>
          <div className="text-xl font-bold text-slate-900">
            {formatStopTime(fromStop.departureTime, fromStop.isEstimated)}
          </div>
          <div className="text-sm font-medium text-slate-700">{originName}</div>
          <div className="text-xs text-slate-500">
            Kode: {fromStop.stationCode}
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center px-2">
          <div className="text-[11px] font-medium text-slate-500">
            {trip.relation}
          </div>
          <div className="my-1 flex w-full items-center">
            <div className="h-2 w-2 rounded-full bg-slate-400" />
            <div className="h-0.5 flex-1 bg-slate-300" />
            <div className="h-2 w-2 rounded-full bg-slate-900" />
          </div>
          <div className="text-[11px] text-slate-400">
            {trip.trainSeries} ({trip.carCount} kereta)
          </div>
        </div>

        <div className="text-right">
          <div className="text-xl font-bold text-slate-900">
            {formatStopTime(toStop.departureTime, toStop.isEstimated)}
          </div>
          <div className="text-sm font-medium text-slate-700">{destName}</div>
          <div className="text-xs text-slate-500">
            Kode: {toStop.stationCode}
          </div>
        </div>
      </div>

      {isEstimated && (
        <div className="mt-3 text-[11px] text-slate-500">
          * Tanda <code className="font-semibold">~</code> menunjukkan waktu
          estimasi/interpolasi
          {trip.isReconstructed
            ? " (jadwal hari libur hasil rekonstruksi)"
            : ""}
          .
        </div>
      )}
    </div>
  );
}

function TransitTripCard({
  option,
  dayType,
}: {
  option: LrtTransitOption;
  dayType: LrtDayType;
}) {
  const {
    leg1,
    leg2,
    backupLeg2,
    waitMinutes,
    totalDurationMinutes,
    isEstimated,
    waitNote,
    transitStationCode,
  } = option;

  const originName = LRT_STATION_MAP[leg1.fromStop.stationCode].name;
  const transitName = LRT_STATION_MAP[transitStationCode].name;
  const destName = LRT_STATION_MAP[leg2.toStop.stationCode].name;
  const leg2Terminal =
    leg2.trip.line === "BEKASI" ? "Jati Mulya" : "Harjamukti";

  const tripFare = estimateLrtFare(
    leg1.fromStop.stationCode,
    leg2.toStop.stationCode,
    dayType,
    leg1.fromStop.departureTime
  );

  return (
    <div className="rounded-2xl border border-amber-200/90 bg-white p-4 shadow-sm">
      {/* Header Ringkasan */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
            1x Transit di {transitName} ({transitStationCode})
          </span>
          <span className="text-xs font-semibold text-slate-700">
            {formatStopTime(
              leg1.fromStop.departureTime,
              leg1.fromStop.isEstimated
            )}{" "}
            &rarr;{" "}
            {formatStopTime(
              leg2.toStop.departureTime,
              leg2.toStop.isEstimated
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TripFareBadge fare={tripFare} />
          <span className="text-xs font-semibold text-slate-600">
            Total {isEstimated ? "~" : ""}
            {totalDurationMinutes} mnt
          </span>
        </div>
      </div>

      {/* Tahap 1 */}
      <div className="mt-3 rounded-xl bg-slate-50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Tahap 1
            </span>
            <LineBadge line={leg1.trip.line} />
            <span className="rounded bg-white px-2 py-0.5 text-xs font-mono font-semibold text-slate-700 border border-slate-200">
              KA {leg1.trip.trainNumber}
            </span>
          </div>
          <span className="text-xs text-slate-500">
            {leg1.durationMinutes} mnt • {leg1.stopCount} stasiun
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between text-sm">
          <div>
            <span className="font-bold text-slate-900">
              {formatStopTime(
                leg1.fromStop.departureTime,
                leg1.fromStop.isEstimated
              )}
            </span>{" "}
            <span className="text-slate-700">{originName}</span>
          </div>
          <span className="text-xs text-slate-400">
            arah Dukuh Atas BNI &rarr;
          </span>
          <div className="text-right">
            <span className="font-bold text-slate-900">
              {formatStopTime(
                leg1.toStop.departureTime,
                leg1.toStop.isEstimated
              )}
            </span>{" "}
            <span className="text-slate-700">{transitName}</span>
          </div>
        </div>
      </div>

      {/* Divider Transit */}
      <div className="my-2.5 flex flex-col gap-1.5 rounded-xl border border-dashed border-amber-300 bg-amber-50/70 px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-amber-950">
          <span>
            Transit di Stasiun {transitName} ({transitStationCode}) • Pindah
            peron ke arah {leg2Terminal}
          </span>
          <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-amber-950">
            Tunggu {waitMinutes} menit
          </span>
        </div>
        <p className="text-xs text-amber-900/90">
          Tidak perlu tap out (tetap 1 tarif {formatRupiah(tripFare.appliedFare)}
          ). Ikuti petunjuk lantai concourse menuju peron{" "}
          {leg2.trip.line === "BEKASI" ? "Lin Bekasi" : "Lin Cibubur"}.
        </p>
        {waitNote && (
          <p className="mt-0.5 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-medium text-amber-950">
            Perhatian: {waitNote}
          </p>
        )}
      </div>

      {/* Tahap 2 */}
      <div className="rounded-xl bg-slate-50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Tahap 2
            </span>
            <LineBadge line={leg2.trip.line} />
            <span className="rounded bg-white px-2 py-0.5 text-xs font-mono font-semibold text-slate-700 border border-slate-200">
              KA {leg2.trip.trainNumber}
            </span>
          </div>
          <span className="text-xs text-slate-500">
            {leg2.durationMinutes} mnt • {leg2.stopCount} stasiun
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between text-sm">
          <div>
            <span className="font-bold text-slate-900">
              {formatStopTime(
                leg2.fromStop.departureTime,
                leg2.fromStop.isEstimated
              )}
            </span>{" "}
            <span className="text-slate-700">{transitName}</span>
          </div>
          <span className="text-xs text-slate-400">
            arah {leg2Terminal} &rarr;
          </span>
          <div className="text-right">
            <span className="font-bold text-slate-900">
              {formatStopTime(
                leg2.toStop.departureTime,
                leg2.toStop.isEstimated
              )}
            </span>{" "}
            <span className="text-slate-700">{destName}</span>
          </div>
        </div>
      </div>

      {/* Footer Kereta Cadangan & Catatan Estimasi */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        {backupLeg2 ? (
          <span>
            Kereta cadangan jika ketinggalan:{" "}
            <strong className="text-slate-700">
              KA {backupLeg2.trip.trainNumber} (
              {formatStopTime(
                backupLeg2.fromStop.departureTime,
                backupLeg2.fromStop.isEstimated
              )}{" "}
              dari {transitName})
            </strong>
          </span>
        ) : (
          <span className="font-medium text-rose-600">
            Ini adalah kereta lanjutan terakhir dari {transitName} menuju{" "}
            {destName}.
          </span>
        )}
        {isEstimated && <span>* Tanda ~ = jam estimasi</span>}
      </div>
    </div>
  );
}

export default function LrtRouteFinder() {
  const [originCode, setOriginCode] = useState<LrtStationCode>("BEK");
  const [destinationCode, setDestinationCode] = useState<LrtStationCode>("TMI");
  // Nilai awal deterministik agar aman saat prerender (Cache Components Next.js 16)
  const [dayType, setDayType] = useState<LrtDayType>("WEEKDAY");
  const [useTimeFilter, setUseTimeFilter] = useState<boolean>(false);
  const [afterTime, setAfterTime] = useState<string>("07:00");

  // Sinkronkan tipe hari & jam lokal browser setelah komponen mount di client
  useEffect(() => {
    setDayType(getDefaultDayType());
    setAfterTime(getCurrentHHMM());
  }, []);

  const groupedStations = useMemo(
    () => ({
      bekasi: LRT_STATIONS.filter((s) => s.branch === "BEKASI"),
      cibubur: LRT_STATIONS.filter((s) => s.branch === "CIBUBUR"),
      shared: LRT_STATIONS.filter((s) => s.branch === "SHARED"),
    }),
    []
  );

  const plan = useMemo(
    () =>
      getLrtRoutePlan(originCode, destinationCode, {
        dayType,
        afterTime: useTimeFilter ? afterTime : undefined,
        minTransferMinutes: 3,
        limit: 20,
      }),
    [originCode, destinationCode, dayType, useTimeFilter, afterTime]
  );

  const fareSummary = useMemo(
    () =>
      estimateLrtFare(
        originCode,
        destinationCode,
        dayType,
        useTimeFilter ? afterTime : undefined
      ),
    [originCode, destinationCode, dayType, useTimeFilter, afterTime]
  );

  const intermodalHints = useMemo(
    () => getIntermodalFareHints(originCode, destinationCode),
    [originCode, destinationCode]
  );

  const handleSwap = () => {
    setOriginCode(destinationCode);
    setDestinationCode(originCode);
  };

  const totalResults = plan.requiresTransit
    ? plan.transitOptions.length
    : plan.directOptions.length;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5 p-4">
      {/* Panel Pencarian */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pencarian Rute, Jadwal &amp; Estimasi Ongkos LRT
            </h2>
            <p className="text-xs text-slate-500">
              Otomatis mendeteksi transit Stasiun Cawang dan estimasi tarif Jam
              Sibuk / Non-Sibuk
            </p>
          </div>

          {/* Toggle Hari Biasa / Hari Libur */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setDayType("WEEKDAY")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                dayType === "WEEKDAY"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Hari Biasa
            </button>
            <button
              type="button"
              onClick={() => setDayType("HOLIDAY")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                dayType === "HOLIDAY"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Hari Libur
            </button>
          </div>
        </div>

        {/* Pilihan Stasiun Asal & Tujuan */}
        <div className="mt-4 grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
          <StationSelect
            id="lrt-origin"
            label="Stasiun Asal"
            value={originCode}
            onChange={setOriginCode}
            groupedStations={groupedStations}
          />

          <button
            type="button"
            onClick={handleSwap}
            title="Tukar stasiun asal dan tujuan"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-700 transition hover:bg-slate-100"
          >
            ⇄
          </button>

          <StationSelect
            id="lrt-destination"
            label="Stasiun Tujuan"
            value={destinationCode}
            onChange={setDestinationCode}
            groupedStations={groupedStations}
          />
        </div>

        {/* Filter Jam Berangkat */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={useTimeFilter}
              onChange={(e) => setUseTimeFilter(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900"
            />
            Filter mulai jam tertentu
          </label>

          {useTimeFilter && (
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={afterTime}
                onChange={(e) => setAfterTime(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-900"
              />
              <button
                type="button"
                onClick={() => setAfterTime(getCurrentHHMM())}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                Sekarang
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Kalkulator Estimasi Ongkos LRT Otomatis */}
      {originCode !== destinationCode && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Estimasi Biaya Perjalanan LRT Jabodebek
              </span>
              <h3 className="text-base font-bold text-slate-900">
                {LRT_STATION_MAP[originCode].name} &rarr;{" "}
                {LRT_STATION_MAP[destinationCode].name}
              </h3>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              Estimasi jarak ~{fareSummary.distanceKm} km
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {dayType === "WEEKDAY" ? (
              <>
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                  <div className="text-xs font-semibold text-rose-800">
                    Jam Sibuk (Peak Hour)
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-rose-950">
                    {formatRupiah(fareSummary.peakFare)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-rose-900/80">
                    Senin–Jumat • 06.00–08.59 &amp; 16.00–19.59 WIB (maks.
                    Rp20.000)
                  </div>
                </div>

                <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5">
                  <div className="text-xs font-semibold text-teal-800">
                    Jam Non-Sibuk (Off-Peak)
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-teal-950">
                    {formatRupiah(fareSummary.offPeakFare)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-teal-900/80">
                    Di luar jam sibuk Senin–Jumat (batas maksimal Rp10.000)
                  </div>
                </div>
              </>
            ) : (
              <div className="sm:col-span-2 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-teal-800">
                      Tarif Akhir Pekan &amp; Hari Libur Nasional
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-teal-950">
                      {formatRupiah(fareSummary.offPeakFare)}
                    </div>
                  </div>
                  <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-900">
                    Batas Maksimal Rp10.000 Sepanjang Hari
                  </span>
                </div>
              </div>
            )}
          </div>

          <p className="mt-3 text-xs text-slate-600">{fareSummary.note}</p>

          {/* Info Tarif Integrasi Antarmoda (Whoosh / KA Bandara / KRL) */}
          {intermodalHints.length > 0 && (
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Info Tarif Lanjutan Antarmoda di Rute Ini
              </div>
              {intermodalHints.map((hint) => (
                <div
                  key={`${hint.stationCode}-${hint.mode}`}
                  className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-indigo-950">
                      {hint.title}
                    </span>
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 font-bold text-indigo-900">
                      {hint.fareSummary}
                    </span>
                  </div>
                  <p className="mt-1 text-indigo-900/85">{hint.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Info Status Rute / Panduan Transit */}
      {originCode === destinationCode ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          {plan.boardingHint}
        </div>
      ) : plan.requiresTransit && plan.transitGuide ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
          <div>
            <span className="inline-block rounded-full bg-amber-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-950">
              Beda Jalur Cabang
            </span>
            <h3 className="mt-1.5 text-base font-bold text-amber-950">
              {plan.transitGuide.headline}
            </h3>
            <p className="mt-1 text-sm text-amber-900">{plan.boardingHint}</p>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-white/80 p-3.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-amber-900">
                Panduan Perjalanan
              </h4>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs text-slate-800">
                {plan.transitGuide.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl bg-white/80 p-3.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-amber-900">
                Tips Transit
              </h4>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-800">
                {plan.transitGuide.tips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {plan.boardingHint}
        </div>
      )}

      {/* Daftar Hasil Jadwal */}
      {originCode !== destinationCode && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-800">
              Rekomendasi Keberangkatan ({totalResults} ditampilkan)
            </h3>
            {dayType === "HOLIDAY" && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                Jadwal Hari Libur (Estimasi CWG &amp; Tiba)
              </span>
            )}
          </div>

          {totalResults === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Tidak ada jadwal yang tersedia pada rentang waktu ini.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {plan.requiresTransit
                  ? "Kereta lanjutan dari Stasiun Cawang menuju stasiun tujuan kemungkinan sudah berakhir pada jam tersebut."
                  : "Kereta operasional terakhir sudah berangkat pada jam yang dipilih."}
              </p>
              {useTimeFilter && (
                <button
                  type="button"
                  onClick={() => setUseTimeFilter(false)}
                  className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Tampilkan Semua Jadwal Hari Ini
                </button>
              )}
            </div>
          ) : plan.requiresTransit ? (
            plan.transitOptions.map((option) => (
              <TransitTripCard
                key={`${option.leg1.trip.id}-${option.leg2.trip.id}`}
                option={option}
                dayType={dayType}
              />
            ))
          ) : (
            plan.directOptions.map((option) => (
              <DirectTripCard
                key={option.segment.trip.id}
                option={option}
                dayType={dayType}
              />
            ))
          )}
        </div>
      )}
    </section>
  );
}