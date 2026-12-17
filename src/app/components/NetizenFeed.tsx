"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STATIONS, STATION_MAP } from "@/lib/stations";
import StationSelect from "./StationSelect";
import {
  MessageSquare,
  RefreshCw,
  Send,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Clock,
} from "lucide-react";

type ReportStatus = "AMAN" | "PADAT" | "GANGGUAN";

interface NetizenReportItem {
  id: string;
  stationCode: string;
  trainNumber: string | null;
  status: ReportStatus;
  message: string;
  createdAt: string;
  expiresAt?: string;
  station?: {
    code?: string;
    name: string;
  };
}

interface NetizenFeedProps {
  selectedStation?: string;
  /** Mengontrol apakah auto-polling aktif (nonaktif saat tab HP lain sedang dibuka) */
  enabled?: boolean;
}

const POLL_BASE_MS = 90_000;
const POLL_JITTER_MS = 15_000;
const STALE_REFETCH_MS = 60_000;

const STATUS_CONFIG: Record<
  ReportStatus,
  {
    label: string;
    bg: string;
    text: string;
    Icon: typeof CheckCircle2;
  }
> = {
  AMAN: {
    label: "Aman",
    bg: "var(--status-safe-bg)",
    text: "var(--status-safe-text)",
    Icon: CheckCircle2,
  },
  PADAT: {
    label: "Padat",
    bg: "var(--status-warn-bg)",
    text: "var(--status-warn-text)",
    Icon: AlertTriangle,
  },
  GANGGUAN: {
    label: "Gangguan",
    bg: "var(--status-alert-bg)",
    text: "var(--status-alert-text)",
    Icon: AlertOctagon,
  },
};

