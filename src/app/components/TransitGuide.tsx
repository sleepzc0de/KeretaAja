"use client";

import { useState } from "react";
import { STATION_MAP } from "@/lib/stations";
import type {
  JourneyLeg,
  RecommendedRoute,
  RouteFallbackInfo,
  ScheduleDto,
} from "@/lib/route-planner";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Info,
  Layers,
  MapPin,
  MessageSquare,
  Train,
} from "lucide-react";

interface TransitGuideProps {
  fallback: RouteFallbackInfo;
  activeTimeLabel: string;
  isAllHours: boolean;
  onShowAllHours: () => void;
  onResetFilters: () => void;
  onOpenTrain: (item: ScheduleDto) => void;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} mnt`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} jam` : `${h} jam ${m} mnt`;
}

function formatRelation(rel: string): string {
  const parts = rel.split("-").map((p) => p.trim());
  if (parts.length === 2) {
    return `${STATION_MAP[parts[0]] || parts[0]} → ${STATION_MAP[parts[1]] || parts[1]}`;
  }
  return rel;
}

function getCorridorColor(item: Pick<ScheduleDto, "line" | "viaRoute">): string {
  if (item.line === "RANGKASBITUNG") return "var(--corridor-rangkas)";
  if (item.line === "BOGOR") {
    return item.viaRoute === "Cabang Nambo"
      ? "var(--corridor-purple)"
      : "var(--corridor-orange)";
  }
  if (item.viaRoute === "Via Pasar Senen") return "var(--corridor-green)";
  if (item.viaRoute === "Jalur Utama (Lokal)") return "var(--corridor-orange)";
  return "var(--corridor-blue)";
}

function getDirectionText(direction: ScheduleDto["direction"]): string {
  if (direction === "KE_BOGOR") return "Arah Depok / Bogor / Nambo";
  if (direction === "KE_CIKARANG") return "Arah Bekasi / Cikarang";
  if (direction === "KE_RANGKASBITUNG") return "Arah Serpong / Rangkasbitung";
  return "Arah Jakarta / Tanah Abang";
}

