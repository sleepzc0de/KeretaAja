"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { KrlLine, STATION_MAP } from "@/lib/stations";
import StationSelect from "./StationSelect";

interface NetizenCommentItem {
  id: string;
  author: string;
  line: string;
  message: string;
  createdAt: string;
  expiresAt: string;
}

interface QuotaState {
  used: number;
  remaining: number;
  cooldownUntil: string | null;
  retryAfterSeconds: number;
}

const COOLDOWN_NOTIF_TEXT =
  "Sabar, tahan, tenangin dulu jempolnya yaa gaes :)";

const LINE_LABELS: Record<string, string> = {
  ALL: "Semua Lin",
  CIKARANG: "Lin Cikarang",
  BOGOR: "Lin Bogor",
  RANGKASBITUNG: "Lin Rangkasbitung",
  TANGERANG: "Lin Tangerang",
  TANJUNG_PRIOK: "Lin Tanjung Priok",
};

const VALID_LINES = new Set<string>([
  "ALL",
  "CIKARANG",
  "BOGOR",
  "RANGKASBITUNG",
  "TANGERANG",
  "TANJUNG_PRIOK",
]);

function toStationLineFilter(line: string): "ALL" | KrlLine {
  return VALID_LINES.has(line) ? (line as "ALL" | KrlLine) : "ALL";
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatRemainingLive(
  expiresAtIso: string,
  nowMs: number | null
): string {
  if (nowMs === null) return "baru saja";
  const diffSec = Math.max(
    0,
    Math.ceil((new Date(expiresAtIso).getTime() - nowMs) / 1000)
  );
  if (diffSec < 60) return `${diffSec} dtk lagi`;
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins} mnt ${secs} dtk`;
}

function parseStationTag(rawMessage: string): {
  stationCode: string | null;
  cleanMessage: string;
} {
  const match = rawMessage.match(/^\[([A-Z]{2,4})\]\s+([\s\S]+)$/);
  if (match && STATION_MAP[match[1]]) {
    return { stationCode: match[1], cleanMessage: match[2] };
  }
  return { stationCode: null, cleanMessage: rawMessage };
}

export default function NetizenComments({
  activeLine = "ALL",
  defaultStation = "",
}: {
  activeLine?: string;
  defaultStation?: string;
}) {
  const [comments, setComments] = useState<NetizenCommentItem[]>([]);
  const [quota, setQuota] = useState<QuotaState>({
    used: 0,
    remaining: 3,
    cooldownUntil: null,
    retryAfterSeconds: 0,
  });
  const [author, setAuthor] = useState("");
  const [message, setMessage] = useState("");
  const [selectedLine, setSelectedLine] = useState(activeLine);
  const [selectedStation, setSelectedStation] = useState(defaultStation);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedLine(activeLine);
  }, [activeLine]);

  useEffect(() => {
    if (defaultStation) {
      setSelectedStation(defaultStation);
    }
  }, [defaultStation]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((text: string) => {
    setToastMsg(text);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 4500);
  }, []);

  const fetchComments = useCallback(async () => {
    try {
      const qs =
        activeLine && activeLine !== "ALL"
          ? `?line=${encodeURIComponent(activeLine)}`
          : "";
      const res = await fetch(`/api/comments${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setComments(Array.isArray(data.comments) ? data.comments : []);
      if (data.quota) setQuota(data.quota);
      setNowMs(Date.now());
    } catch {
      // Abaikan error sementara saat polling
    } finally {
      setLoading(false);
    }
  }, [activeLine]);

  useEffect(() => {
    setLoading(true);
    fetchComments();
    const poll = window.setInterval(fetchComments, 15000);
    return () => window.clearInterval(poll);
  }, [fetchComments]);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const cooldownSeconds = quota.cooldownUntil
    ? nowMs !== null
      ? Math.max(
          0,
          Math.ceil((new Date(quota.cooldownUntil).getTime() - nowMs) / 1000)
        )
      : Math.max(0, quota.retryAfterSeconds)
    : 0;
  const isCooldown = cooldownSeconds > 0;

  const visibleComments =
    nowMs === null
      ? comments
      : comments.filter((c) => new Date(c.expiresAt).getTime() > nowMs);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (isCooldown) {
      showToast(COOLDOWN_NOTIF_TEXT);
      setErrorMsg(null);
      return;
    }

    const trimmed = message.trim();
    if (trimmed.length < 2) {
      setErrorMsg("Tulis keluh kesah atau info KRL minimal 2 karakter.");
      return;
    }

    const finalMessage = selectedStation
      ? `[${selectedStation}] ${trimmed}`.slice(0, 240)
      : trimmed.slice(0, 240);

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: author.trim(),
          line: selectedLine,
          message: finalMessage,
        }),
      });

      const data = await res.json();
      setNowMs(Date.now());
      if (data.quota) setQuota(data.quota);

      if (!res.ok) {
        if (res.status === 429) {
          showToast(data.error || COOLDOWN_NOTIF_TEXT);
        } else {
          setErrorMsg(data.error || "Gagal mengirim komentar.");
        }
        return;
      }

      if (data.comment) {
        setComments((prev) => [data.comment, ...prev].slice(0, 50));
      }
      setMessage("");
    } catch {
      setErrorMsg("Koneksi bermasalah, silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {toastMsg && (
        <div
          role="alert"
          className="fixed bottom-5 left-1/2 z-[110] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-[var(--bg-surface)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)] shadow-2xl"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]">
              ✋
            </span>
            <div>
              <p className="leading-snug">{toastMsg}</p>
              {isCooldown && (
                <p className="mt-0.5 text-[11px] font-normal text-[var(--text-secondary)]">
                  Bisa komen lagi dalam{" "}
                  <span className="font-mono font-semibold text-[var(--status-warn-text)]">
                    {formatCountdown(cooldownSeconds)}
                  </span>
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="shrink-0 rounded-md p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            ✕
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
              Info &amp; Keluh Kesah Netizen KRL (Live 5 Menit)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Komentar otomatis hilang setelah 5 menit agar info kondisi kereta
              selalu terbaru.
            </p>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              isCooldown
                ? "bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]"
                : "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]"
            }`}
          >
            {isCooldown
              ? `Tunggu ${formatCountdown(cooldownSeconds)}`
              : `Kuota: ${quota.remaining}/3 komen`}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              maxLength={30}
              disabled={submitting}
              placeholder="Nama / panggilan (opsional)"
              className="h-9 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
            />

            <select
              value={selectedLine}
              onChange={(e) => setSelectedLine(e.target.value)}
              disabled={submitting}
              aria-label="Pilih lin KRL"
              className="h-9 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
            >
              {Object.entries(LINE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            <StationSelect
              value={selectedStation}
              onChange={setSelectedStation}
              line={toStationLineFilter(selectedLine)}
              allowEmpty
              compact
              disabled={submitting}
              ariaLabel="Tag stasiun (opsional)"
              placeholder="Tag stasiun (opsional)"
              searchPlaceholder="Cari stasiun..."
            />
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={230}
              disabled={submitting}
              placeholder={
                isCooldown
                  ? `Tunggu ${formatCountdown(cooldownSeconds)} untuk komen lagi...`
                  : "Contoh: Peron 6 padat, KA 2005 baru masuk..."
              }
              className="flex-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={submitting || (!isCooldown && message.trim().length < 2)}
              className="shrink-0 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Mengirim..." : "Kirim"}
            </button>
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-[var(--status-alert-bg)] px-3 py-1.5 text-xs text-[var(--status-alert-text)]">
              {errorMsg}
            </p>
          )}

          {isCooldown && (
            <p className="rounded-lg bg-[var(--status-warn-bg)] px-3 py-1.5 text-xs text-[var(--status-warn-text)]">
              {COOLDOWN_NOTIF_TEXT} Tunggu{" "}
              <strong className="font-mono">
                {formatCountdown(cooldownSeconds)}
              </strong>{" "}
              lagi ya.
            </p>
          )}
        </form>

        <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
          {loading ? (
            <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
              Memuat laporan terbaru...
            </p>
          ) : visibleComments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border-soft)] py-6 text-center text-xs text-[var(--text-secondary)]">
              Belum ada laporan netizen dalam 5 menit terakhir.
            </p>
          ) : (
            visibleComments.map((item) => {
              const { stationCode, cleanMessage } = parseStationTag(
                item.message
              );
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                        {item.author}
                      </span>
                      {item.line !== "ALL" && (
                        <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                          {LINE_LABELS[item.line] ?? item.line}
                        </span>
                      )}
                      {stationCode && (
                        <span className="rounded-md bg-[var(--accent-primary)]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]">
                          {STATION_MAP[stationCode] ?? stationCode}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--text-secondary)]">
                      hilang dlm {formatRemainingLive(item.expiresAt, nowMs)}
                    </span>
                  </div>
                  <p className="mt-1 break-words text-xs leading-relaxed text-[var(--text-primary)]">
                    {cleanMessage}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </section>
    </>
  );
}