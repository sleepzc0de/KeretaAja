"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRightLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  MapPin,
  MessageCircle,
  Moon,
  Plane,
  Repeat,
  Search,
  Sun,
  Train,
} from "lucide-react";
import {
  BANDARA_QUICK_STATIONS,
  BANDARA_STATION_MAP,
  BANDARA_STATIONS,
  BANDARA_TRIPS,
  BandaraDirection,
  BandaraStationCode,
  BandaraTrip,
  LOOP_COLORS,
} from "@/lib/bandara-schedules";
import {
  findBestDepartureIndex,
  formatDurationLabel,
  parseTimeToServiceMinutes,
} from "@/lib/departure-recommendation";
import DonateButton from "./DonateButton";
import TrainComments, { CommentQuotaState } from "./TrainComments";
import {
  DeparturePrepBar,
  DepartureRecommendationRow,
  useDeparturePrep,
} from "./DepartureRecommendation";

type DirectionFilter = "ALL" | BandaraDirection;
type DayFilter = "ALL" | "WEEKDAY" | "WEEKEND";

interface MatchedBandaraSchedule {
  trip: BandaraTrip;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number | null;
  activeSegmentLabel: string;
  passesDuriSwitchback: boolean;
}

function formatWibClock(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(/\./g, ":");
}

function isWibWeekend(date: Date): boolean {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
  }).format(date);
  return weekday === "Sat" || weekday === "Sun";
}

function matchesDayFilter(notes: string | null, dayFilter: DayFilter): boolean {
  if (dayFilter === "ALL" || !notes || notes === "-") return true;
  const lower = notes.toLowerCase();
  const isWeekdayOnly =
    lower.includes("batal sab") ||
    lower.includes("hari kerja") ||
    lower.includes("senin");
  const isWeekendOnly =
    lower.includes("hanya weekend") || lower.includes("sab/min saja");

  if (dayFilter === "WEEKEND" && isWeekdayOnly) return false;
  if (dayFilter === "WEEKDAY" && isWeekendOnly) return false;
  return true;
}

function stationDisplayName(code: BandaraStationCode): string {
  const meta = BANDARA_STATION_MAP[code];
  return meta.alias ? `${meta.name} (${meta.alias})` : meta.name;
}

