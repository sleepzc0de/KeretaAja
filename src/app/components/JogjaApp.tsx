"use client";

import {
  KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  MapPin,
  MessageCircle,
  Moon,
  Plane,
  Search,
  Sun,
  Train,
  X,
} from "lucide-react";
import {
  JOGJA_LOOP_COLORS,
  JOGJA_STATION_MAP,
  JOGJA_STATIONS,
  JOGJA_TRIPS,
  JogjaDirection,
  JogjaStationCode,
  JogjaTrip,
} from "@/lib/jogja-schedules";
import {
  findBestDepartureIndex,
  formatDurationLabel,
} from "@/lib/departure-recommendation";
import {
  TrainFareBadge,
  TrainFareSummaryCard,
} from "@/components/TrainFareBadge";
import DonateButton from "./DonateButton";
import TrainComments, { CommentQuotaState } from "./TrainComments";
import {
  DeparturePrepBar,
  DepartureRecommendationRow,
  useDeparturePrep,
} from "./DepartureRecommendation";

type DirectionFilter = "ALL" | JogjaDirection;
type DayFilter = "ALL" | "WEEKDAY" | "WEEKEND";

interface MatchedJogjaSchedule {
  trip: JogjaTrip;
  fromIdx: number;
  toIdx: number;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number | null;
  crossesMidnight: boolean;
}

