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
  MapPin,
  MessageCircle,
  Moon,
  RefreshCw,
  Search,
  Sun,
  Train,
} from "lucide-react";
import { KrlLine, STATION_MAP, isStationInLine } from "@/lib/stations";
import {
  findBestDepartureIndex,
  formatDurationLabel,
  parseTimeToServiceMinutes,
} from "@/lib/departure-recommendation";
import {
  TrainFareBadge,
  TrainFareSummaryCard,
} from "@/components/TrainFareBadge";
import StationSelect from "./StationSelect";
import TransitGuide from "./TransitGuide";
import DonateButton from "./DonateButton";
import TrainComments, { CommentQuotaState } from "./TrainComments";
import {
  DeparturePrepBar,
  DepartureRecommendationRow,
  useDeparturePrep,
} from "./DepartureRecommendation";

type LineFilter = "ALL" | KrlLine;
type DayFilter = "ALL" | "WEEKDAY" | "WEEKEND";

interface ScheduleStop {
  stationCode: string;
  departureTime: string;
  stopOrder?: number;
}

interface ScheduleItem {
  id?: string;
  trainNumber: string;
  relation: string;
  line: string;
  direction: string;
  viaRoute?: string | null;
  trainSeries?: string | null;
  carCount?: number | null;
  ketCode?: string | null;
  notes?: string | null;
  departureTime: string;
  arrivalTime?: string | null;
  durationMinutes?: number | null;
  stops?: ScheduleStop[];
}

const LINE_TABS: readonly {
  id: LineFilter;
  label: string;
  color: string;
}[] = [
  { id: "ALL", label: "Semua Lin", color: "var(--accent-primary)" },
  { id: "CIKARANG", label: "Lin Cikarang", color: "var(--corridor-blue)" },
  { id: "BOGOR", label: "Lin Bogor", color: "var(--corridor-green)" },
  {
    id: "RANGKASBITUNG",
    label: "Lin Rangkasbitung",
    color: "var(--corridor-rangkas)",
  },
  { id: "TANGERANG", label: "Lin Tangerang", color: "var(--corridor-tangerang)" },
  {
    id: "TANJUNG_PRIOK",
    label: "Lin Tanjung Priok",
    color: "var(--corridor-priok)",
  },
];

const LINE_META: Record<string, { label: string; color: string }> = {
  CIKARANG: { label: "Lin Cikarang", color: "var(--corridor-blue)" },
  BOGOR: { label: "Lin Bogor", color: "var(--corridor-green)" },
  RANGKASBITUNG: {
    label: "Lin Rangkasbitung",
    color: "var(--corridor-rangkas)",
  },
  TANGERANG: { label: "Lin Tangerang", color: "var(--corridor-tangerang)" },
  TANJUNG_PRIOK: {
    label: "Lin Tanjung Priok",
    color: "var(--corridor-priok)",
  },
};

const QUICK_STATIONS_BY_LINE: Record<LineFilter, readonly string[]> = {
  ALL: ["MRI", "THB", "JAKK", "BKS", "BOO", "DU"],
  CIKARANG: ["CKR", "BKS", "JNG", "MRI", "SUD", "THB"],
  BOGOR: ["BOO", "DP", "CTA", "MRI", "JAKK"],
  RANGKASBITUNG: ["RK", "PRP", "SRP", "KBY", "THB"],
  TANGERANG: ["TNG", "BPR", "RW", "DU"],
  TANJUNG_PRIOK: ["TPK", "AC", "KPB", "JAKK"],
};

const DIRECTION_LABELS: Record<string, string> = {
  KE_JAKARTA: "Arah Jakarta / Pusat",
  KE_CIKARANG: "Arah Cikarang / Bekasi",
  KE_BOGOR: "Arah Bogor / Nambo",
  KE_RANGKASBITUNG: "Arah Rangkasbitung",
  KE_TANGERANG: "Arah Tangerang",
  KE_TANJUNG_PRIOK: "Arah Tanjung Priok",
};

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