function RouteLegCard({
  leg,
  stepNumber,
  onOpenTrain,
}: {
  leg: JourneyLeg;
  stepNumber: number;
  onOpenTrain: (item: ScheduleDto) => void;
}) {
  const [showStops, setShowStops] = useState(false);
  const color = getCorridorColor(leg.schedule);

  return (
    <div
      className="rounded-xl p-3 border space-y-2.5"
      style={{
        backgroundColor: "var(--bg-main)",
        borderColor: "var(--border-soft)",
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: color,
                color: "#FFFFFF",
              }}
            >
              Langkah {stepNumber}
            </span>
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: "rgba(91, 143, 185, 0.14)",
                color: "var(--accent-primary)",
              }}
            >
              KA {leg.schedule.trainNumber}
            </span>
            <span
              className="text-[11px] px-2 py-0.5 rounded-full inline-flex items-center gap-1"
              style={{
                backgroundColor: "var(--status-safe-bg)",
                color: "var(--status-safe-text)",
              }}
            >
              <Layers className="w-3 h-3" />
              {leg.schedule.carCount} gerbong
            </span>
          </div>

          <p className="text-[13px] sm:text-xs font-semibold leading-snug">
            Naik dari {leg.fromName} ({leg.fromCode}) → Turun di {leg.toName} ({leg.toCode})
          </p>
          <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
            Relasi {formatRelation(leg.schedule.relation)} • {leg.schedule.viaRoute} •{" "}
            {getDirectionText(leg.schedule.direction)}
          </p>
        </div>

        <div
          className="flex items-baseline justify-between sm:block sm:text-right shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0"
          style={{ borderColor: "var(--border-soft)" }}
        >
          <p className="text-sm font-bold tabular-nums" style={{ color: "var(--accent-primary)" }}>
            {leg.fromTime} – {leg.toTime}
          </p>
          <p className="text-[11px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
            {leg.stopCount} stasiun • ~{formatDuration(leg.durationMinutes)}
          </p>
        </div>
      </div>

      {leg.schedule.notes && (
        <div
          className="px-2.5 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1.5"
          style={{
            backgroundColor: "var(--status-warn-bg)",
            color: "var(--status-warn-text)",
          }}
        >
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>{leg.schedule.notes}</span>
        </div>
      )}

      {leg.schedule.skippedPasarSenen && (
        <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
          * Kereta ini melewati langsung (tidak berhenti) di Stasiun Pasar Senen (PSE).
        </p>
      )}

      <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => setShowStops((prev) => !prev)}
          className="inline-flex items-center justify-center gap-1 text-xs sm:text-[11px] font-medium px-3 py-2 min-h-[38px] sm:min-h-0 sm:px-2.5 sm:py-1 rounded-lg border active:scale-[0.98] cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-soft)",
            color: "var(--text-secondary)",
          }}
        >
          {showStops ? "Sembunyikan stasiun" : `Lihat ${leg.segmentStops.length} stasiun rute ini`}
          <ChevronDown
            className={`w-3.5 h-3.5 sm:w-3 sm:h-3 transition-transform ${showStops ? "rotate-180" : ""}`}
          />
        </button>

        <button
          type="button"
          onClick={() => onOpenTrain(leg.schedule)}
          className="inline-flex items-center justify-center gap-1 text-xs sm:text-[11px] font-medium px-3 py-2 min-h-[38px] sm:min-h-0 sm:px-2.5 sm:py-1 rounded-lg border active:scale-[0.98] cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-soft)",
            color: "var(--accent-primary)",
          }}
        >
          <MessageSquare className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
          Detail & Komentar ({leg.schedule.commentCount})
        </button>
      </div>

      {showStops && (
        <div
          className="pt-2 mt-1 border-t space-y-1.5"
          style={{ borderColor: "var(--border-soft)" }}
        >
          {leg.segmentStops.map((stop, idx) => {
            const isEdge = idx === 0 || idx === leg.segmentStops.length - 1;
            return (
              <div key={stop.stationCode} className="flex items-center gap-2.5 text-xs">
                <span className="w-11 tabular-nums font-semibold shrink-0">
                  {stop.departureTime}
                </span>
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isEdge ? color : "var(--base-map)",
                  }}
                />
                <span className={isEdge ? "font-semibold" : ""}>
                  {stop.stationName}{" "}
                  <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                    ({stop.stationCode})
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RecommendedRouteCard({
  route,
  index,
  onOpenTrain,
}: {
  route: RecommendedRoute;
  index: number;
  onOpenTrain: (item: ScheduleDto) => void;
}) {
  return (
    <article
      className="rounded-2xl p-3.5 sm:p-4 border space-y-3"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-soft)",
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold">Opsi {index + 1}</span>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: "rgba(91, 143, 185, 0.14)",
                color: "var(--accent-primary)",
              }}
            >
              <ArrowLeftRight className="w-3 h-3" />
              {route.transferCount}x Transit
            </span>
          </div>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            {route.transferSummary}
          </p>
        </div>

        <div className="flex items-baseline justify-between sm:block sm:text-right">
          <p
            className="text-base font-bold tabular-nums leading-tight"
            style={{ color: "var(--accent-primary)" }}
          >
            {route.departureTime} → {route.arrivalTime}
          </p>
          <p className="text-[11px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
            Total ~{formatDuration(route.totalDurationMinutes)} (tunggu{" "}
            {route.totalWaitMinutes} mnt)
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {route.legs.map((leg, legIdx) => {
          const transfer = route.transfers[legIdx];
          return (
            <div key={`${route.id}-${leg.schedule.id}-${legIdx}`} className="space-y-2.5">
              <RouteLegCard
                leg={leg}
                stepNumber={legIdx + 1}
                onOpenTrain={onOpenTrain}
              />

              {transfer && (
                <div
                  className="rounded-xl px-3 py-2.5 border flex items-start gap-2.5 text-xs"
                  style={{
                    backgroundColor: transfer.isTightTransfer
                      ? "var(--status-warn-bg)"
                      : "rgba(91, 143, 185, 0.08)",
                    borderColor: transfer.isTightTransfer
                      ? "var(--status-warn-text)"
                      : "var(--border-soft)",
                    color: transfer.isTightTransfer
                      ? "var(--status-warn-text)"
                      : "var(--text-primary)",
                  }}
                >
                  {transfer.isTightTransfer ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <Clock
                      className="w-4 h-4 shrink-0 mt-0.5"
                      style={{ color: "var(--accent-primary)" }}
                    />
                  )}
                  <div className="space-y-0.5 leading-relaxed">
                    <p className="font-semibold">
                      Transit di Stasiun {transfer.stationName} ({transfer.stationCode}) •
                      Tunggu ~{transfer.waitMinutes} menit
                    </p>
                    <p
                      className="text-[11px]"
                      style={{
                        color: transfer.isTightTransfer
                          ? "var(--status-warn-text)"
                          : "var(--text-secondary)",
                      }}
                    >
                      Turun pukul {transfer.arrivalTime},{" "}
                      <strong>jangan tap out / keluar gate</strong>. Ikuti papan
                      arah menuju kereta lanjutan pukul {transfer.nextDepartureTime}.
                      {transfer.isTightTransfer &&
                        " Waktu tunggu agak singkat — segera pindah peron atau ambil kereta berikutnya jika tertinggal."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div
        className="flex items-start gap-2 text-xs font-medium px-1 pt-0.5"
        style={{ color: "var(--status-safe-text)" }}
      >
        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>
          Tiba di Stasiun {route.legs[route.legs.length - 1].toName} (
          {route.legs[route.legs.length - 1].toCode}) pukul {route.arrivalTime}, lalu
          silakan tap out di gate keluar.
        </span>
      </div>
    </article>
  );
}

function DirectSuggestionList({
  items,
  onOpenTrain,
}: {
  items: ScheduleDto[];
  onOpenTrain: (item: ScheduleDto) => void;
}) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onOpenTrain(item)}
          className="w-full text-left rounded-2xl p-3.5 border flex items-center justify-between gap-2 active:scale-[0.99] transition cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-1.5 h-9 rounded-full shrink-0"
              style={{ backgroundColor: getCorridorColor(item) }}
            />
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">
                {formatRelation(item.relation)}
              </p>
              <p className="text-xs mt-0.5 truncate" style={{ color: "var(--text-secondary)" }}>
                KA {item.trainNumber} • {item.viaRoute}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <p
                className="font-bold text-sm tabular-nums"
                style={{ color: "var(--accent-primary)" }}
              >
                {item.summaryTime}
              </p>
              <p className="text-[11px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
                Tiba {item.arrivalTime}
              </p>
            </div>
            <ChevronRight className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
          </div>
        </button>
      ))}
    </div>
  );
}

export default function TransitGuide({
  fallback,
  activeTimeLabel,
  isAllHours,
  onShowAllHours,
  onResetFilters,
  onOpenTrain,
}: TransitGuideProps) {
  const fromLabel = `${fallback.fromName} (${fallback.fromCode})`;
  const toLabel = `${fallback.toName} (${fallback.toCode})`;

  if (fallback.reason === "SAME_STATION") {
    return (
      <div
        className="rounded-2xl p-6 text-center border space-y-2 text-sm"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-soft)",
          color: "var(--text-secondary)",
        }}
      >
        <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
          Stasiun asal dan tujuan masih sama
        </p>
        <p className="text-xs">
          Kamu memilih {fromLabel} untuk keberangkatan dan tujuan. Pilih stasiun tujuan
          yang berbeda untuk melihat rute KRL.
        </p>
      </div>
    );
  }

  if (fallback.reason === "FILTER_MISMATCH") {
    return (
      <div className="space-y-3">
        <div
          className="rounded-2xl p-4 border space-y-3"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div className="flex items-start gap-2.5">
            <Info
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: "var(--accent-primary)" }}
            />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                Sebenarnya ada rute langsung ke {fallback.toName}
              </p>
              <p style={{ color: "var(--text-secondary)" }}>
                Jadwal dari {fromLabel} ke {toLabel} tidak muncul karena filter{" "}
                <strong>Lin / Arah</strong> yang sedang aktif tidak cocok dengan arah
                keretanya.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className="w-full sm:w-auto text-xs font-semibold px-4 py-2.5 min-h-[42px] sm:min-h-0 sm:px-3.5 sm:py-2 rounded-xl active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-fg)",
            }}
          >
            Tampilkan Semua Lin & Arah
          </button>
        </div>

        <DirectSuggestionList
          items={fallback.directSuggestions}
          onOpenTrain={onOpenTrain}
        />
      </div>
    );
  }

  if (fallback.reason === "OUTSIDE_TIME_WINDOW") {
    return (
      <div className="space-y-3">
        <div
          className="rounded-2xl p-4 border space-y-3"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div className="flex items-start gap-2.5">
            <Clock
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: "var(--accent-primary)" }}
            />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                Ada rute langsung, tetapi di luar jam {activeTimeLabel}
              </p>
              <p style={{ color: "var(--text-secondary)" }}>
                Tenang, kereta langsung dari {fromLabel} ke {toLabel} tersedia pada jam
                lain. Berikut contoh keberangkatan yang tersedia di database:
              </p>
            </div>
          </div>

          {!isAllHours && (
            <button
              type="button"
              onClick={onShowAllHours}
              className="w-full sm:w-auto text-xs font-semibold px-4 py-2.5 min-h-[42px] sm:min-h-0 sm:px-3.5 sm:py-2 rounded-xl active:scale-[0.98] cursor-pointer"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-fg)",
              }}
            >
              Tampilkan Semua Jam
            </button>
          )}
        </div>

        {fallback.directSuggestions.length > 0 && (
          <DirectSuggestionList
            items={fallback.directSuggestions}
            onOpenTrain={onOpenTrain}
          />
        )}

        {fallback.recommendedRoutes.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <p className="text-xs font-semibold px-1">
              Atau alternatif transit di rentang {activeTimeLabel}:
            </p>
            {fallback.recommendedRoutes.map((route, idx) => (
              <RecommendedRouteCard
                key={route.id}
                route={route}
                index={idx}
                onOpenTrain={onOpenTrain}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (fallback.reason === "TRANSIT_REQUIRED") {
    return (
      <div className="space-y-3">
        <div
          className="rounded-2xl p-3.5 sm:p-4 border space-y-3"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div className="flex items-start gap-2.5">
            <div
              className="p-2 rounded-xl shrink-0"
              style={{
                backgroundColor: "rgba(91, 143, 185, 0.14)",
                color: "var(--accent-primary)",
              }}
            >
              <Train className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold leading-snug">
                Tidak ada kereta langsung — ikuti panduan transit ini
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Dari <strong>{fromLabel}</strong> ke <strong>{toLabel}</strong> kamu
                perlu berpindah kereta{" "}
                <strong>{fallback.recommendedRoutes[0]?.transferCount || 1} kali</strong>.
                {fallback.routeWindow === "ALL_DAY" && !isAllHours && (
                  <>
                    {" "}
                    Belum ada kombinasi di rentang <strong>{activeTimeLabel}</strong>,
                    jadi berikut contoh rute transit dari jadwal lain yang tersedia:
                  </>
                )}
              </p>
            </div>
          </div>

          <div
            className="rounded-xl p-3 space-y-1.5 text-[11px]"
            style={{
              backgroundColor: "var(--bg-main)",
              color: "var(--text-secondary)",
            }}
          >
            <p className="font-semibold text-xs" style={{ color: "var(--text-primary)" }}>
              Tips singkat agar tidak tersesat:
            </p>
            <p className="flex items-start gap-1.5">
              <CheckCircle2
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                style={{ color: "var(--status-safe-text)" }}
              />
              <span>
                Saat transit, <strong>jangan tap out / keluar gate</strong> supaya tarif
                tetap dihitung satu perjalanan.
              </span>
            </p>
            <p className="flex items-start gap-1.5">
              <CheckCircle2
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                style={{ color: "var(--status-safe-text)" }}
              />
              <span>
                Cocokkan <strong>arah tujuan akhir & papan informasi peron</strong>{" "}
                sebelum naik kereta lanjutan; bila ragu, tanya petugas di peron.
              </span>
            </p>
            <p className="flex items-start gap-1.5">
              <CheckCircle2
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                style={{ color: "var(--status-safe-text)" }}
              />
              <span>
                Nomor peron dapat berubah sewaktu-waktu — selalu perhatikan layar
                kedatangan atau pengumuman suara di stasiun.
              </span>
            </p>
          </div>

          {fallback.routeWindow === "ALL_DAY" && !isAllHours && (
            <button
              type="button"
              onClick={onShowAllHours}
              className="w-full sm:w-auto text-xs font-semibold px-4 py-2.5 min-h-[42px] sm:min-h-0 sm:px-3.5 sm:py-2 rounded-xl active:scale-[0.98] cursor-pointer"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-fg)",
              }}
            >
              Ubah Filter ke Semua Jam
            </button>
          )}
        </div>

        {fallback.recommendedRoutes.map((route, idx) => (
          <RecommendedRouteCard
            key={route.id}
            route={route}
            index={idx}
            onOpenTrain={onOpenTrain}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl p-5 sm:p-6 border space-y-3 text-sm"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-soft)",
      }}
    >
      <div className="space-y-1 text-center">
        <p className="font-semibold">
          Rute {fromLabel} → {toLabel} belum tersedia di data jadwal
        </p>
        <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Belum ada jadwal langsung maupun sambungan transit untuk kombinasi stasiun
          tersebut pada data yang tersimpan saat ini (bisa karena sebagian arah/jam
          belum selesai diinput).
        </p>
      </div>

      <div
        className="rounded-xl p-3 text-[11px] space-y-1"
        style={{
          backgroundColor: "var(--bg-main)",
          color: "var(--text-secondary)",
        }}
      >
        <p className="font-semibold text-xs" style={{ color: "var(--text-primary)" }}>
          Saran untuk pemula:
        </p>
        <p>
          • Cek peta rute KRL di dinding stasiun atau tanya petugas peron/loket untuk
          memastikan stasiun transit terdekat.
        </p>
        <p>
          • Jika pindah lin (mis. antara Lin Cikarang, Bogor, atau Rangkasbitung),
          biasanya transit melalui stasiun pertemuan seperti Manggarai (MRI) atau Tanah
          Abang (THB) tanpa keluar gate.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row justify-center gap-2">
        {!isAllHours && (
          <button
            type="button"
            onClick={onShowAllHours}
            className="text-xs font-semibold px-4 py-2.5 min-h-[42px] sm:min-h-0 sm:px-3.5 sm:py-2 rounded-xl active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-fg)",
            }}
          >
            Tampilkan Semua Jam
          </button>
        )}
        <button
          type="button"
          onClick={onResetFilters}
          className="text-xs font-semibold px-4 py-2.5 min-h-[42px] sm:min-h-0 sm:px-3.5 sm:py-2 rounded-xl border active:scale-[0.98] cursor-pointer"
          style={{
            backgroundColor: "var(--bg-main)",
            borderColor: "var(--border-soft)",
            color: "var(--text-primary)",
          }}
        >
          Reset Lin & Arah
        </button>
      </div>
    </div>
  );
}