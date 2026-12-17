"use client";

import { useEffect, useState } from "react";
import { Clock, Lock, Send } from "lucide-react";

interface RouteCommentItem {
  id: string;
  trainId: number;
  displayName: string | null;
  message: string;
  createdAt: string;
}

interface QuotaState {
  used: number;
  max: number;
  remaining: number;
}

interface RouteCommentsProps {
  trainId: number;
  trainNumber: string;
  onCommentCountChange?: (trainId: number, newCount: number) => void;
}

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
    timeZone: "Asia/Jakarta",
  });
}

export default function RouteComments({
  trainId,
  trainNumber,
  onCommentCountChange,
}: RouteCommentsProps) {
  const [comments, setComments] = useState<RouteCommentItem[]>([]);
  const [quota, setQuota] = useState<QuotaState>({ used: 0, max: 3, remaining: 3 });
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadComments = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/routes/${trainId}/comments`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error("Gagal memuat komentar.");
        }
        const json = await res.json();
        if (!controller.signal.aborted) {
          setComments(Array.isArray(json.data) ? json.data : []);
          if (json.quota) setQuota(json.quota);
          if (typeof json.totalComments === "number") {
            onCommentCountChange?.(trainId, json.totalComments);
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setErrorMsg("Tidak dapat memuat komentar untuk rute ini.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadComments();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trainId]);

  useEffect(() => {
    if (!formSuccess) return;
    const timer = setTimeout(() => setFormSuccess(null), 3500);
    return () => clearTimeout(timer);
  }, [formSuccess]);

  const isExhausted = quota.remaining <= 0;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isExhausted) return;

    setFormError(null);
    setFormSuccess(null);

    const trimmedMsg = message.trim();
    const trimmedName = displayName.trim();

    if (trimmedMsg.length < 3) {
      setFormError("Komentar minimal 3 karakter.");
      return;
    }
    if (trimmedMsg.length > 280) {
      setFormError("Komentar maksimal 280 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/routes/${trainId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: trimmedName || null,
          message: trimmedMsg,
        }),
      });

      const json = await res.json().catch(() => null);

      if (json?.quota) {
        setQuota(json.quota);
      }

      if (!res.ok) {
        throw new Error(json?.error || "Gagal mengirim komentar.");
      }

      if (json?.data) {
        setComments((prev) => [json.data, ...prev]);
        onCommentCountChange?.(
          trainId,
          typeof json.totalComments === "number"
            ? json.totalComments
            : comments.length + 1
        );
      }

      setMessage("");
      setFormSuccess("Komentar berhasil dikirim.");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal mengirim komentar."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
          Keluh kesah & info rute KA {trainNumber}
        </p>
        <span
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full tabular-nums shrink-0"
          style={{
            backgroundColor: isExhausted
              ? "var(--status-alert-bg)"
              : quota.remaining === 1
                ? "var(--status-warn-bg)"
                : "var(--status-safe-bg)",
            color: isExhausted
              ? "var(--status-alert-text)"
              : quota.remaining === 1
                ? "var(--status-warn-text)"
                : "var(--status-safe-text)",
          }}
        >
          Sisa kuota: {quota.remaining}/{quota.max}
        </span>
      </div>

      {isExhausted ? (
        <div
          className="rounded-xl p-3.5 border flex items-start gap-2.5 text-xs"
          style={{
            backgroundColor: "var(--status-alert-bg)",
            borderColor: "var(--status-alert-text)",
            color: "var(--status-alert-text)",
          }}
        >
          <Lock className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Kuota komentar Anda sudah habis ({quota.used}/{quota.max}). Untuk
            mencegah spam, setiap pengguna hanya dapat mengirim maksimal{" "}
            {quota.max} komentar.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl p-3 border space-y-2.5"
          style={{
            backgroundColor: "var(--bg-main)",
            borderColor: "var(--border-soft)",
          }}
        >
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={40}
            placeholder="Nama panggilan (opsional, default: Anonim)"
            aria-label="Nama panggilan opsional"
            className="w-full rounded-xl px-3 py-2.5 sm:py-2 text-base sm:text-xs border outline-none"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-soft)",
              color: "var(--text-primary)",
            }}
          />

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            maxLength={280}
            placeholder={`Tulis komentar atau keluh kesah seputar KA ${trainNumber}...`}
            className="w-full rounded-xl px-3 py-2.5 sm:py-2 text-base sm:text-xs border outline-none resize-none"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-soft)",
              color: "var(--text-primary)",
            }}
          />

          <div className="flex items-center justify-between gap-2">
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
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2.5 min-h-[42px] sm:min-h-0 sm:px-3.5 sm:py-2 rounded-xl transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-fg)",
              }}
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? "Mengirim..." : "Kirim Komentar"}
            </button>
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
      )}

      <div className="space-y-2.5">
        {loading ? (
          <div className="space-y-2.5 py-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="rounded-xl p-3 border animate-pulse space-y-2"
                style={{
                  backgroundColor: "var(--bg-main)",
                  borderColor: "var(--border-soft)",
                }}
              >
                <div className="h-3 w-28 rounded bg-black/10 dark:bg-white/10" />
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
        ) : comments.length === 0 ? (
          <p
            className="text-center py-6 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            Belum ada komentar pada rute KA {trainNumber}.
          </p>
        ) : (
          comments.map((comment) => (
            <article
              key={comment.id}
              className="rounded-xl p-3 border space-y-1.5"
              style={{
                backgroundColor: "var(--bg-main)",
                borderColor: "var(--border-soft)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold truncate">
                  {comment.displayName || "Penumpang Anonim"}
                </span>
                <span
                  className="inline-flex items-center gap-1 text-[11px] shrink-0 tabular-nums"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <Clock className="w-3 h-3" />
                  {formatRelativeTime(comment.createdAt)}
                </span>
              </div>
              <p className="text-[13px] sm:text-xs leading-relaxed whitespace-pre-wrap break-words">
                {comment.message}
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}