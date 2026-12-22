"use client";

import { useEffect, useState } from "react";
import {
  STATION_BUFFER_MINUTES,
  TRAVEL_TIME_PRESETS,
  calculateDepartureRecommendation,
  formatDurationLabel,
  getNowWibServiceMinutes,
} from "@/lib/departure-recommendation";

const STORAGE_KEY = "krl_travel_minutes_to_station";

export function useDeparturePrep(defaultMinutes = 15) {
  const [travelMinutes, setTravelMinutes] = useState<number>(defaultMinutes);
  const [nowServiceMinutes, setNowServiceMinutes] = useState<number | null>(
    null
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 120) {
          setTravelMinutes(parsed);
        }
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }

    const updateClock = () => {
      setNowServiceMinutes(getNowWibServiceMinutes());
    };

    updateClock();
    const timer = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const updateTravelMinutes = (minutes: number) => {
    const clamped = Math.max(5, Math.min(120, Math.round(minutes)));
    setTravelMinutes(clamped);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(clamped));
    } catch {
      // Abaikan
    }
  };

  return {
    travelMinutes,
    setTravelMinutes: updateTravelMinutes,
    nowServiceMinutes,
  };
}

interface BestTrainSummary {
  trainNumber: string;
  departureTime: string;
  relation?: string;
}

export function DeparturePrepBar({
  travelMinutes,
  onChangeTravelMinutes,
  nowServiceMinutes,
  bestTrain,
}: {
  travelMinutes: number;
  onChangeTravelMinutes: (minutes: number) => void;
  nowServiceMinutes: number | null;
  bestTrain: BestTrainSummary | null;
}) {
  const [customInput, setCustomInput] = useState(String(travelMinutes));

  useEffect(() => {
    setCustomInput(String(travelMinutes));
  }, [travelMinutes]);

  const bestRec =
    bestTrain && nowServiceMinutes !== null
      ? calculateDepartureRecommendation(
          bestTrain.departureTime,
          travelMinutes,
          nowServiceMinutes
        )
      : null;

  const commitCustomInput = () => {
    const parsed = Number(customInput);
    if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 120) {
      onChangeTravelMinutes(parsed);
    } else {
      setCustomInput(String(travelMinutes));
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-3.5 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold text-[var(--text-primary)]">
            Estimasi Waktu ke Stasiun
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Sudah termasuk +{STATION_BUFFER_MINUTES} menit untuk tap-in &amp;
            jalan ke peron.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TRAVEL_TIME_PRESETS.map((preset) => {
            const active = travelMinutes === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeTravelMinutes(preset)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[var(--accent-primary)] text-[var(--accent-fg)]"
                    : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {preset} mnt
              </button>
            );
          })}

          <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-main)] px-2 py-0.5 text-xs">
            <input
              type="number"
              min={5}
              max={120}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onBlur={commitCustomInput}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitCustomInput();
                }
              }}
              aria-label="Waktu tempuh kustom dalam menit"
              className="w-10 bg-transparent text-center font-mono text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
            />
            <span className="text-[10px] text-[var(--text-secondary)]">
              mnt
            </span>
          </div>
        </div>
      </div>

      {bestTrain && bestRec && (
        <div
          className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
            bestRec.status === "hurry"
              ? "bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]"
              : "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]"
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-bold">
              Rekomendasi Terdekat: KA {bestTrain.trainNumber} (
              {bestRec.trainTime})
            </span>
            <span className="opacity-90">
              • Berangkat maks{" "}
              <strong className="font-mono">{bestRec.leaveAt} WIB</strong>
            </span>
          </div>
          <span className="font-mono text-[11px] font-semibold">
            {bestRec.minutesUntilLeave <= 0
              ? "Berangkat sekarang!"
              : `${formatDurationLabel(bestRec.minutesUntilLeave)} lagi`}
          </span>
        </div>
      )}
    </div>
  );
}

export function DepartureRecommendationRow({
  departureTime,
  travelMinutes,
  nowServiceMinutes,
  isBestPick = false,
}: {
  departureTime: string;
  travelMinutes: number;
  nowServiceMinutes: number | null;
  isBestPick?: boolean;
}) {
  if (nowServiceMinutes === null) return null;

  const rec = calculateDepartureRecommendation(
    departureTime,
    travelMinutes,
    nowServiceMinutes
  );
  if (!rec) return null;

  const badgeStyle =
    rec.status === "recommended"
      ? "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]"
      : rec.status === "hurry"
        ? "bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]"
        : "bg-[var(--status-alert-bg)] text-[var(--status-alert-text)]";

  return (
    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-soft)]/70 pt-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-1.5">
        {isBestPick && (
          <span className="rounded-md bg-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-fg)]">
            ★ Rekomendasi
          </span>
        )}
        <span
          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}
        >
          {rec.statusLabel}
        </span>

        {rec.status !== "departed" && (
          <span className="text-[var(--text-secondary)]">
            Berangkat maks{" "}
            <strong className="font-mono text-[var(--text-primary)]">
              {rec.leaveAt}
            </strong>{" "}
            <span className="hidden sm:inline">
              • Tiba stasiun{" "}
              <strong className="font-mono text-[var(--text-primary)]">
                {rec.arriveStationAt}
              </strong>
            </span>
          </span>
        )}
      </div>

      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
        {rec.status === "departed"
          ? "Sudah berangkat"
          : rec.status === "unrealistic"
            ? `Sisa ${formatDurationLabel(rec.minutesUntilTrain)}`
            : rec.minutesUntilLeave <= 0
              ? "Jalan sekarang!"
              : `Jalan ${formatDurationLabel(rec.minutesUntilLeave)} lagi`}
      </span>
    </div>
  );
}