export default function BandaraApp() {
  const [fromStation, setFromStation] = useState<BandaraStationCode | "">("");
  const [toStation, setToStation] = useState<BandaraStationCode | "">("");
  const [directionFilter, setDirectionFilter] =
    useState<DirectionFilter>("ALL");
  const [dayFilter, setDayFilter] = useState<DayFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [onlyUpcoming, setOnlyUpcoming] = useState<boolean>(true);

  const [expandedTripId, setExpandedTripId] = useState<string | null>(null);
  const [openCommentKey, setOpenCommentKey] = useState<string | null>(null);

  const [commentCounts, setCommentCounts] = useState<Record<string, number>>(
    {}
  );
  const [commentQuota, setCommentQuota] = useState<
    CommentQuotaState | undefined
  >(undefined);

  const [isDark, setIsDark] = useState<boolean>(false);
  const [wibClock, setWibClock] = useState<string>("");

  const { travelMinutes, setTravelMinutes, nowServiceMinutes } =
    useDeparturePrep(20);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("theme");
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      const shouldDark =
        saved === "dark" ||
        (!saved &&
          (document.documentElement.classList.contains("dark") || prefersDark));
      document.documentElement.classList.toggle("dark", shouldDark);
      setIsDark(shouldDark);
    } catch {
      setIsDark(document.documentElement.classList.contains("dark"));
    }
  }, []);

  useEffect(() => {
    const now = new Date();
    setWibClock(formatWibClock(now));
    setDayFilter(isWibWeekend(now) ? "WEEKEND" : "WEEKDAY");

    const timer = window.setInterval(() => {
      setWibClock(formatWibClock(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const fetchCommentCounts = useCallback(async () => {
    try {
      const res = await fetch("/api/comments?counts=1", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data.counts === "object" && data.counts !== null) {
        setCommentCounts(data.counts);
      }
      if (data?.quota) {
        setCommentQuota(data.quota);
      }
    } catch {
      // Abaikan error sementara
    }
  }, []);

  useEffect(() => {
    if (!fromStation) return;
    fetchCommentCounts();
    const timer = window.setInterval(fetchCommentCounts, 15000);
    return () => window.clearInterval(timer);
  }, [fromStation, fetchCommentCounts]);

  const handleSyncCommentMeta = useCallback(
    (trainNumber: string, activeCount: number, quota?: CommentQuotaState) => {
      setCommentCounts((prev) => ({ ...prev, [trainNumber]: activeCount }));
      if (quota) setCommentQuota(quota);
    },
    []
  );

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      window.localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // Abaikan
    }
  };

  const handleFromStationChange = (code: BandaraStationCode | "") => {
    setFromStation(code);
    if (code && code === toStation) {
      setToStation("");
    }
    setDirectionFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const handleSwapStations = () => {
    if (!fromStation || !toStation) return;
    const prevFrom = fromStation;
    setFromStation(toStation);
    setToStation(prevFrom);
    setDirectionFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const matchedSchedules = useMemo<MatchedBandaraSchedule[]>(() => {
    if (!fromStation) return [];

    const results: MatchedBandaraSchedule[] = [];

    for (const trip of BANDARA_TRIPS) {
      const fromIdx = trip.stops.findIndex(
        (s) => s.stationCode === fromStation
      );
      if (fromIdx === -1) continue;

      // Jangan tampilkan kereta jika stasiun asal adalah stasiun terakhirnya
      if (fromIdx >= trip.stops.length - 1) continue;

      let toIdx = trip.stops.length - 1;
      if (toStation) {
        const foundTo = trip.stops.findIndex(
          (s) => s.stationCode === toStation
        );
        if (foundTo === -1 || foundTo <= fromIdx) continue;
        toIdx = foundTo;
      }

      const fromStop = trip.stops[fromIdx];
      const toStop = trip.stops[toIdx];
      const departureTime = fromStop.departureTime;
      const arrivalTime = toStop.arrivalTime ?? toStop.departureTime;

      const depMin = parseTimeToServiceMinutes(departureTime);
      const arrMin = parseTimeToServiceMinutes(arrivalTime);
      const durationMinutes =
        depMin !== null && arrMin !== null && arrMin >= depMin
          ? arrMin - depMin
          : null;

      const duIdx = trip.stops.findIndex((s) => s.stationCode === "DU");
      const passesDuriSwitchback =
        duIdx > fromIdx && duIdx < toIdx;

      const activeSegmentLabel =
        duIdx !== -1 && fromIdx >= duIdx
          ? `KA ${trip.secondTrainNumber}`
          : duIdx !== -1 && toIdx <= duIdx
            ? `KA ${trip.firstTrainNumber}`
            : `KA ${trip.firstTrainNumber} / ${trip.secondTrainNumber}`;

      results.push({
        trip,
        departureTime,
        arrivalTime,
        durationMinutes,
        activeSegmentLabel,
        passesDuriSwitchback,
      });
    }

    return results.sort((a, b) => {
      const minA = parseTimeToServiceMinutes(a.departureTime) ?? 9999;
      const minB = parseTimeToServiceMinutes(b.departureTime) ?? 9999;
      return minA - minB;
    });
  }, [fromStation, toStation]);

  const availableDirections = useMemo(() => {
    const dirs = new Set<BandaraDirection>();
    for (const item of matchedSchedules) {
      dirs.add(item.trip.direction);
    }
    return Array.from(dirs);
  }, [matchedSchedules]);

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return matchedSchedules.filter((item) => {
      if (
        directionFilter !== "ALL" &&
        item.trip.direction !== directionFilter
      ) {
        return false;
      }

      if (!matchesDayFilter(item.trip.notes, dayFilter)) {
        return false;
      }

      if (q) {
        const haystack = [
          item.trip.trainNumber,
          item.trip.firstTrainNumber,
          item.trip.secondTrainNumber,
          item.trip.relation,
          item.trip.loopCode,
          item.trip.notes ?? "",
          item.trip.trainSeries,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (onlyUpcoming && nowServiceMinutes !== null) {
        const depMinutes = parseTimeToServiceMinutes(item.departureTime);
        if (depMinutes !== null && depMinutes < nowServiceMinutes - 5) {
          return false;
        }
      }

      return true;
    });
  }, [
    matchedSchedules,
    directionFilter,
    dayFilter,
    searchQuery,
    onlyUpcoming,
    nowServiceMinutes,
  ]);

  const bestDepartureIndex = useMemo(() => {
    if (nowServiceMinutes === null || filteredSchedules.length === 0) return -1;
    return findBestDepartureIndex(
      filteredSchedules.map((s) => s.departureTime),
      travelMinutes,
      nowServiceMinutes
    );
  }, [filteredSchedules, travelMinutes, nowServiceMinutes]);

  const bestItem =
    bestDepartureIndex >= 0 ? filteredSchedules[bestDepartureIndex] : null;

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
              title="Kembali ke beranda"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Beranda</span>
            </Link>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
              <Plane className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight tracking-tight sm:text-base">
                Jadwal KA Bandara Soekarno-Hatta
              </h1>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                Commuter Line Basoetta • Bogor / Manggarai – BNI City – Duri –
                Bandara Soetta
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/krl"
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] sm:inline-flex"
            >
              <Train className="h-3.5 w-3.5" />
              <span>KRL Reguler</span>
            </Link>

            {wibClock && (
              <div className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)] md:inline-flex">
                <Clock className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span>{wibClock} WIB</span>
              </div>
            )}

            <DonateButton />

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] cursor-pointer"
              aria-label="Ubah tema terang atau gelap"
              title="Ubah tema"
            >
              {isDark ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        {/* Info Operasional KA Bandara */}
        <section className="flex items-start gap-2.5 rounded-2xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-xs text-[var(--text-primary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
          <p className="leading-relaxed text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">
              Rangkaian Terusan via Duri:
            </strong>{" "}
            KA Bandara berhenti 3 menit di Stasiun Duri untuk berbalik arah
            (perubahan nomor KA ganjil/genap). Penumpang{" "}
            <strong className="text-[var(--text-primary)]">
              tidak perlu turun atau pindah kereta
            </strong>
            . Melayani 6 jadwal langsung dari/ke{" "}
            <strong className="text-[var(--text-primary)]">
              Bogor &amp; Depok Baru
            </strong>
            .
          </p>
        </section>

        {/* Panel Pencarian Stasiun & Filter */}
        <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5">
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
            <div>
              <label
                htmlFor="bandara-from"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Stasiun Keberangkatan
              </label>
              <select
                id="bandara-from"
                value={fromStation}
                onChange={(e) =>
                  handleFromStationChange(
                    e.target.value as BandaraStationCode | ""
                  )
                }
                className="h-10 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="">Pilih stasiun keberangkatan...</option>
                {BANDARA_STATIONS.map((st) => (
                  <option key={st.code} value={st.code}>
                    {stationDisplayName(st.code)} ({st.code})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleSwapStations}
              disabled={!fromStation || !toStation}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-45 md:w-10 md:px-0 cursor-pointer"
              title="Tukar stasiun asal & tujuan"
              aria-label="Tukar stasiun asal dan tujuan"
            >
              <ArrowRightLeft className="h-4 w-4" />
              <span className="md:hidden">Tukar Stasiun</span>
            </button>

            <div>
              <label
                htmlFor="bandara-to"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Stasiun Tujuan (Opsional)
              </label>
              <select
                id="bandara-to"
                value={toStation}
                onChange={(e) =>
                  setToStation(e.target.value as BandaraStationCode | "")
                }
                className="h-10 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="">Semua tujuan</option>
                {BANDARA_STATIONS.filter((st) => st.code !== fromStation).map(
                  (st) => (
                    <option key={st.code} value={st.code}>
                      {stationDisplayName(st.code)} ({st.code})
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {fromStation && availableDirections.length > 1 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                Arah:
              </span>
              <button
                type="button"
                onClick={() => setDirectionFilter("ALL")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  directionFilter === "ALL"
                    ? "bg-sky-600 text-white"
                    : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Semua Arah
              </button>
              <button
                type="button"
                onClick={() => setDirectionFilter("KE_BANDARA")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  directionFilter === "KE_BANDARA"
                    ? "bg-sky-600 text-white"
                    : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Ke Bandara Soekarno-Hatta
              </button>
              <button
                type="button"
                onClick={() => setDirectionFilter("DARI_BANDARA")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  directionFilter === "DARI_BANDARA"
                    ? "bg-sky-600 text-white"
                    : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Ke Manggarai / Bogor
              </button>
            </div>
          )}

          {fromStation && (
            <div className="mt-3.5 flex flex-col gap-2.5 border-t border-[var(--border-soft)] pt-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 lg:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari No. KA (801), Loop (L1), Bogor..."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] py-2 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-0.5 text-xs">
                  <Calendar className="ml-2 h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  {(
                    [
                      { id: "WEEKDAY", label: "Kerja" },
                      { id: "WEEKEND", label: "Libur" },
                      { id: "ALL", label: "Semua" },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDayFilter(d.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                        dayFilter === d.id
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setOnlyUpcoming(true)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                      onlyUpcoming
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Akan Datang
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyUpcoming(false)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                      !onlyUpcoming
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Semua Jam
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Tampilan Awal sebelum Stasiun Dipilih */}
        {!fromStation ? (
          <section className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)] px-5 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <MapPin className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-sm font-bold text-[var(--text-primary)] sm:text-base">
              Pilih Stasiun Keberangkatan KA Bandara
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
              Jadwal Commuter Line Basoetta tersedia setiap 30 menit (04.52 –
              23.43 WIB) menuju maupun dari Bandara Internasional
              Soekarno-Hatta.
            </p>

            <div className="mt-5">
              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Pilih cepat stasiun keberangkatan:
              </p>
              <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                {BANDARA_QUICK_STATIONS.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleFromStationChange(code)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer"
                  >
                    <span>{BANDARA_STATION_MAP[code].name}</span>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                      {code}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-2 border-t border-[var(--border-soft)] pt-5">
              <button
                type="button"
                onClick={() => {
                  setFromStation("MRI");
                  setToStation("BST");
                }}
                className="rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 cursor-pointer"
              >
                Manggarai → Bandara Soetta (~46 mnt)
              </button>
              <button
                type="button"
                onClick={() => {
                  setFromStation("SUDB");
                  setToStation("BST");
                }}
                className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300 cursor-pointer"
              >
                BNI City (SUDB) → Bandara (~39 mnt)
              </button>
              <button
                type="button"
                onClick={() => {
                  setFromStation("BST");
                  setToStation("MRI");
                }}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-sky-500 cursor-pointer"
              >
                Bandara Soetta → Manggarai (~46 mnt)
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Rekomendasi Jam Berangkat */}
            {filteredSchedules.length > 0 && (
              <DeparturePrepBar
                travelMinutes={travelMinutes}
                onChangeTravelMinutes={setTravelMinutes}
                nowServiceMinutes={nowServiceMinutes}
                bestTrain={
                  bestItem
                    ? {
                        trainNumber: bestItem.trip.trainNumber,
                        departureTime: bestItem.departureTime,
                        relation: bestItem.trip.relation,
                      }
                    : null
                }
              />
            )}

            {/* Daftar Jadwal */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                    KA Bandara dari {BANDARA_STATION_MAP[fromStation].name}
                    {toStation
                      ? ` → ${BANDARA_STATION_MAP[toStation].name}`
                      : ""}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Menampilkan {filteredSchedules.length} perjalanan
                    {onlyUpcoming
                      ? " mulai sekarang (WIB)"
                      : " (sehari penuh)"}{" "}
                    • Sarana EA203 (6 kereta)
                  </p>
                </div>

                {wibClock && (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-secondary)] md:hidden">
                    <Clock className="h-3.5 w-3.5" />
                    {wibClock} WIB
                  </span>
                )}
              </div>

              {filteredSchedules.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)] p-8 text-center">
                  <Plane className="mx-auto h-8 w-8 text-[var(--text-secondary)] opacity-60" />
                  <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    Tidak ada jadwal KA Bandara ditemukan
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {onlyUpcoming
                      ? "Jam keberangkatan hari ini sudah lewat atau terfilter. Coba tampilkan semua jam."
                      : "Periksa kombinasi stasiun asal/tujuan atau ubah filter hari/arah."}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {onlyUpcoming && (
                      <button
                        type="button"
                        onClick={() => setOnlyUpcoming(false)}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-sky-500 cursor-pointer"
                      >
                        Tampilkan Semua Jam
                      </button>
                    )}
                    {dayFilter !== "ALL" && (
                      <button
                        type="button"
                        onClick={() => setDayFilter("ALL")}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-sky-500 cursor-pointer"
                      >
                        Tampilkan Semua Hari
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSchedules.map((item, idx) => {
                    const { trip } = item;
                    const rowKey = trip.id;
                    const isBest = idx === bestDepartureIndex;
                    const isStopsExpanded = expandedTripId === rowKey;
                    const isCommentsOpen = openCommentKey === rowKey;
                    const activeCommentsCount =
                      commentCounts[trip.trainNumber] ?? 0;

                    return (
                      <article
                        key={rowKey}
                        className={`rounded-2xl border bg-[var(--bg-surface)] p-4 transition ${
                          isBest
                            ? "border-sky-500 shadow-sm ring-1 ring-sky-500/30"
                            : "border-[var(--border-soft)] hover:border-sky-500/50"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5">
                            <div className="shrink-0 text-center">
                              <p className="font-mono text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                                {item.departureTime}
                              </p>
                              <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                                tiba {item.arrivalTime}
                              </p>
                              {item.durationMinutes !== null && (
                                <p className="mt-0.5 rounded bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                                  ~{formatDurationLabel(item.durationMinutes)}
                                </p>
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  <Plane className="h-2.5 w-2.5" />
                                  KA Bandara
                                </span>
                                <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--text-primary)]">
                                  {item.activeSegmentLabel}
                                </span>
                                <span
                                  className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                                  style={{
                                    backgroundColor: LOOP_COLORS[trip.loopCode],
                                  }}
                                  title="Nomor Loop (warna sama = rangkaian sama)"
                                >
                                  {trip.loopCode}
                                </span>
                                <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                  {trip.trainSeries} • {trip.carCount} SF
                                </span>
                              </div>

                              <p className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                                {trip.relation}
                              </p>

                              <p className="text-xs text-[var(--text-secondary)]">
                                {item.passesDuriSwitchback ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Repeat className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                                    Berbalik arah di Duri (tetap di rangkaian,
                                    KA {trip.firstTrainNumber} →{" "}
                                    {trip.secondTrainNumber})
                                  </span>
                                ) : trip.direction === "KE_BANDARA" ? (
                                  "Arah Bandara Soekarno-Hatta (BST)"
                                ) : (
                                  "Arah Manggarai / Bogor"
                                )}
                              </p>

                              {trip.notes && (
                                <p className="mt-1 inline-block rounded-md bg-[var(--status-warn-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-warn-text)]">
                                  Catatan: {trip.notes} (Hanya Hari Kerja)
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenCommentKey(
                                  isCommentsOpen ? null : rowKey
                                )
                              }
                              aria-expanded={isCommentsOpen}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                                isCommentsOpen
                                  ? "border-sky-600 bg-sky-600 text-white"
                                  : activeCommentsCount > 0
                                    ? "border-sky-500/50 bg-sky-500/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20"
                                    : "border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-sky-500/50 hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>Komen</span>
                              {activeCommentsCount > 0 && (
                                <span
                                  className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                                    isCommentsOpen
                                      ? "bg-white/25 text-white"
                                      : "bg-sky-600 text-white"
                                  }`}
                                >
                                  {activeCommentsCount}
                                </span>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTripId(
                                  isStopsExpanded ? null : rowKey
                                )
                              }
                              aria-expanded={isStopsExpanded}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <span>{trip.stops.length} stasiun</span>
                              {isStopsExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        <DepartureRecommendationRow
                          departureTime={item.departureTime}
                          travelMinutes={travelMinutes}
                          nowServiceMinutes={nowServiceMinutes}
                          isBestPick={isBest}
                        />

                        {isCommentsOpen && (
                          <TrainComments
                            trainNumber={trip.trainNumber}
                            relation={trip.relation}
                            line="BANDARA"
                            stationCode={fromStation}
                            initialQuota={commentQuota}
                            onSyncMeta={handleSyncCommentMeta}
                          />
                        )}

                        {isStopsExpanded && (
                          <div className="mt-3 border-t border-[var(--border-soft)] pt-3">
                            <div className="flex flex-wrap gap-1.5">
                              {trip.stops.map((stop) => {
                                const isSelected =
                                  stop.stationCode === fromStation ||
                                  stop.stationCode === toStation;
                                const meta =
                                  BANDARA_STATION_MAP[stop.stationCode];
                                return (
                                  <span
                                    key={`${trip.id}-${stop.stationCode}`}
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] ${
                                      isSelected
                                        ? "border-sky-500 bg-sky-500/10 font-bold text-[var(--text-primary)]"
                                        : "border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)]"
                                    }`}
                                  >
                                    <span>{meta.name}</span>
                                    <span className="font-mono font-semibold">
                                      {stop.isSwitchback && stop.arrivalTime
                                        ? `${stop.arrivalTime}→${stop.departureTime}`
                                        : stop.departureTime}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        <footer className="border-t border-[var(--border-soft)] pt-4 pb-6 text-center text-[11px] text-[var(--text-secondary)]">
          Jadwal KA Bandara Soekarno-Hatta mengacu pada GAPEKA 2026 (KP-DJKA 116
          Tahun 2026, berlaku 1 Desember 2026) • Waktu Indonesia Barat (WIB)
        </footer>
      </main>
    </div>
  );
}