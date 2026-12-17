"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

interface PaymentChannel {
  id: string;
  provider: string;
  type: string;
  accountName: string;
  accountNumber: string;
  formattedNumber: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

const PAYMENT_CHANNELS: readonly PaymentChannel[] = [
  {
    id: "dana",
    provider: "DANA",
    type: "E-Wallet",
    accountName: "Auliya Putra Azhari",
    accountNumber: "082211581510",
    formattedNumber: "0822-1158-1510",
    accentBg: "bg-sky-500/12",
    accentText: "text-sky-600 dark:text-sky-400",
    accentBorder: "border-sky-500/20",
  },
  {
    id: "seabank",
    provider: "SeaBank",
    type: "Transfer Bank",
    accountName: "Auliya Putra Azhari",
    accountNumber: "901959099228",
    formattedNumber: "9019 5909 9228",
    accentBg: "bg-orange-500/12",
    accentText: "text-orange-600 dark:text-orange-400",
    accentBorder: "border-orange-500/20",
  },
];

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Lanjut ke fallback textarea
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function DonateButton() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleCopy = async (channel: PaymentChannel) => {
    const success = await copyText(channel.accountNumber);
    if (success) {
      setCopiedId(channel.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === channel.id ? null : prev));
      }, 2000);
    }
  };

  const modalContent = open ? (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="donate-modal-title"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-soft)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-500">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
              </svg>
            </div>
            <div>
              <h2
                id="donate-modal-title"
                className="text-base font-bold tracking-tight"
              >
                Dukung Pengembangan Aplikasi
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Bantu jaga server &amp; pembaruan jadwal KRL tetap aktif dan
                gratis untuk semua pengguna.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Tutup modal donasi"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5"
            >
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>

        {/* Body Modal */}
        <div className="space-y-3 p-5">
          {PAYMENT_CHANNELS.map((channel) => {
            const isCopied = copiedId === channel.id;

            return (
              <div
                key={channel.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-4 transition hover:border-[var(--accent-primary)]/50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wide ${channel.accentBg} ${channel.accentText} ${channel.accentBorder}`}
                    >
                      {channel.provider}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {channel.type}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-base font-bold tracking-wider text-[var(--text-primary)] select-all">
                    {channel.formattedNumber}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    a.n.{" "}
                    <span className="font-medium text-[var(--text-primary)]">
                      {channel.accountName}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(channel)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition active:scale-[0.97] cursor-pointer ${
                    isCopied
                      ? "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]"
                      : "bg-[var(--accent-primary)] text-[var(--accent-fg)] hover:opacity-90"
                  }`}
                >
                  {isCopied ? (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-3.5 w-3.5"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-3.5 w-3.5"
                      >
                        <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
                        <path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z" />
                      </svg>
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer Modal */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-soft)] bg-[var(--bg-main)]/60 px-5 py-3">
          <span className="text-[11px] text-[var(--text-secondary)]">
            Terima kasih atas dukungan Anda 🙏
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] shadow-xs transition hover:border-rose-400/60 hover:text-rose-600 dark:hover:text-rose-400 active:scale-[0.98] cursor-pointer"
        aria-label="Dukung pengembangan aplikasi"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-3.5 w-3.5 text-rose-500"
          aria-hidden="true"
        >
          <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
        </svg>
        <span>Donasi</span>
      </button>

      {mounted && modalContent ? createPortal(modalContent, document.body) : null}
    </>
  );
}