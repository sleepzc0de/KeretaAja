"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import DonateButton from "./DonateButton";

interface TransportMode {
  id: "krl" | "krl-jogja" | "ka-bandara" | "whoosh" | "lrt" | "mrt";
  name: string;
  subtitle: string;
  routes: string;
  href?: string;
  ctaLabel?: string;
  ready: boolean;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

const TRANSPORT_MODES: readonly TransportMode[] = [
  {
    id: "krl",
    name: "KRL Jabodetabek",
    subtitle: "Commuter Line • GAPEKA 2026",
    routes: "Lin Cikarang, Bogor, Rangkasbitung, Tangerang & Tanjung Priok",
    href: "/krl",
    ctaLabel: "Buka Jadwal KRL Jabodetabek",
    ready: true,
    accentBg: "bg-sky-500/12",
    accentText: "text-sky-600 dark:text-sky-400",
    accentBorder: "border-sky-500/30",
  },
  {
    id: "whoosh",
    name: "Kereta Cepat WHOOSH",
    subtitle: "KCIC Jakarta–Bandung • 61 KA",
    routes: "Halim – Karawang – Padalarang – Tegalluar Summarecon",
    href: "/whoosh",
    ctaLabel: "Buka Jadwal WHOOSH",
    ready: true,
    accentBg: "bg-red-500/12",
    accentText: "text-red-600 dark:text-red-400",
    accentBorder: "border-red-500/30",
  },
  {
    id: "ka-bandara",
    name: "KA Bandara Soetta",
    subtitle: "Commuter Line Basoetta • GAPEKA 2026",
    routes:
      "Bogor – Depok Baru – Manggarai – BNI City – Duri – Batuceper – Bandara Soetta",
    href: "/bandara",
    ctaLabel: "Buka Jadwal KA Bandara",
    ready: true,
    accentBg: "bg-purple-500/12",
    accentText: "text-purple-600 dark:text-purple-400",
    accentBorder: "border-purple-500/30",
  },
  {
    id: "krl-jogja",
    name: "KRL Yogyakarta",
    subtitle: "Commuter Line Yogya–Solo • GAPEKA 2026",
    routes:
      "Yogyakarta – Lempuyangan – Klaten – Solo Balapan – Palur (13 Stasiun)",
    href: "/krl-jogja",
    ctaLabel: "Buka Jadwal KRL Yogyakarta",
    ready: true,
    accentBg: "bg-rose-500/12",
    accentText: "text-rose-600 dark:text-rose-400",
    accentBorder: "border-rose-500/30",
  },
  {
    id: "lrt",
    name: "LRT Jabodebek",
    subtitle: "Light Rail Transit • 431 KA PP",
    routes:
      "Lin Bekasi (Jati Mulya ⇄ Dukuh Atas) & Lin Cibubur (Harjamukti ⇄ Dukuh Atas)",
    href: "/lrt",
    ctaLabel: "Buka Jadwal LRT Jabodebek",
    ready: true,
    accentBg: "bg-amber-500/12",
    accentText: "text-amber-600 dark:text-amber-400",
    accentBorder: "border-amber-500/30",
  },
  {
    id: "mrt",
    name: "MRT Jakarta",
    subtitle: "Mass Rapid Transit",
    routes: "Lin Utara–Selatan (Lebak Bulus – Bundaran HI)",
    ready: false,
    accentBg: "bg-emerald-500/12",
    accentText: "text-emerald-600 dark:text-emerald-400",
    accentBorder: "border-emerald-500/25",
  },
];

function ModeIcon({ id }: { id: TransportMode["id"] }) {
  if (id === "ka-bandara") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6"
        aria-hidden="true"
      >
        <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
      </svg>
    );
  }

  if (id === "whoosh") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6"
        aria-hidden="true"
      >
        <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <rect x="4" y="3" width="16" height="16" rx="3" />
      <path d="M4 11h16" />
      <path d="M12 3v8" />
      <path d="m8 19-2 3" />
      <path d="m18 22-2-3" />
      <path d="M8 15h.01" />
      <path d="M16 15h.01" />
    </svg>
  );
}