function matchesDayFilter(
  notes: string | null | undefined,
  dayFilter: DayFilter
): boolean {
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

function normalizeSchedules(payload: unknown): ScheduleItem[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
      ? ((payload as Record<string, unknown>).schedules ??
        (payload as Record<string, unknown>).trains ??
        (payload as Record<string, unknown>).data ??
        [])
      : [];

  if (!Array.isArray(rawList)) return [];

  return rawList
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === "object")
    )
    .map((item) => {
      const stops = Array.isArray(item.stops)
        ? (item.stops as ScheduleStop[])
        : undefined;
      const departureTime =
        typeof item.departureTime === "string"
          ? item.departureTime.replace(".", ":")
          : stops && stops.length > 0
            ? stops[0].departureTime.replace(".", ":")
            : "--:--";

      return {
        id: typeof item.id === "string" ? item.id : undefined,
        trainNumber: String(item.trainNumber ?? ""),
        relation: String(item.relation ?? ""),
        line: String(item.line ?? "CIKARANG"),
        direction: String(item.direction ?? ""),
        viaRoute: typeof item.viaRoute === "string" ? item.viaRoute : null,
        trainSeries:
          typeof item.trainSeries === "string" ? item.trainSeries : null,
        carCount: typeof item.carCount === "number" ? item.carCount : null,
        ketCode: typeof item.ketCode === "string" ? item.ketCode : null,
        notes: typeof item.notes === "string" ? item.notes : null,
        departureTime,
        arrivalTime:
          typeof item.arrivalTime === "string"
            ? item.arrivalTime.replace(".", ":")
            : null,
        durationMinutes:
          typeof item.durationMinutes === "number"
            ? item.durationMinutes
            : null,
        stops,
      };
    });
}