function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "-";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Baru saja";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NetizenFeed({
  selectedStation = "",
  enabled = true,
}: NetizenFeedProps) {
  const [stationCode, setStationCode] = useState(
    selectedStation && STATION_MAP[selectedStation] ? selectedStation : "MRI"
  );
  const [trainNumber, setTrainNumber] = useState("");
  const [status, setStatus] = useState<ReportStatus>("AMAN");
  const [message, setMessage] = useState("");

  const [reports, setReports] = useState<NetizenReportItem[]>([]);
  const [filterMode, setFilterMode] = useState<"ALL" | "STATION">("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const lastFetchedAtRef = useRef<number>(0);
  const activeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (selectedStation && STATION_MAP[selectedStation]) {
      setStationCode(selectedStation);
    }
  }, [selectedStation]);

  const fetchReports = useCallback(
    async (silent = false) => {
      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMsg(null);

      try {
        const params = new URLSearchParams();
        if (filterMode === "STATION" && selectedStation) {
          params.set("station", selectedStation);
        }
        const query = params.toString();
        const res = await fetch(`/api/reports${query ? `?${query}` : ""}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error("Gagal memuat laporan.");
        }

        const json = await res.json();
        if (!controller.signal.aborted) {
          const list: NetizenReportItem[] = Array.isArray(json)
            ? json
            : Array.isArray(json?.data)
              ? json.data
              : [];
          setReports(list);
          lastFetchedAtRef.current = Date.now();
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setErrorMsg("Tidak dapat memuat laporan netizen.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [filterMode, selectedStation]
  );

  // Ambil data pertama kali atau saat filter berubah
  useEffect(() => {
    if (!enabled) return;
    fetchReports(lastFetchedAtRef.current > 0);
    return () => {
      activeAbortRef.current?.abort();
    };
  }, [enabled, fetchReports]);

  // Polling cerdas dengan jitter acak dan hanya berjalan saat tab browser & panel aktif
  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleNext = () => {
      const delay = POLL_BASE_MS + Math.floor(Math.random() * POLL_JITTER_MS);
      timer = setTimeout(() => {
        if (document.visibilityState === "visible") {
          fetchReports(true);
        }
        scheduleNext();
      }, delay);
    };

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastFetchedAtRef.current > STALE_REFETCH_MS
      ) {
        fetchReports(true);
      }
    };

    scheduleNext();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled, fetchReports]);

  useEffect(() => {
    if (!formSuccess) return;
    const timer = setTimeout(() => setFormSuccess(null), 3500);
    return () => clearTimeout(timer);
  }, [formSuccess]);

  const displayedReports = useMemo(() => {
    if (filterMode === "STATION" && selectedStation) {
      return reports.filter((r) => r.stationCode === selectedStation);
    }
    return reports;
  }, [reports, filterMode, selectedStation]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmedMsg = message.trim();
    const trimmedTrain = trainNumber.trim();

    if (!stationCode) {
      setFormError("Pilih stasiun terlebih dahulu.");
      return;
    }
    if (trimmedMsg.length < 3) {
      setFormError("Pesan laporan minimal 3 karakter.");
      return;
    }
    if (trimmedMsg.length > 280) {
      setFormError("Pesan laporan maksimal 280 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stationCode,
          trainNumber: trimmedTrain || null,
          status,
          message: trimmedMsg,
        }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(json?.error || "Gagal mengirim laporan.");
      }

      setMessage("");
      setTrainNumber("");
      setStatus("AMAN");
      setFormSuccess("Laporan anonim berhasil dikirim.");
      await fetchReports(true);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal mengirim laporan."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="rounded-2xl border flex flex-col"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-soft)",
      }}
    >
      {/* Header Panel */}
      <div
        className="p-3.5 sm:p-4 border-b rounded-t-2xl flex items-center justify-between gap-2"
        style={{ borderColor: "var(--border-soft)" }}
      >
        <div className="flex items-center gap-2">
          <div
            className="p-1.5 rounded-lg"
            style={{
              backgroundColor: "rgba(91, 143, 185, 0.14)",
              color: "var(--accent-primary)",
            }}
          >
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold leading-tight">
              Pantauan Netizen
            </h2>
            <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
              Anonim • Aktif 24 jam
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchReports(true)}
          disabled={refreshing || loading}
          aria-label="Muat ulang laporan"
          className="p-2.5 sm:p-2 rounded-xl border active:scale-[0.96] cursor-pointer disabled:opacity-50"
          style={{
            backgroundColor: "var(--bg-main)",
            borderColor: "var(--border-soft)",
            color: "var(--text-primary)",
          }}
        >
          <RefreshCw
            className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      {/* Form Kirim Laporan Anonim */}
      <form
        onSubmit={handleSubmit}
        className="p-3.5 sm:p-4 border-b space-y-3"
        style={{ borderColor: "var(--border-soft)" }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_7.5rem] gap-2 items-center">
          <StationSelect
            stations={STATIONS}
            value={stationCode}
            onChange={setStationCode}
            compact
            ariaLabel="Pilih stasiun laporan"
            searchPlaceholder="Cari stasiun atau kode..."
          />

          <input
            type="text"
            value={trainNumber}
            onChange={(e) => setTrainNumber(e.target.value.toUpperCase())}
            placeholder="No. KA (opsional)"
            maxLength={10}
            aria-label="Nomor KA opsional"
            className="rounded-xl px-3 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 text-base sm:text-sm border outline-none"
            style={{
              backgroundColor: "var(--bg-main)",
              borderColor: "var(--border-soft)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        {/* Pilihan Status */}
        <div className="grid grid-cols-3 gap-2">
          {(["AMAN", "PADAT", "GANGGUAN"] as const).map((key) => {
            const cfg = STATUS_CONFIG[key];
            const Icon = cfg.Icon;
            const active = status === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatus(key)}
                className="flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 px-2 rounded-xl border transition active:scale-[0.98] cursor-pointer"
                style={{
                  backgroundColor: active ? cfg.bg : "var(--bg-main)",
                  color: active ? cfg.text : "var(--text-secondary)",
                  borderColor: active ? cfg.text : "var(--border-soft)",
                }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {cfg.label}
              </button>
            );
          })}
        </div>

        {/* Pesan */}
        <div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            maxLength={280}
            placeholder="Laporkan kondisi peron, kepadatan gerbong, atau keterlambatan..."
            className="w-full rounded-xl px-3 py-2.5 sm:py-2 text-base sm:text-sm border outline-none resize-none"
            style={{
              backgroundColor: "var(--bg-main)",
              borderColor: "var(--border-soft)",
              color: "var(--text-primary)",
            }}
          />
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span
              className="text-[11px] tabular-nums"
              style={{
                color:
                  message.length >= 260
                    ? "var(--status-alert-text)"
                    : "var(--text-secondary)",
              }}
            >
              {message.length}/280
            </span>

            <button
              type="submit"
              disabled={submitting || message.trim().length < 3}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:px-3.5 sm:py-2 rounded-xl transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-fg)",
              }}
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? "Mengirim..." : "Kirim Laporan"}
            </button>
          </div>
        </div>

        {formError && (
          <p
            className="text-xs px-3 py-2 rounded-xl"
            style={{
              backgroundColor: "var(--status-alert-bg)",
              color: "var(--status-alert-text)",
            }}
          >
            {formError}
          </p>
        )}

        {formSuccess && (
          <p
            className="text-xs px-3 py-2 rounded-xl"
            style={{
              backgroundColor: "var(--status-safe-bg)",
              color: "var(--status-safe-text)",
            }}
          >
            {formSuccess}
          </p>
        )}
      </form>

      {/* Filter Tampilan Feed */}
      {selectedStation && STATION_MAP[selectedStation] && (
        <div
          className="px-3.5 sm:px-4 py-2.5 border-b flex items-center gap-2"
          style={{ borderColor: "var(--border-soft)" }}
        >
          <button
            type="button"
            onClick={() => setFilterMode("ALL")}
            className="text-xs font-medium px-3 py-1.5 min-h-[36px] sm:min-h-0 sm:px-2.5 sm:py-1 rounded-lg border active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor:
                filterMode === "ALL" ? "var(--accent-primary)" : "var(--bg-main)",
              color:
                filterMode === "ALL" ? "var(--accent-fg)" : "var(--text-secondary)",
              borderColor:
                filterMode === "ALL" ? "var(--accent-primary)" : "var(--border-soft)",
            }}
          >
            Semua Stasiun
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("STATION")}
            className="text-xs font-medium px-3 py-1.5 min-h-[36px] sm:min-h-0 sm:px-2.5 sm:py-1 rounded-lg border active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor:
                filterMode === "STATION"
                  ? "var(--accent-primary)"
                  : "var(--bg-main)",
              color:
                filterMode === "STATION"
                  ? "var(--accent-fg)"
                  : "var(--text-secondary)",
              borderColor:
                filterMode === "STATION"
                  ? "var(--accent-primary)"
                  : "var(--border-soft)",
            }}
          >
            {selectedStation} saja
          </button>
        </div>
      )}

      {/* Daftar Laporan (scroll alami halaman di HP, scroll ringkas di desktop) */}
      <div className="p-3.5 sm:p-4 rounded-b-2xl space-y-2.5 lg:max-h-[28rem] lg:overflow-y-auto">
        {loading ? (
          <div className="space-y-2.5 py-1">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-xl p-3 border animate-pulse space-y-2"
                style={{
                  backgroundColor: "var(--bg-main)",
                  borderColor: "var(--border-soft)",
                }}
              >
                <div className="h-3.5 w-36 rounded bg-black/10 dark:bg-white/10" />
                <div className="h-3 w-full rounded bg-black/10 dark:bg-white/10" />
              </div>
            ))}
          </div>
        ) : errorMsg ? (
          <div
            className="text-center py-4 px-3 rounded-xl text-xs"
            style={{
              backgroundColor: "var(--status-alert-bg)",
              color: "var(--status-alert-text)",
            }}
          >
            {errorMsg}
          </div>
        ) : displayedReports.length === 0 ? (
          <p
            className="text-center py-6 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            Belum ada laporan aktif dalam 24 jam terakhir
            {filterMode === "STATION" && selectedStation
              ? ` untuk ${STATION_MAP[selectedStation] || selectedStation}.`
              : "."}
          </p>
        ) : (
          displayedReports.map((report) => {
            const cfg = STATUS_CONFIG[report.status] || STATUS_CONFIG.AMAN;
            const Icon = cfg.Icon;
            const stationName =
              report.station?.name ||
              STATION_MAP[report.stationCode] ||
              report.stationCode;

            return (
              <article
                key={report.id}
                className="rounded-xl p-3 border space-y-1.5"
                style={{
                  backgroundColor: "var(--bg-main)",
                  borderColor: "var(--border-soft)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: cfg.bg, color: cfg.text }}
                    >
                      <Icon className="w-3 h-3" />
                      {cfg.label}
                    </span>

                    <span className="text-xs font-semibold">
                      {stationName} ({report.stationCode})
                    </span>

                    {report.trainNumber && (
                      <span
                        className="text-[11px] font-medium px-2 py-0.5 rounded-full border"
                        style={{
                          borderColor: "var(--border-soft)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        KA {report.trainNumber}
                      </span>
                    )}
                  </div>

                  <span
                    className="inline-flex items-center gap-1 text-[11px] tabular-nums"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <Clock className="w-3 h-3" />
                    {formatRelativeTime(report.createdAt)}
                  </span>
                </div>

                <p className="text-[13px] sm:text-xs leading-relaxed whitespace-pre-wrap break-words">
                  {report.message}
                </p>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}