function toRailServiceMinutes(timeStr: string): number | null {
  const parts = timeStr.replace(".", ":").split(":");
  if (parts.length < 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const raw = h * 60 + m;
  // Layanan KRL melewati tengah malam (mis. KA 728 00:04 - 00:28) dihitung setelah 23:59
  return raw < 180 ? raw + 1440 : raw;
}

function normalizeNowMinutes(nowServiceMinutes: number | null): number | null {
  if (nowServiceMinutes === null) return null;
  return nowServiceMinutes < 180 ? nowServiceMinutes + 1440 : nowServiceMinutes;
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

function formatCountdownBadge(
  departureTime: string,
  normalizedNow: number | null
): { label: string; tone: "now" | "soon" | "later" | "passed" } | null {
  if (normalizedNow === null) return null;
  const depMin = toRailServiceMinutes(departureTime);
  if (depMin === null) return null;

  const diff = depMin - normalizedNow;
  if (diff < -1) return { label: "Sudah lewat", tone: "passed" };
  if (diff <= 1) return { label: "Segera berangkat", tone: "now" };
  if (diff < 60) {
    return {
      label: `${diff} mnt lagi`,
      tone: diff <= 20 ? "soon" : "later",
    };
  }
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return {
    label: m > 0 ? `${h}j ${m}m lagi` : `${h} jam lagi`,
    tone: "later",
  };
}

interface JogjaStationComboboxProps {
  id: string;
  label: string;
  value: JogjaStationCode | "";
  onChange: (code: JogjaStationCode | "") => void;
  excludeCode?: JogjaStationCode | "";
  placeholder: string;
  optional?: boolean;
}

function JogjaStationCombobox({
  id,
  label,
  value,
  onChange,
  excludeCode,
  placeholder,
  optional = false,
}: JogjaStationComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedMeta = value ? JOGJA_STATION_MAP[value] : null;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return JOGJA_STATIONS.filter((st) => {
      if (excludeCode && st.code === excludeCode) return false;
      if (!q) return true;
      const searchable = [st.name, st.code, st.alias ?? ""]
        .join(" ")
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [query, excludeCode]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectOption = (code: JogjaStationCode | "") => {
    onChange(code);
    setIsOpen(false);
    setQuery("");
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setIsOpen(true);
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      setQuery("");
      inputRef.current?.blur();
      return;
    }

    if (!isOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredOptions.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        setActiveIndex(
          (prev) => (prev - 1 + filteredOptions.length) % filteredOptions.length
        );
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredOptions[activeIndex];
      if (target) {
        selectOption(target.code);
      }
    }
  };

  const displayLabel = selectedMeta
    ? `${selectedMeta.name}${selectedMeta.alias ? ` (${selectedMeta.alias})` : ""} — ${selectedMeta.code}`
    : "";

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]"
      >
        <span>{label}</span>
        {optional && (
          <span className="text-[10px] font-medium opacity-75">Opsional</span>
        )}
      </label>

      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-secondary)]" />

        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          autoComplete="off"
          value={isOpen ? query : displayLabel}
          placeholder={
            isOpen && selectedMeta
              ? `Terpilih: ${selectedMeta.name} — ketik untuk ganti...`
              : placeholder
          }
          onFocus={() => {
            setIsOpen(true);
            setQuery("");
          }}
          onChange={(e) => {
            if (!isOpen) setIsOpen(true);
            setQuery(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          className={`h-11 w-full rounded-xl border bg-[var(--bg-main)] pr-16 pl-9 text-xs font-semibold text-[var(--text-primary)] placeholder:font-normal placeholder:text-[var(--text-secondary)] transition focus:outline-none ${
            isOpen
              ? "border-rose-500 ring-2 ring-rose-500/20"
              : "border-[var(--border-soft)] hover:border-rose-500/50"
          }`}
        />

        <div className="absolute right-2 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange("");
                setQuery("");
                setIsOpen(true);
                inputRef.current?.focus();
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label={`Hapus pilihan ${label}`}
              title="Hapus pilihan"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (isOpen) {
                setIsOpen(false);
                setQuery("");
              } else {
                setIsOpen(true);
                setQuery("");
                inputRef.current?.focus();
              }
            }}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label={`Buka daftar ${label}`}
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                isOpen ? "rotate-180 text-rose-500" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          className="absolute z-40 mt-1.5 max-h-72 w-full overflow-y-auto rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
        >
          {optional && !query.trim() && (
            <button
              type="button"
              role="option"
              aria-selected={value === ""}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectOption("")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                value === ""
                  ? "bg-rose-500/12 font-bold text-rose-700 dark:text-rose-300"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>Semua stasiun tujuan</span>
              {value === "" && <Check className="h-3.5 w-3.5" />}
            </button>
          )}

          {filteredOptions.length === 0 ? (
            <div className="px-3 py-5 text-center text-xs text-[var(--text-secondary)]">
              Stasiun &ldquo;{query}&rdquo; tidak ditemukan di koridor KRL
              Yogyakarta–Palur.
            </div>
          ) : (
            filteredOptions.map((st, idx) => {
              const isSelected = st.code === value;
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={st.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectOption(st.code)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition cursor-pointer ${
                    isSelected
                      ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      : isHighlighted
                        ? "bg-[var(--bg-main)] text-[var(--text-primary)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-main)]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">{st.name}</p>
                    {st.alias && (
                      <p className="truncate text-[10px] text-[var(--text-secondary)]">
                        {st.alias}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-secondary)]">
                      {st.code}
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default function JogjaApp() {
  const [fromStation, setFromStation] = useState<JogjaStationCode | "">("");
  const [toStation, setToStation] = useState<JogjaStationCode | "">("");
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
    useDeparturePrep(15);

  const normalizedNow = useMemo(
    () => normalizeNowMinutes(nowServiceMinutes),
    [nowServiceMinutes]
  );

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

  const handleFromStationChange = (code: JogjaStationCode | "") => {
    setFromStation(code);
    if (code && code === toStation) {
      setToStation("");
    }
    setDirectionFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const handleCorridorClick = (code: JogjaStationCode) => {
    if (!fromStation) {
      handleFromStationChange(code);
      return;
    }
    if (code === fromStation) {
      handleFromStationChange("");
      return;
    }
    if (code === toStation) {
      setToStation("");
      return;
    }
    setToStation(code);
    setDirectionFilter("ALL");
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

  const applyPresetRoute = (
    from: JogjaStationCode,
    to: JogjaStationCode
  ) => {
    setFromStation(from);
    setToStation(to);
    setDirectionFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const matchedSchedules = useMemo<MatchedJogjaSchedule[]>(() => {
    if (!fromStation) return [];

    const results: MatchedJogjaSchedule[] = [];

    for (const trip of JOGJA_TRIPS) {
      const fromIdx = trip.stops.findIndex(
        (s) => s.stationCode === fromStation
      );
      if (fromIdx === -1) continue;
      if (fromIdx >= trip.stops.length - 1) continue;

      let toIdx = trip.stops.length - 1;
      if (toStation) {
        const foundTo = trip.stops.findIndex(
          (s) => s.stationCode === toStation
        );
        if (foundTo === -1 || foundTo <= fromIdx) continue;
        toIdx = foundTo;
      }

      const departureTime = trip.stops[fromIdx].departureTime;
      const arrivalTime = trip.stops[toIdx].departureTime;

      const depMin = toRailServiceMinutes(departureTime);
      const arrMin = toRailServiceMinutes(arrivalTime);
      const durationMinutes =
        depMin !== null && arrMin !== null && arrMin >= depMin
          ? arrMin - depMin
          : null;

      const crossesMidnight =
        departureTime.startsWith("2") && arrivalTime.startsWith("00:");

      results.push({
        trip,
        fromIdx,
        toIdx,
        departureTime,
        arrivalTime,
        durationMinutes,
        crossesMidnight,
      });
    }

    return results.sort((a, b) => {
      const minA = toRailServiceMinutes(a.departureTime) ?? 9999;
      const minB = toRailServiceMinutes(b.departureTime) ?? 9999;
      return minA - minB;
    });
  }, [fromStation, toStation]);

  const availableDirections = useMemo(() => {
    const dirs = new Set<JogjaDirection>();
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
          item.trip.relation,
          item.trip.loopCode,
          item.trip.notes ?? "",
          item.trip.trainSeries,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (onlyUpcoming && normalizedNow !== null) {
        const depMin = toRailServiceMinutes(item.departureTime);
        if (depMin !== null && depMin < normalizedNow - 5) {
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
    normalizedNow,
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

  const fromOrderIdx = fromStation
    ? JOGJA_STATIONS.findIndex((s) => s.code === fromStation)
    : -1;
  const toOrderIdx = toStation
    ? JOGJA_STATIONS.findIndex((s) => s.code === toStation)
    : -1;

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-rose-500 hover:text-[var(--text-primary)]"
              title="Kembali ke beranda"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Beranda</span>
            </Link>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-red-700 text-white shadow-xs">
              <Train className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight tracking-tight sm:text-base">
                Jadwal KRL Yogyakarta – Solo – Palur
              </h1>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                Commuter Line Yogyakarta • GAPEKA 2026 • 13 Stasiun
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/krl"
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-rose-500 hover:text-[var(--text-primary)] lg:inline-flex"
            >
              <Train className="h-3.5 w-3.5" />
              <span>KRL Jabodetabek</span>
            </Link>

            <Link
              href="/bandara"
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-sky-500 hover:text-[var(--text-primary)] sm:inline-flex"
            >
              <Plane className="h-3.5 w-3.5" />
              <span>KA Bandara</span>
            </Link>

            {wibClock && (
              <div className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)] md:inline-flex">
                <Clock className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                <span>{wibClock} WIB</span>
              </div>
            )}

            <DonateButton />

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-rose-500 cursor-pointer"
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
        {/* Panel Pencarian Stasiun (Searchable) + Peta Koridor 13 Stasiun */}
        <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5">
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
            <JogjaStationCombobox
              id="jogja-from-input"
              label="Stasiun Keberangkatan"
              value={fromStation}
              onChange={handleFromStationChange}
              placeholder="Ketik stasiun (cth: Yogyakarta, Solo Balapan, Klaten)..."
            />

            <button
              type="button"
              onClick={handleSwapStations}
              disabled={!fromStation || !toStation}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 text-xs font-semibold text-[var(--text-primary)] transition hover:border-rose-500 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-45 md:w-11 md:px-0 cursor-pointer"
              title="Tukar stasiun asal & tujuan"
              aria-label="Tukar stasiun asal dan tujuan"
            >
              <ArrowRightLeft className="h-4 w-4" />
              <span className="md:hidden">Tukar Asal &amp; Tujuan</span>
            </button>

            <JogjaStationCombobox
              id="jogja-to-input"
              label="Stasiun Tujuan"
              value={toStation}
              onChange={(code) => {
                setToStation(code);
                setDirectionFilter("ALL");
                setOpenCommentKey(null);
              }}
              excludeCode={fromStation}
              optional
              placeholder="Ketik tujuan atau biarkan kosong (semua)..."
            />
          </div>

          {/* Peta Koridor 13 Stasiun Interaktif */}
          <div className="mt-4 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)]/75 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[var(--text-secondary)]">
                Koridor Yogya – Palur (klik stasiun untuk pilih{" "}
                {!fromStation ? "asal" : !toStation ? "tujuan" : "ubah tujuan"}
                ):
              </span>
              <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400">
                13 Stasiun • Berhenti di semua stasiun
              </span>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {JOGJA_STATIONS.map((st, idx) => {
                const isOrigin = st.code === fromStation;
                const isDest = st.code === toStation;
                const isBetween =
                  fromOrderIdx !== -1 &&
                  toOrderIdx !== -1 &&
                  idx > Math.min(fromOrderIdx, toOrderIdx) &&
                  idx < Math.max(fromOrderIdx, toOrderIdx);

                return (
                  <div
                    key={st.code}
                    className="flex shrink-0 items-center gap-1"
                  >
                    <button
                      type="button"
                      onClick={() => handleCorridorClick(st.code)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                        isOrigin
                          ? "border-rose-600 bg-rose-600 text-white shadow-xs"
                          : isDest
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                            : isBetween
                              ? "border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300"
                              : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-rose-500/60 hover:text-[var(--text-primary)]"
                      }`}
                      title={`${st.name}${st.alias ? ` (${st.alias})` : ""}`}
                    >
                      <span className="font-mono text-[10px] font-bold">
                        {st.code}
                      </span>
                      <span className="hidden sm:inline">{st.name}</span>
                    </button>

                    {idx < JOGJA_STATIONS.length - 1 && (
                      <span
                        className={`h-0.5 w-2 rounded-full ${
                          fromOrderIdx !== -1 &&
                          toOrderIdx !== -1 &&
                          idx >= Math.min(fromOrderIdx, toOrderIdx) &&
                          idx < Math.max(fromOrderIdx, toOrderIdx)
                            ? "bg-rose-500"
                            : "bg-[var(--border-soft)]"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Filter Arah */}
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
                    ? "bg-rose-600 text-white"
                    : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Semua Arah
              </button>
              <button
                type="button"
                onClick={() => setDirectionFilter("KE_YOGYAKARTA")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  directionFilter === "KE_YOGYAKARTA"
                    ? "bg-rose-600 text-white"
                    : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Arah Yogyakarta (YK)
              </button>
              <button
                type="button"
                onClick={() => setDirectionFilter("KE_PALUR")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  directionFilter === "KE_PALUR"
                    ? "bg-rose-600 text-white"
                    : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Arah Solo – Palur (PL)
              </button>
            </div>
          )}

          {/* Bar Pencarian No. KA + Filter Hari & Jam */}
          {fromStation && (
            <div className="mt-3.5 flex flex-col gap-2.5 border-t border-[var(--border-soft)] pt-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 lg:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter No. KA (701), Loop (L1), EA202, 205JR..."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] py-2 pr-8 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-rose-500 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    aria-label="Hapus filter pencarian"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-0.5 text-xs">
                  <Calendar className="ml-2 h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  {(
                    [
                      { id: "WEEKDAY", label: "Kerja" },
                      { id: "WEEKEND", label: "Weekend" },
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
          <section className="space-y-4">
            <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)] px-5 py-8 text-center sm:py-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <MapPin className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-sm font-bold text-[var(--text-primary)] sm:text-base">
                Ketik atau Pilih Rute Populer KRL Yogyakarta
              </h2>
              <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-[var(--text-secondary)]">
                Melayani 34 perjalanan harian &amp; tambahan akhir pekan antara
                Yogyakarta, Klaten, Solo Balapan, hingga Palur (04.55 – 00.28
                WIB) dengan rangkaian EA202 dan JR 205 (8 kereta).
              </p>

              <div className="mx-auto mt-6 grid max-w-3xl grid-cols-1 gap-2.5 text-left sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    from: "YK" as JogjaStationCode,
                    to: "SLO" as JogjaStationCode,
                    title: "Yogyakarta → Solo Balapan",
                    meta: "~1j 10m • 18 perjalanan",
                  },
                  {
                    from: "SLO" as JogjaStationCode,
                    to: "YK" as JogjaStationCode,
                    title: "Solo Balapan → Yogyakarta",
                    meta: "~1j 10m • 16 perjalanan",
                  },
                  {
                    from: "YK" as JogjaStationCode,
                    to: "PL" as JogjaStationCode,
                    title: "Yogyakarta → Palur",
                    meta: "~1j 22m • 04.55 – 22.55",
                  },
                  {
                    from: "PL" as JogjaStationCode,
                    to: "YK" as JogjaStationCode,
                    title: "Palur → Yogyakarta",
                    meta: "~1j 23m • 05.10 – 21.10",
                  },
                  {
                    from: "YK" as JogjaStationCode,
                    to: "KT" as JogjaStationCode,
                    title: "Yogyakarta → Klaten",
                    meta: "~34 mnt • Akses Klaten",
                  },
                  {
                    from: "YK" as JogjaStationCode,
                    to: "BBN" as JogjaStationCode,
                    title: "Yogyakarta → Brambanan",
                    meta: "~21 mnt • Wisata Prambanan",
                  },
                ].map((preset) => (
                  <button
                    key={`${preset.from}-${preset.to}`}
                    type="button"
                    onClick={() => applyPresetRoute(preset.from, preset.to)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-3 transition hover:border-rose-500 hover:bg-rose-500/8 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--text-primary)] group-hover:text-rose-600 dark:group-hover:text-rose-400">
                        {preset.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {preset.meta}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform group-hover:translate-x-0.5 group-hover:text-rose-500" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <p className="leading-relaxed text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">
                  Info Jadwal Akhir Pekan:
                </strong>{" "}
                Terdapat 7 perjalanan fakultatif (berkode huruf{" "}
                <strong className="text-[var(--text-primary)]">F</strong>:{" "}
                KA 731F, 723F, 733F, 732F, 724F, 734F, dan 710F) yang hanya
                beroperasi pada hari{" "}
                <strong className="text-[var(--text-primary)]">
                  Sabtu, Minggu &amp; akhir pekan
                </strong>{" "}
                sesuai grafik dinasan GAPEKA 2026.
              </p>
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

            {/* Ringkasan Estimasi Tarif KRL Yogyakarta */}
            {toStation && toStation !== fromStation && (
              <TrainFareSummaryCard
                mode="KRL_JOGJA"
                origin={fromStation}
                destination={toStation}
              />
            )}

            {/* Daftar Jadwal */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                    {JOGJA_STATION_MAP[fromStation].name}
                    {toStation
                      ? ` → ${JOGJA_STATION_MAP[toStation].name}`
                      : " — Semua Tujuan"}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Menampilkan <strong>{filteredSchedules.length}</strong>{" "}
                    perjalanan
                    {onlyUpcoming
                      ? " akan datang (WIB)"
                      : " (sehari penuh)"}{" "}
                    • Formasi 8 SF
                    {!toStation && (
                      <>
                        {" "}
                        • Tarif flat KRL Jogja (
                        <Link
                          href="/tarif"
                          className="font-semibold text-rose-600 underline underline-offset-2 dark:text-rose-400"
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

              {filteredSchedules.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)] p-8 text-center">
                  <Train className="mx-auto h-8 w-8 text-[var(--text-secondary)] opacity-60" />
                  <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    Tidak ada jadwal KRL Yogyakarta ditemukan
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {onlyUpcoming
                      ? "Jam keberangkatan hari ini sudah lewat atau terfilter. Coba tampilkan semua jam."
                      : "Periksa kombinasi stasiun atau ubah filter hari/arah."}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {onlyUpcoming && (
                      <button
                        type="button"
                        onClick={() => setOnlyUpcoming(false)}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-rose-500 cursor-pointer"
                      >
                        Tampilkan Semua Jam
                      </button>
                    )}
                    {dayFilter !== "ALL" && (
                      <button
                        type="button"
                        onClick={() => setDayFilter("ALL")}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-rose-500 cursor-pointer"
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
                    const countdown = formatCountdownBadge(
                      item.departureTime,
                      normalizedNow
                    );
                    const destStopCode = trip.stops[item.toIdx].stationCode;

                    return (
                      <article
                        key={rowKey}
                        className={`rounded-2xl border bg-[var(--bg-surface)] p-4 transition ${
                          isBest
                            ? "border-rose-500 shadow-sm ring-1 ring-rose-500/30"
                            : "border-[var(--border-soft)] hover:border-rose-500/50"
                        }`}
                      >
                        {/* Baris Atas: Lencana KA + Tombol Aksi */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              <Train className="h-2.5 w-2.5" />
                              KRL Yogya
                            </span>
                            <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--text-primary)]">
                              KA {trip.trainNumber}
                            </span>
                            <span
                              className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                              style={{
                                backgroundColor:
                                  JOGJA_LOOP_COLORS[trip.loopCode],
                              }}
                              title="Nomor Loop (warna sama = rangkaian sama)"
                            >
                              {trip.loopCode}
                            </span>
                            <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                              {trip.trainSeries} • {trip.carCount} SF
                            </span>
                            {countdown && (
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  countdown.tone === "now"
                                    ? "bg-emerald-500 text-white"
                                    : countdown.tone === "soon"
                                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                      : countdown.tone === "passed"
                                        ? "bg-[var(--bg-main)] text-[var(--text-secondary)]"
                                        : "bg-rose-500/12 text-rose-700 dark:text-rose-300"
                                }`}
                              >
                                {countdown.label}
                              </span>
                            )}
                            <TrainFareBadge
                              mode="KRL_JOGJA"
                              origin={fromStation}
                              destination={destStopCode}
                            />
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
                                  ? "border-rose-600 bg-rose-600 text-white"
                                  : activeCommentsCount > 0
                                    ? "border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
                                    : "border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-rose-500/50 hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>Komen</span>
                              {activeCommentsCount > 0 && (
                                <span
                                  className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold ${
                                    isCommentsOpen
                                      ? "bg-white/25 text-white"
                                      : "bg-rose-600 text-white"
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
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-rose-500/50 hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <span>Rute ({trip.stops.length})</span>
                              {isStopsExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Baris Utama: Visual Jam Berangkat ── Durasi ──▶ Jam Tiba */}
                        <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex flex-1 items-center gap-3">
                            <div>
                              <p className="font-mono text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                                {item.departureTime}
                              </p>
                              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                {JOGJA_STATION_MAP[fromStation].name} (
                                {fromStation})
                              </p>
                            </div>

                            <div className="flex flex-1 flex-col items-center px-1">
                              {item.durationMinutes !== null && (
                                <span className="mb-1 rounded-full bg-rose-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700 dark:text-rose-300">
                                  {formatDurationLabel(item.durationMinutes)}
                                </span>
                              )}
                              <div className="flex w-full items-center">
                                <span className="h-2 w-2 rounded-full bg-rose-500" />
                                <span className="h-0.5 flex-1 bg-gradient-to-r from-rose-500 to-emerald-500" />
                                <ArrowRight className="h-3.5 w-3.5 -ml-1 text-emerald-500" />
                              </div>
                              <span className="mt-1 text-center text-[10px] text-[var(--text-secondary)]">
                                {item.toIdx - item.fromIdx} stasiun
                                {item.crossesMidnight ? " • +1 hari" : ""}
                              </span>
                            </div>

                            <div className="text-right">
                              <p className="font-mono text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                                {item.arrivalTime}
                              </p>
                              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                {JOGJA_STATION_MAP[destStopCode].name} (
                                {destStopCode})
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Relasi & Catatan */}
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                          <span>
                            Relasi:{" "}
                            <strong className="font-semibold text-[var(--text-primary)]">
                              {trip.relation}
                            </strong>
                          </span>
                          <span className="text-[11px]">
                            {trip.trainSeries === "205JR"
                              ? "Seri JR 205 (8 Kereta)"
                              : "Seri EA202 KFW (8 Kereta)"}
                          </span>
                        </div>

                        {trip.notes && (
                          <p className="mt-2 inline-block rounded-md bg-[var(--status-warn-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-warn-text)]">
                            Catatan: {trip.notes} (Sabtu, Minggu / Grafik
                            Dinasan GAPEKA)
                          </p>
                        )}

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
                            line="YOGYAKARTA"
                            stationCode={fromStation}
                            initialQuota={commentQuota}
                            onSyncMeta={handleSyncCommentMeta}
                          />
                        )}

                        {/* Timeline Stasiun Singgah */}
                        {isStopsExpanded && (
                          <div className="mt-3.5 border-t border-[var(--border-soft)] pt-3.5">
                            <p className="mb-2.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                              Detail Pemberhentian KA {trip.trainNumber} (
                              {trip.relation}):
                            </p>
                            <ol className="space-y-1.5">
                              {trip.stops.map((stop, sIdx) => {
                                const isFrom = sIdx === item.fromIdx;
                                const isTo = sIdx === item.toIdx;
                                const isInJourney =
                                  sIdx >= item.fromIdx && sIdx <= item.toIdx;
                                const meta =
                                  JOGJA_STATION_MAP[stop.stationCode];

                                return (
                                  <li
                                    key={`${trip.id}-${stop.stationCode}`}
                                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                                      isFrom
                                        ? "border-rose-500 bg-rose-500/12 font-bold text-[var(--text-primary)]"
                                        : isTo
                                          ? "border-emerald-500 bg-emerald-500/12 font-bold text-[var(--text-primary)]"
                                          : isInJourney
                                            ? "border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-primary)]"
                                            : "border-transparent bg-[var(--bg-main)]/40 text-[var(--text-secondary)] opacity-60"
                                    }`}
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <span
                                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                          isFrom
                                            ? "bg-rose-500"
                                            : isTo
                                              ? "bg-emerald-500"
                                              : isInJourney
                                                ? "bg-rose-400/70"
                                                : "bg-[var(--border-soft)]"
                                        }`}
                                      />
                                      <span className="truncate">
                                        {meta.name}
                                        {meta.alias ? ` (${meta.alias})` : ""}
                                      </span>
                                      {isFrom && (
                                        <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                          Naik
                                        </span>
                                      )}
                                      {isTo && (
                                        <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                          Turun
                                        </span>
                                      )}
                                    </div>

                                    <span className="shrink-0 font-mono text-[11px] font-bold">
                                      {stop.departureTime}
                                    </span>
                                  </li>
                                );
                              })}
                            </ol>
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
          Jadwal KRL Commuter Line Yogyakarta mengacu pada GAPEKA 2026 (KP-DJKA
          116 Tahun 2026, berlaku 1 Desember 2026) • Waktu Indonesia Barat (WIB)
        </footer>
      </main>
    </div>
  );
}