export default function KrlApp() {
  const [selectedLine, setSelectedLine] = useState<LineFilter>("ALL");
  const [fromStation, setFromStation] = useState<string>("");
  const [toStation, setToStation] = useState<string>("");
  const [selectedDirection, setSelectedDirection] = useState<string>("ALL");
  const [dayFilter, setDayFilter] = useState<DayFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [onlyUpcoming, setOnlyUpcoming] = useState<boolean>(true);

  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedTrainId, setExpandedTrainId] = useState<string | null>(null);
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
    useDeparturePrep(15);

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

  // Polling jumlah komentar hanya berjalan setelah user memilih stasiun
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
      // Abaikan error polling sementara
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

  const handleLineChange = (nextLine: LineFilter) => {
    setSelectedLine(nextLine);
    setSelectedDirection("ALL");
    setOpenCommentKey(null);
    setExpandedTrainId(null);

    if (nextLine !== "ALL") {
      if (fromStation && !isStationInLine(fromStation, nextLine)) {
        setFromStation("");
      }
      if (toStation && !isStationInLine(toStation, nextLine)) {
        setToStation("");
      }
    }
  };

  const handleFromStationChange = (code: string) => {
    setFromStation(code);
    setSelectedDirection("ALL");
    setOpenCommentKey(null);
    setExpandedTrainId(null);
  };

  const handleSwapStations = () => {
    if (!fromStation || !toStation) return;
    const prevFrom = fromStation;
    setFromStation(toStation);
    setToStation(prevFrom);
    setSelectedDirection("ALL");
    setOpenCommentKey(null);
    setExpandedTrainId(null);
  };

  const handleSelectTransitDestination = (transitCode: string) => {
    setToStation(transitCode);
    setSelectedLine("ALL");
    setSelectedDirection("ALL");
    setOpenCommentKey(null);
  };

  const fetchSchedules = useCallback(async () => {
    if (!fromStation) {
      setSchedules([]);
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const params = new URLSearchParams();
      params.set("station", fromStation);
      if (toStation) params.set("to", toStation);
      if (selectedLine !== "ALL") params.set("line", selectedLine);

      const res = await fetch(`/api/schedules?${params.toString()}`, {
        cache: "no-store",
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (data && typeof data.error === "string" && data.error) ||
            "Gagal memuat jadwal kereta."
        );
      }

      setSchedules(normalizeSchedules(data));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat jadwal kereta."
      );
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  }, [fromStation, toStation, selectedLine]);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const availableDirections = useMemo(() => {
    const dirs = new Set<string>();
    for (const item of schedules) {
      if (item.direction) dirs.add(item.direction);
    }
    return Array.from(dirs);
  }, [schedules]);

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return schedules.filter((item) => {
      if (
        selectedDirection !== "ALL" &&
        item.direction !== selectedDirection
      ) {
        return false;
      }

      if (!matchesDayFilter(item.notes, dayFilter)) {
        return false;
      }

      if (q) {
        const haystack = [
          item.trainNumber,
          item.relation,
          item.viaRoute ?? "",
          item.notes ?? "",
          item.ketCode ?? "",
          DIRECTION_LABELS[item.direction] ?? item.direction,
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
    schedules,
    selectedDirection,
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

  const bestTrain =
    bestDepartureIndex >= 0 ? filteredSchedules[bestDepartureIndex] : null;

  const fromName = fromStation ? (STATION_MAP[fromStation] ?? fromStation) : "";
  const toName = toStation ? (STATION_MAP[toStation] ?? toStation) : "";
  const hasDestination = Boolean(toStation && toStation !== fromStation);
  const quickStations = QUICK_STATIONS_BY_LINE[selectedLine];

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
              title="Kembali ke pilihan moda kereta"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Beranda</span>
            </Link>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-fg)] shadow-xs">
              <Train className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight tracking-tight sm:text-base">
                Jadwal KRL Commuter Line
              </h1>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                Lin Cikarang, Bogor, Rangkasbitung, Tangerang &amp; Tanjung
                Priok
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {wibClock && (
              <div className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)] md:inline-flex">
                <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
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
        {/* Filter Tab 5 Lin KRL */}
        <section
          aria-label="Filter jalur KRL"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {LINE_TABS.map((tab) => {
            const active = selectedLine === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleLineChange(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "border-transparent bg-[var(--accent-primary)] text-[var(--accent-fg)] shadow-xs"
                    : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)]"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: active ? "currentColor" : tab.color,
                  }}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </section>

        {/* Panel Pencarian Stasiun & Filter */}
        <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5">
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
            <StationSelect
              label="Stasiun Keberangkatan"
              value={fromStation}
              onChange={handleFromStationChange}
              line={selectedLine}
              allowEmpty
              placeholder="Pilih stasiun keberangkatan..."
            />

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

            <StationSelect
              label="Stasiun Tujuan (Opsional)"
              value={toStation}
              onChange={setToStation}
              line={selectedLine}
              allowEmpty
              placeholder="Semua tujuan"
            />
          </div>

          {fromStation && availableDirections.length > 1 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                Arah:
              </span>
              <button
                type="button"
                onClick={() => setSelectedDirection("ALL")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  selectedDirection === "ALL"
                    ? "bg-[var(--accent-primary)] text-[var(--accent-fg)]"
                    : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Semua Arah
              </button>
              {availableDirections.map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setSelectedDirection(dir)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    selectedDirection === dir
                      ? "bg-[var(--accent-primary)] text-[var(--accent-fg)]"
                      : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {DIRECTION_LABELS[dir] ?? dir}
                </button>
              ))}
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
                  placeholder="Cari No. KA, relasi, loop, rute..."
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

                <button
                  type="button"
                  onClick={() => {
                    fetchSchedules();
                    fetchCommentCounts();
                  }}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-50 cursor-pointer"
                  title="Muat ulang jadwal & komentar"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                  />
                  <span>Refresh</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Tampilan Awal sebelum Stasiun Keberangkatan Dipilih */}
        {!fromStation ? (
          <section className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)] px-5 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]">
              <MapPin className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-sm font-bold text-[var(--text-primary)] sm:text-base">
              Pilih Stasiun Keberangkatan Terlebih Dahulu
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
              Jadwal KRL baru akan dimuat setelah Anda memilih stasiun asal di
              atas agar halaman tetap ringan dan hemat kuota.
            </p>

            <div className="mt-5">
              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Atau pilih cepat stasiun populer:
              </p>
              <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                {quickStations.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleFromStationChange(code)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    <span>{STATION_MAP[code] ?? code}</span>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                      {code}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Panel Rekomendasi Jam Keberangkatan */}
            {!loading && !errorMsg && filteredSchedules.length > 0 && (
              <DeparturePrepBar
                travelMinutes={travelMinutes}
                onChangeTravelMinutes={setTravelMinutes}
                nowServiceMinutes={nowServiceMinutes}
                bestTrain={
                  bestTrain
                    ? {
                        trainNumber: bestTrain.trainNumber,
                        departureTime: bestTrain.departureTime,
                        relation: bestTrain.relation,
                      }
                    : null
                }
              />
            )}

            {/* Ringkasan Estimasi Tarif KRL */}
            {hasDestination && (
              <TrainFareSummaryCard
                mode="KRL"
                origin={fromStation}
                destination={toStation}
              />
            )}

            {/* Panduan Transit */}
            {hasDestination && (
              <TransitGuide
                from={fromStation}
                to={toStation}
                onSelectTransitDestination={handleSelectTransitDestination}
              />
            )}

            {/* Daftar Jadwal Kereta (dengan Komen Live Per KA) */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                    Jadwal dari {fromName}
                    {toName ? ` → ${toName}` : ""}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Menampilkan {filteredSchedules.length} perjalanan
                    {onlyUpcoming
                      ? " mulai sekarang (WIB)"
                      : " (sehari penuh)"}{" "}
                    • Klik tombol <strong>Komen</strong> di tiap kereta untuk
                    info live 5 menit
                    {!hasDestination && (
                      <>
                        {" "}
                        • Pilih stasiun tujuan untuk estimasi tarif (
                        <Link
                          href="/tarif"
                          className="font-semibold text-[var(--accent-primary)] underline underline-offset-2"
                        >
                          cek tarif
                        </Link>
                        )
                      </>
                    )}
                  </p>
                </div>

                {wibClock && (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-secondary)] md:hidden">
                    <Clock className="h-3.5 w-3.5" />
                    {wibClock} WIB
                  </span>
                )}
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-28 animate-pulse rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)]"
                    />
                  ))}
                </div>
              ) : errorMsg ? (
                <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-6 text-center">
                  <p className="text-sm font-semibold text-[var(--status-alert-text)]">
                    {errorMsg}
                  </p>
                  <button
                    type="button"
                    onClick={fetchSchedules}
                    className="mt-3 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-90 cursor-pointer"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : filteredSchedules.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)] p-8 text-center">
                  <Train className="mx-auto h-8 w-8 text-[var(--text-secondary)] opacity-60" />
                  <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    Tidak ada jadwal kereta langsung ditemukan
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {onlyUpcoming
                      ? "Coba pindah ke tab 'Semua Jam', ubah filter arah/hari, atau cek panduan transit di atas."
                      : "Periksa filter lin, arah, atau pilih stasiun lain."}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {onlyUpcoming && (
                      <button
                        type="button"
                        onClick={() => setOnlyUpcoming(false)}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        Tampilkan Semua Jam
                      </button>
                    )}
                    {selectedDirection !== "ALL" && (
                      <button
                        type="button"
                        onClick={() => setSelectedDirection("ALL")}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        Reset Filter Arah
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSchedules.map((item, idx) => {
                    const rowKey =
                      item.id ??
                      `${item.trainNumber}-${item.departureTime}-${idx}`;
                    const lineMeta = LINE_META[item.line] ?? {
                      label: item.line,
                      color: "var(--accent-primary)",
                    };
                    const isBest = idx === bestDepartureIndex;
                    const isStopsExpanded = expandedTrainId === rowKey;
                    const isCommentsOpen = openCommentKey === rowKey;
                    const activeCommentsCount =
                      commentCounts[item.trainNumber] ?? 0;

                    return (
                      <article
                        key={rowKey}
                        className={`rounded-2xl border bg-[var(--bg-surface)] p-4 transition ${
                          isBest
                            ? "border-[var(--accent-primary)] shadow-sm ring-1 ring-[var(--accent-primary)]/30"
                            : "border-[var(--border-soft)] hover:border-[var(--accent-primary)]/50"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5">
                            <div className="shrink-0 text-center">
                              <p className="font-mono text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                                {item.departureTime}
                              </p>
                              {item.arrivalTime && (
                                <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                                  tiba {item.arrivalTime}
                                </p>
                              )}
                              {item.durationMinutes && (
                                <p className="mt-0.5 rounded bg-[var(--bg-main)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
                                  ~{formatDurationLabel(item.durationMinutes)}
                                </p>
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                                  style={{ backgroundColor: lineMeta.color }}
                                >
                                  {lineMeta.label}
                                </span>
                                <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--text-primary)]">
                                  KA {item.trainNumber}
                                </span>
                                {item.carCount && (
                                  <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                    {item.trainSeries
                                      ? `${item.trainSeries} • `
                                      : ""}
                                    {item.carCount} SF
                                  </span>
                                )}
                                {item.ketCode && (
                                  <span className="rounded-md bg-[var(--bg-main)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                                    {item.ketCode}
                                  </span>
                                )}
                                {hasDestination && (
                                  <TrainFareBadge
                                    mode="KRL"
                                    origin={fromStation}
                                    destination={toStation}
                                  />
                                )}
                              </div>

                              <p className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                                {item.relation}
                              </p>

                              <p className="text-xs text-[var(--text-secondary)]">
                                {item.viaRoute ||
                                  DIRECTION_LABELS[item.direction] ||
                                  item.direction}
                              </p>

                              {item.notes && item.notes !== "-" && (
                                <p className="mt-1 inline-block rounded-md bg-[var(--status-warn-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-warn-text)]">
                                  Catatan: {item.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Tombol Aksi Kartu: Komen Per KA & Daftar Stasiun */}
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
                                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-fg)]"
                                  : activeCommentsCount > 0
                                    ? "border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20"
                                    : "border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>Komen</span>
                              {activeCommentsCount > 0 && (
                                <span
                                  className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                                    isCommentsOpen
                                      ? "bg-white/25 text-current"
                                      : "bg-[var(--accent-primary)] text-[var(--accent-fg)]"
                                  }`}
                                >
                                  {activeCommentsCount}
                                </span>
                              )}
                            </button>

                            {item.stops && item.stops.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTrainId(
                                    isStopsExpanded ? null : rowKey
                                  )
                                }
                                aria-expanded={isStopsExpanded}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                <span>{item.stops.length} stasiun</span>
                                {isStopsExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Strip Rekomendasi Jam Keberangkatan */}
                        <DepartureRecommendationRow
                          departureTime={item.departureTime}
                          travelMinutes={travelMinutes}
                          nowServiceMinutes={nowServiceMinutes}
                          isBestPick={isBest}
                        />

                        {/* Panel Komentar Fokus Per Jadwal KA */}
                        {isCommentsOpen && (
                          <TrainComments
                            trainNumber={item.trainNumber}
                            relation={item.relation}
                            line={item.line}
                            stationCode={fromStation}
                            initialQuota={commentQuota}
                            onSyncMeta={handleSyncCommentMeta}
                          />
                        )}

                        {/* Daftar Stasiun Singgah */}
                        {isStopsExpanded &&
                          item.stops &&
                          item.stops.length > 0 && (
                            <div className="mt-3 border-t border-[var(--border-soft)] pt-3">
                              <div className="flex flex-wrap gap-1.5">
                                {item.stops.map((stop, sIdx) => {
                                  const isSelected =
                                    stop.stationCode === fromStation ||
                                    stop.stationCode === toStation;
                                  return (
                                    <span
                                      key={`${stop.stationCode}-${sIdx}`}
                                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] ${
                                        isSelected
                                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 font-bold text-[var(--text-primary)]"
                                          : "border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)]"
                                      }`}
                                    >
                                      <span>
                                        {STATION_MAP[stop.stationCode] ??
                                          stop.stationCode}
                                      </span>
                                      <span className="font-mono font-semibold">
                                        {stop.departureTime.replace(".", ":")}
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

        {/* Footer GAPEKA 2026 */}
        <footer className="border-t border-[var(--border-soft)] pt-4 pb-6 text-center text-[11px] text-[var(--text-secondary)]">
          Jadwal mengacu pada GAPEKA 2026 (KP-DJKA 116 Tahun 2026) • Jam
          ditampilkan dalam Waktu Indonesia Barat (WIB)
        </footer>
      </main>
    </div>
  );
}