export default function LandingHub() {
  const [isDark, setIsDark] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const htmlDark = document.documentElement.classList.contains("dark");
    setIsDark(htmlDark);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      window.localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // Abaikan jika storage diblokir
    }
  };

  const handleComingSoonClick = (name: string) => {
    setNotice(`Jadwal ${name} sedang disiapkan — Coming Soon!`);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-fg)] shadow-xs">
              <ModeIcon id="krl" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight tracking-tight">
                Jadwal Kereta Perkotaan &amp; Cepat
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Jabodetabek, Bandung (WHOOSH) &amp; Yogyakarta–Solo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <DonateButton />
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              aria-label="Ubah tema terang atau gelap"
              title="Ubah tema"
            >
              {isDark ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />5 Layanan
            Aktif • KRL Jabodetabek, WHOOSH, KA Bandara &amp; KRL Yogya
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
            Mau cek jadwal kereta apa hari ini?
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Pilih moda kereta di bawah ini. Jadwal{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              KRL Jabodetabek
            </strong>
            ,{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              Kereta Cepat WHOOSH
            </strong>
            ,{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              KA Bandara Soetta
            </strong>
            , dan{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              KRL Yogyakarta–Palur
            </strong>{" "}
            sudah tersedia lengkap.
          </p>
        </div>

        {/* Grid Pilihan Moda */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRANSPORT_MODES.map((mode) => {
            if (mode.ready && mode.href) {
              return (
                <Link
                  key={mode.id}
                  href={mode.href}
                  className="group relative flex flex-col justify-between rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-primary)] hover:shadow-lg"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl border ${mode.accentBg} ${mode.accentText} ${mode.accentBorder}`}
                      >
                        <ModeIcon id={mode.id} />
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-safe-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--status-safe-text)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        Tersedia
                      </span>
                    </div>

                    <h2 className="mt-4 text-lg font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition">
                      {mode.name}
                    </h2>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      {mode.subtitle}
                    </p>
                    <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {mode.routes}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border-soft)] pt-3.5 text-xs font-semibold text-[var(--accent-primary)]">
                    <span>{mode.ctaLabel ?? `Buka Jadwal ${mode.name}`}</span>
                    <span className="transition-transform group-hover:translate-x-1">
                      →
                    </span>
                  </div>
                </Link>
              );
            }

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => handleComingSoonClick(mode.name)}
                aria-disabled="true"
                className="relative flex flex-col justify-between rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)]/70 p-5 text-left opacity-80 transition hover:opacity-100 cursor-not-allowed"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl border grayscale-[35%] ${mode.accentBg} ${mode.accentText} ${mode.accentBorder}`}
                    >
                      <ModeIcon id={mode.id} />
                    </div>
                    <span className="inline-flex items-center rounded-full bg-[var(--status-warn-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--status-warn-text)]">
                      Coming Soon
                    </span>
                  </div>

                  <h2 className="mt-4 text-lg font-bold tracking-tight text-[var(--text-primary)]">
                    {mode.name}
                  </h2>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    {mode.subtitle}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {mode.routes}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-soft)]/70 pt-3.5 text-xs font-medium text-[var(--text-secondary)]">
                  <span>Segera hadir</span>
                  <span className="text-[11px]">Dalam pengembangan</span>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Toast Notice untuk moda Coming Soon */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-3 text-center text-xs font-semibold text-[var(--text-primary)] shadow-2xl"
        >
          {notice}
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-[var(--border-soft)] py-4 text-center text-[11px] text-[var(--text-secondary)]">
        Jadwal KRL Jabodetabek, KRL Yogyakarta, KA Bandara &amp; Kereta Cepat
        WHOOSH • LRT &amp; MRT segera hadir
      </footer>
    </div>
  );
}
