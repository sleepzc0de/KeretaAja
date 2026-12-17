"use client";

import { useEffect, useState } from "react";

interface PaymentChannel {
  id: string;
  provider: string;
  type: string;
  accountNumber: string;
  formattedNumber: string;
  badgeBg: string;
  badgeText: string;
}

const PAYMENT_CHANNELS: readonly PaymentChannel[] = [
  {
    id: "dana",
    provider: "DANA",
    type: "E-Wallet",
    accountNumber: "082211581510",
    formattedNumber: "0822-1158-1510",
    badgeBg: "bg-sky-500/15",
    badgeText: "text-sky-600 dark:text-sky-400",
  },
  {
    id: "seabank",
    provider: "SeaBank",
    type: "Transfer Bank",
    accountNumber: "901959099228",
    formattedNumber: "9019 5909 9228",
    badgeBg: "bg-orange-500/15",
    badgeText: "text-orange-600 dark:text-orange-400",
  },
];

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Lanjut ke fallback di bawah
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
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-xs transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] active:scale-[0.98] cursor-pointer"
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

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="donate-modal-title"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 text-[var(--text-primary)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="donate-modal-title"
                  className="text-base font-bold tracking-tight"
                >
                  Dukung Pengembangan Aplikasi
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Bantu jaga server &amp; pembaruan jadwal KRL tetap aktif dan
                  gratis. Terima kasih atas dukungannya!
                </p>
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

            <div className="mt-4 space-y-3">
              {PAYMENT_CHANNELS.map((channel) => {
                const isCopied = copiedId === channel.id;

                return (
                  <div
                    key={channel.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${channel.badgeBg} ${channel.badgeText}`}
                        >
                          {channel.provider}
                        </span>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          {channel.type}
                        </span>
                      </div>
                      <p className="mt-1.5 font-mono text-sm font-semibold tracking-wider text-[var(--text-primary)] select-all">
                        {channel.formattedNumber}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopy(channel)}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition active:scale-[0.97] cursor-pointer ${
                        isCopied
                          ? "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]"
                          : "bg-[var(--accent-primary)] text-[var(--accent-fg)] hover:opacity-90"
                      }`}
                    >
                      {isCopied ? "Tersalin ✓" : "Salin"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--border-soft)] pt-3">
              <span className="text-[11px] text-[var(--text-secondary)]">
                Klik tombol Salin untuk menyalin nomor tanpa tanda hubung.
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-[var(--border-soft)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}