"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { MapPin, MessageCircle, Send } from "lucide-react";
import { STATION_MAP } from "@/lib/stations";

export interface CommentQuotaState {
  used: number;
  remaining: number;
  cooldownUntil: string | null;
  retryAfterSeconds: number;
}

interface TrainCommentItem {
  id: string;
  trainNumber: string;
  stationCode: string | null;
  author: string;
  line: string;
  message: string;
  createdAt: string;
  expiresAt: string;
}

const COOLDOWN_NOTIF_TEXT =
  "Sabar, tahan, tenangin dulu jempolnya yaa gaes :)";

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
  if (diffSec < 60) return `${diffSec} dtk`;
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}m ${secs}d`;
}

export default function TrainComments({
  trainNumber,
  relation,
  line,
  stationCode,
  initialQuota,
  onSyncMeta,
}: {
  trainNumber: string;
  relation: string;
  line: string;
  stationCode: string;
  initialQuota?: CommentQuotaState;
  onSyncMeta?: (
    trainNumber: string,
    activeCount: number,
    quota?: CommentQuotaState
  ) => void;
}) {
  const [comments, setComments] = useState<TrainCommentItem[]>([]);
  const [quota, setQuota] = useState<CommentQuotaState>(
    initialQuota ?? {
      used: 0,
      remaining: 3,
      cooldownUntil: null,
      retryAfterSeconds: 0,
    }
  );
  const [author, setAuthor] = useState("");
  const [message, setMessage] = useState("");
  const [tagCurrentStation, setTagCurrentStation] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialQuota) {
      setQuota(initialQuota);
    }
  }, [initialQuota]);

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

  const fetchTrainComments = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/comments?trainNumber=${encodeURIComponent(trainNumber)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      const list: TrainCommentItem[] = Array.isArray(data.comments)
        ? data.comments
        : [];
      setComments(list);
      if (data.quota) setQuota(data.quota);
      setNowMs(Date.now());
      onSyncMeta?.(trainNumber, list.length, data.quota);
    } catch {
      // Abaikan error polling sementara
    } finally {
      setLoading(false);
    }
  }, [trainNumber, onSyncMeta]);

  useEffect(() => {
    setLoading(true);
    fetchTrainComments();
    const poll = window.setInterval(fetchTrainComments, 12000);
    return () => window.clearInterval(poll);
  }, [fetchTrainComments]);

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
      setErrorMsg("Tulis info kondisi kereta minimal 2 karakter.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trainNumber,
          stationCode: tagCurrentStation ? stationCode : "",
          author: author.trim(),
          line,
          message: trimmed,
        }),
      });

      const data = await res.json();
      setNowMs(Date.now());
      if (data.quota) setQuota(data.quota);

      if (!res.ok) {
        if (res.status === 429) {
          showToast(data.error || COOLDOWN_NOTIF_TEXT);
          onSyncMeta?.(trainNumber, visibleComments.length, data.quota);
        } else {
          setErrorMsg(data.error || "Gagal mengirim komentar.");
        }
        return;
      }

      if (data.comment) {
        const nextList = [data.comment as TrainCommentItem, ...comments].slice(
          0,
          30
        );
        setComments(nextList);
        onSyncMeta?.(trainNumber, nextList.length, data.quota);
      }
      setMessage("");
    } catch {
      setErrorMsg("Koneksi bermasalah, silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const stationName = STATION_MAP[stationCode] ?? stationCode;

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

      <div className="mt-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-3">
        {/* Header Komentar Khusus KA */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <MessageCircle className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <p className="text-xs font-bold text-[var(--text-primary)]">
              Live Komen KA {trainNumber}{" "}
              <span className="font-normal text-[var(--text-secondary)]">
                ({relation})
              </span>
            </p>
          </div>

          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              isCooldown
                ? "bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]"
                : "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]"
            }`}
          >
            {isCooldown
              ? `Tunggu ${formatCountdown(cooldownSeconds)}`
              : `Kuota ${quota.remaining}/3 • Hilang 5 mnt`}
          </span>
        </div>

        {/* Daftar Komentar Aktif (5 Menit) */}
        <div className="mt-2.5 max-h-56 space-y-1.5 overflow-y-auto pr-1">
          {loading ? (
            <p className="py-3 text-center text-[11px] text-[var(--text-secondary)]">
              Memuat info KA {trainNumber}...
            </p>
          ) : visibleComments.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)]/50 py-3 text-center text-[11px] text-[var(--text-secondary)]">
              Belum ada laporan netizen untuk KA {trainNumber} dalam 5 menit
              terakhir.
            </p>
          ) : (
            visibleComments.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="truncate text-[11px] font-bold text-[var(--text-primary)]">
                      {item.author}
                    </span>
                    {item.stationCode && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[var(--accent-primary)]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]">
                        <MapPin className="h-2.5 w-2.5" />
                        {STATION_MAP[item.stationCode] ?? item.stationCode}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[var(--text-secondary)]">
                    -{formatRemainingLive(item.expiresAt, nowMs)}
                  </span>
                </div>
                <p className="mt-1 break-words text-xs leading-relaxed text-[var(--text-primary)]">
                  {item.message}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Form Input Fokus Per KA */}
        <form onSubmit={handleSubmit} className="mt-2.5 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              maxLength={30}
              disabled={submitting}
              placeholder="Nama (opsional)"
              className="h-8 w-full flex-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none sm:max-w-[180px]"
            />

            {stationCode && (
              <button
                type="button"
                onClick={() => setTagCurrentStation((prev) => !prev)}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition cursor-pointer ${
                  tagCurrentStation
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]"
                    : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
                title="Sertakan lokasi stasiun pada laporan Anda"
              >
                <MapPin className="h-3 w-3" />
                <span>
                  {tagCurrentStation ? `Di ${stationName}` : "Tanpa Stasiun"}
                </span>
              </button>
            )}
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={240}
              disabled={submitting}
              placeholder={
                isCooldown
                  ? `Tunggu ${formatCountdown(cooldownSeconds)} untuk komen lagi...`
                  : `Info kondisi KA ${trainNumber} (gerbong padat, AC, telat)...`
              }
              className="h-9 flex-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting || (!isCooldown && message.trim().length < 2)}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? "..." : "Kirim"}</span>
            </button>
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-[var(--status-alert-bg)] px-2.5 py-1 text-[11px] text-[var(--status-alert-text)]">
              {errorMsg}
            </p>
          )}

          {isCooldown && (
            <p className="rounded-lg bg-[var(--status-warn-bg)] px-2.5 py-1 text-[11px] text-[var(--status-warn-text)]">
              {COOLDOWN_NOTIF_TEXT} Tunggu{" "}
              <strong className="font-mono">
                {formatCountdown(cooldownSeconds)}
              </strong>{" "}
              lagi ya.
            </p>
          )}
        </form>
      </div>
    </>
  );
}