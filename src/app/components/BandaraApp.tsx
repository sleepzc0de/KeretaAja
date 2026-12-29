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
  Repeat,
  Search,
  Sparkles,
  Sun,
  Train,
  X,
} from "lucide-react";
import {
  BANDARA_STATION_MAP,
  BANDARA_STATIONS,
  BANDARA_TRIPS,
  BandaraDirection,
  BandaraStationCode,
  BandaraStationMeta,
  BandaraTrip,
  LOOP_COLORS,
} from "@/lib/bandara-schedules";
import {
  findBestDepartureIndex,
  formatDurationLabel,
  parseTimeToServiceMinutes,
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

type DirectionFilter = "ALL" | BandaraDirection;
type DayFilter = "ALL" | "WEEKDAY" | "WEEKEND";

interface MatchedBandaraSchedule {
  trip: BandaraTrip;
  fromIdx: number;
  toIdx: number;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number | null;
  activeSegmentLabel: string;
  passesDuriSwitchback: boolean;
  isBogorService: boolean;
}

const CORRIDOR_ORDER: readonly BandaraStationCode[] = [
  "BOO",
  "DPB",
  "MRI",
  "SUDB",
  "DU",
  "RW",
  "BPR",
  "BST",
];

const ORDERED_STATIONS: readonly BandaraStationMeta[] = CORRIDOR_ORDER.map(
  (code) => BANDARA_STATION_MAP[code]
);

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
  nowServiceMinutes: number | null
): { label: string; tone: "now" | "soon" | "later" | "passed" } | null {
  if (nowServiceMinutes === null) return null;
  const depMin = parseTimeToServiceMinutes(departureTime);
  if (depMin === null) return null;

  const diff = depMin - nowServiceMinutes;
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

interface BandaraStationComboboxProps {
  id: string;
  label: string;
  value: BandaraStationCode | "";
  onChange: (code: BandaraStationCode | "") => void;
  excludeCode?: BandaraStationCode | "";
  placeholder: string;
  optional?: boolean;
}

function BandaraStationCombobox({
  id,
  label,
  value,
  onChange,
  excludeCode,
  placeholder,
  optional = false,
}: BandaraStationComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedMeta = value ? BANDARA_STATION_MAP[value] : null;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ORDERED_STATIONS.filter((st) => {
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

  const selectOption = (code: BandaraStationCode | "") => {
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
              ? "border-sky-500 ring-2 ring-sky-500/20"
              : "border-[var(--border-soft)] hover:border-sky-500/50"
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
                isOpen ? "rotate-180 text-sky-500" : ""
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
                  ? "bg-sky-500/12 font-bold text-sky-700 dark:text-sky-300"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>Semua stasiun tujuan</span>
              {value === "" && <Check className="h-3.5 w-3.5" />}
            </button>
          )}

          {filteredOptions.length === 0 ? (
            <div className="px-3 py-5 text-center text-xs text-[var(--text-secondary)]">
              Stasiun &ldquo;{query}&rdquo; tidak ditemukan di jalur KA Bandara.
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
                      ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                      : isHighlighted
                        ? "bg-[var(--bg-main)] text-[var(--text-primary)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-main)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold">
                        {st.name}
                      </span>
                      {st.code === "BST" && (
                        <Plane className="h-3 w-3 shrink-0 text-sky-500" />
                      )}
                    </div>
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
                      <Check className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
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

export default function BandaraApp() {
  const [fromStation, setFromStation] = useState<BandaraStationCode | "">("");
  const [toStation, setToStation] = useState<BandaraStationCode | "">("");
  const [directionFilter, setDirectionFilter] =
    useState<DirectionFilter>("ALL");
  const [dayFilter, setDayFilter] = useState<DayFilter>("ALL");
  const [onlyBogorService, setOnlyBogorService] = useState<boolean>(false);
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

  const handleFromStationChange = (code: BandaraStationCode | "") => {
    setFromStation(code);
    if (code && code === toStation) {
      setToStation("");
    }
    setDirectionFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const handleCorridorClick = (code: BandaraStationCode) => {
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
    from: BandaraStationCode,
    to: BandaraStationCode
  ) => {
    setFromStation(from);
    setToStation(to);
    setDirectionFilter("ALL");
    setOnlyBogorService(false);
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
      const passesDuriSwitchback = duIdx > fromIdx && duIdx < toIdx;

      const activeSegmentLabel =
        duIdx !== -1 && fromIdx >= duIdx
          ? `KA ${trip.secondTrainNumber}`
          : duIdx !== -1 && toIdx <= duIdx
            ? `KA ${trip.firstTrainNumber}`
            : `KA ${trip.firstTrainNumber} / ${trip.secondTrainNumber}`;

      const isBogorService = trip.stops.some((s) => s.stationCode === "BOO");

      results.push({
        trip,
        fromIdx,
        toIdx,
        departureTime,
        arrivalTime,
        durationMinutes,
        activeSegmentLabel,
        passesDuriSwitchback,
        isBogorService,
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

  const hasBogorTripsInResult = useMemo(
    () => matchedSchedules.some((item) => item.isBogorService),
    [matchedSchedules]
  );

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return matchedSchedules.filter((item) => {
      if (
        directionFilter !== "ALL" &&
        item.trip.direction !== directionFilter
      ) {
        return false;
      }

      if (onlyBogorService && !item.isBogorService) {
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
    onlyBogorService,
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

  const fromOrderIdx = fromStation
    ? CORRIDOR_ORDER.indexOf(fromStation)
    : -1;
  const toOrderIdx = toStation ? CORRIDOR_ORDER.indexOf(toStation) : -1;

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-sky-500 hover:text-[var(--text-primary)]"
              title="Kembali ke beranda"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Beranda</span>
            </Link>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-xs">
              <Plane className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight tracking-tight sm:text-base">
                Jadwal KA Bandara Soekarno-Hatta
              </h1>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                Commuter Line Basoetta • GAPEKA 2026 • 70 Perjalanan Terusan
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/krl"
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-sky-500 hover:text-[var(--text-primary)] sm:inline-flex"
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-sky-500 cursor-pointer"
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
        {/* Panel Pencarian Stasiun (Searchable) + Peta Jalur Interaktif */}
        <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5">
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
            <BandaraStationCombobox
              id="bandara-from-input"
              label="Stasiun Keberangkatan"
              value={fromStation}
              onChange={handleFromStationChange}
              placeholder="Ketik stasiun (cth: Manggarai, BNI City, BST)..."
            />

            <button
              type="button"
              onClick={handleSwapStations}
              disabled={!fromStation || !toStation}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 text-xs font-semibold text-[var(--text-primary)] transition hover:border-sky-500 hover:text-sky-600 disabled:cursor-not-allowed disabled:opacity-45 md:w-11 md:px-0 cursor-pointer"
              title="Tukar stasiun asal & tujuan"
              aria-label="Tukar stasiun asal dan tujuan"
            >
              <ArrowRightLeft className="h-4 w-4" />
              <span className="md:hidden">Tukar Asal &amp; Tujuan</span>
            </button>

            <BandaraStationCombobox
              id="bandara-to-input"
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

          {/* Peta Koridor 8 Stasiun Interaktif */}
          <div className="mt-4 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)]/75 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[var(--text-secondary)]">
                Jalur KA Bandara (klik stasiun untuk pilih{" "}
                {!fromStation ? "asal" : !toStation ? "tujuan" : "ubah tujuan"}
                ):
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] text-sky-600 dark:text-sky-400">
                <Repeat className="h-3 w-3" />
                Duri (DU) = balik arah 3 mnt tanpa turun
              </span>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {ORDERED_STATIONS.map((st, idx) => {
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
                      className={`group flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                        isOrigin
                          ? "border-sky-600 bg-sky-600 text-white shadow-xs"
                          : isDest
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                            : isBetween
                              ? "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300"
                              : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-sky-500/60 hover:text-[var(--text-primary)]"
                      }`}
                      title={`${st.name}${st.alias ? ` (${st.alias})` : ""}`}
                    >
                      <span className="font-mono text-[10px] font-bold">
                        {st.code}
                      </span>
                      <span className="hidden sm:inline">
                        {st.code === "BST" ? "Bandara" : st.name}
                      </span>
                      {st.code === "DU" && (
                        <Repeat className="h-2.5 w-2.5 opacity-80" />
                      )}
                      {st.code === "BST" && (
                        <Plane className="h-2.5 w-2.5 opacity-90" />
                      )}
                    </button>

                    {idx < ORDERED_STATIONS.length - 1 && (
                      <span
                        className={`h-0.5 w-2.5 rounded-full ${
                          fromOrderIdx !== -1 &&
                          toOrderIdx !== -1 &&
                          idx >= Math.min(fromOrderIdx, toOrderIdx) &&
                          idx < Math.max(fromOrderIdx, toOrderIdx)
                            ? "bg-sky-500"
                            : "bg-[var(--border-soft)]"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Filter Arah & Khusus Bogor */}
          {fromStation &&
            (availableDirections.length > 1 || hasBogorTripsInResult) && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {availableDirections.length > 1 && (
                  <>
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
                      Ke Bandara Soetta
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
                  </>
                )}

                {hasBogorTripsInResult &&
                  fromStation !== "BOO" &&
                  fromStation !== "DPB" &&
                  toStation !== "BOO" &&
                  toStation !== "DPB" && (
                    <button
                      type="button"
                      onClick={() => setOnlyBogorService((prev) => !prev)}
                      className={`ml-auto inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        onlyBogorService
                          ? "border-purple-500 bg-purple-600 text-white"
                          : "border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-purple-500/50 hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Rute Bogor Saja</span>
                    </button>
                  )}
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
                  placeholder="Filter No. KA (801), Loop (L1), Bogor..."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] py-2 pr-8 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-sky-500 focus:outline-none"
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
          <section className="space-y-4">
            <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)] px-5 py-8 text-center sm:py-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                <MapPin className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-sm font-bold text-[var(--text-primary)] sm:text-base">
                Ketik atau Pilih Rute Populer KA Bandara
              </h2>
              <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-[var(--text-secondary)]">
                Jadwal keberangkatan tersedia setiap 30 menit (04.52 – 23.43
                WIB) dengan rangkaian seri EA203 (6 kereta). Klik rute populer
                di bawah atau ketik stasiun asal pada kolom pencarian di atas.
              </p>

              {/* Kartu Rute Populer */}
              <div className="mx-auto mt-6 grid max-w-3xl grid-cols-1 gap-2.5 text-left sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    from: "MRI" as BandaraStationCode,
                    to: "BST" as BandaraStationCode,
                    title: "Manggarai → Bandara",
                    meta: "~46 mnt • Tiap 30 mnt",
                  },
                  {
                    from: "SUDB" as BandaraStationCode,
                    to: "BST" as BandaraStationCode,
                    title: "BNI City → Bandara",
                    meta: "~39 mnt • Pusat Sudirman",
                  },
                  {
                    from: "BST" as BandaraStationCode,
                    to: "MRI" as BandaraStationCode,
                    title: "Bandara → Manggarai",
                    meta: "~46 mnt • 05.57 – 22.57",
                  },
                  {
                    from: "BST" as BandaraStationCode,
                    to: "SUDB" as BandaraStationCode,
                    title: "Bandara → BNI City",
                    meta: "~40 mnt • Akses MRT/LRT",
                  },
                  {
                    from: "BOO" as BandaraStationCode,
                    to: "BST" as BandaraStationCode,
                    title: "Bogor → Bandara",
                    meta: "~1j 54m • 3 jadwal langsung",
                  },
                  {
                    from: "BPR" as BandaraStationCode,
                    to: "BST" as BandaraStationCode,
                    title: "Batuceper → Bandara",
                    meta: "~11 mnt • Akses Tangerang",
                  },
                ].map((preset) => (
                  <button
                    key={`${preset.from}-${preset.to}`}
                    type="button"
                    onClick={() => applyPresetRoute(preset.from, preset.to)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-3 transition hover:border-sky-500 hover:bg-sky-500/8 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--text-primary)] group-hover:text-sky-600 dark:group-hover:text-sky-400">
                        {preset.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {preset.meta}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform group-hover:translate-x-0.5 group-hover:text-sky-500" />
                  </button>
                ))}
              </div>
            </div>

            {/* Info Ringkas Operasional */}
            <div className="flex items-start gap-2.5 rounded-2xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-xs">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <p className="leading-relaxed text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">
                  Info Balik Arah di Duri:
                </strong>{" "}
                Kereta berhenti 3 menit di Stasiun Duri (DU) untuk ganti arah
                dan nomor KA (ganjil ↔ genap). Penumpang{" "}
                <strong className="text-[var(--text-primary)]">
                  tetap duduk di kereta yang sama
                </strong>{" "}
                tanpa perlu turun atau pindah peron.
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

            {/* Ringkasan Estimasi Tarif KA Bandara */}
            {toStation && toStation !== fromStation && (
              <TrainFareSummaryCard
                mode="KA_BANDARA"
                origin={fromStation}
                destination={toStation}
              />
            )}

            {/* Daftar Jadwal */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                    {BANDARA_STATION_MAP[fromStation].name}
                    {toStation
                      ? ` → ${BANDARA_STATION_MAP[toStation].name}`
                      : " — Semua Tujuan"}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Menampilkan <strong>{filteredSchedules.length}</strong>{" "}
                    perjalanan
                    {onlyUpcoming
                      ? " akan datang (WIB)"
                      : " (sehari penuh)"}{" "}
                    • Sarana EA203 (6 SF)
                    {!toStation && (
                      <>
                        {" "}
                        • Tarif di tiap kartu sesuai stasiun akhir (
                        <Link
                          href="/tarif"
                          className="font-semibold text-sky-600 underline underline-offset-2 dark:text-sky-400"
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
                  <Plane className="mx-auto h-8 w-8 text-[var(--text-secondary)] opacity-60" />
                  <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    Tidak ada jadwal KA Bandara ditemukan
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {onlyUpcoming
                      ? "Jam keberangkatan hari ini sudah lewat atau terfilter. Coba tampilkan semua jam."
                      : "Periksa kombinasi stasiun asal/tujuan atau reset filter di bawah."}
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
                        Semua Hari (Kerja &amp; Libur)
                      </button>
                    )}
                    {onlyBogorService && (
                      <button
                        type="button"
                        onClick={() => setOnlyBogorService(false)}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-sky-500 cursor-pointer"
                      >
                        Matikan Filter Bogor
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
                      nowServiceMinutes
                    );
                    const destStopCode = trip.stops[item.toIdx].stationCode;

                    return (
                      <article
                        key={rowKey}
                        className={`rounded-2xl border bg-[var(--bg-surface)] p-4 transition ${
                          isBest
                            ? "border-sky-500 shadow-sm ring-1 ring-sky-500/30"
                            : "border-[var(--border-soft)] hover:border-sky-500/50"
                        }`}
                      >
                        {/* Baris Atas: Lencana KA + Tombol Aksi */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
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
                            {item.isBogorService && (
                              <span className="rounded-md bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                                Langsung Bogor
                              </span>
                            )}
                            {countdown && (
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  countdown.tone === "now"
                                    ? "bg-emerald-500 text-white"
                                    : countdown.tone === "soon"
                                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                      : countdown.tone === "passed"
                                        ? "bg-[var(--bg-main)] text-[var(--text-secondary)]"
                                        : "bg-sky-500/12 text-sky-700 dark:text-sky-300"
                                }`}
                              >
                                {countdown.label}
                              </span>
                            )}
                            <TrainFareBadge
                              mode="KA_BANDARA"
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
                                  className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold ${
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
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-sky-500/50 hover:text-[var(--text-primary)] cursor-pointer"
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
                                {BANDARA_STATION_MAP[fromStation].name} (
                                {fromStation})
                              </p>
                            </div>

                            <div className="flex flex-1 flex-col items-center px-1">
                              {item.durationMinutes !== null && (
                                <span className="mb-1 rounded-full bg-sky-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                                  {formatDurationLabel(item.durationMinutes)}
                                </span>
                              )}
                              <div className="flex w-full items-center">
                                <span className="h-2 w-2 rounded-full bg-sky-500" />
                                <span className="h-0.5 flex-1 bg-gradient-to-r from-sky-500 to-emerald-500" />
                                <ArrowRight className="h-3.5 w-3.5 -ml-1 text-emerald-500" />
                              </div>
                              <span className="mt-1 text-center text-[10px] text-[var(--text-secondary)]">
                                {item.passesDuriSwitchback
                                  ? "Via Duri (balik arah 3 mnt)"
                                  : `${item.toIdx - item.fromIdx} segmen langsung`}
                              </span>
                            </div>

                            <div className="text-right">
                              <p className="font-mono text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                                {item.arrivalTime}
                              </p>
                              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                {BANDARA_STATION_MAP[destStopCode].name} (
                                {destStopCode})
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Relasi & Catatan */}
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                          <span>
                            Relasi lengkap:{" "}
                            <strong className="font-semibold text-[var(--text-primary)]">
                              {trip.relation}
                            </strong>
                          </span>
                          <span className="text-[11px]">
                            {trip.trainSeries} • {trip.carCount} Kereta
                          </span>
                        </div>

                        {trip.notes && (
                          <p className="mt-2 inline-block rounded-md bg-[var(--status-warn-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-warn-text)]">
                            Catatan: {trip.notes} (Hanya Hari Kerja)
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
                            line="BANDARA"
                            stationCode={fromStation}
                            initialQuota={commentQuota}
                            onSyncMeta={handleSyncCommentMeta}
                          />
                        )}

                        {/* Timeline Stasiun Singgah */}
                        {isStopsExpanded && (
                          <div className="mt-3.5 border-t border-[var(--border-soft)] pt-3.5">
                            <p className="mb-2.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                              Detail Pemberhentian (KA {trip.firstTrainNumber} →{" "}
                              {trip.secondTrainNumber}):
                            </p>
                            <ol className="space-y-1.5">
                              {trip.stops.map((stop, sIdx) => {
                                const isFrom = sIdx === item.fromIdx;
                                const isTo = sIdx === item.toIdx;
                                const isInJourney =
                                  sIdx >= item.fromIdx && sIdx <= item.toIdx;
                                const meta =
                                  BANDARA_STATION_MAP[stop.stationCode];

                                return (
                                  <li
                                    key={`${trip.id}-${stop.stationCode}`}
                                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                                      isFrom
                                        ? "border-sky-500 bg-sky-500/12 font-bold text-[var(--text-primary)]"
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
                                            ? "bg-sky-500"
                                            : isTo
                                              ? "bg-emerald-500"
                                              : isInJourney
                                                ? "bg-sky-400/70"
                                                : "bg-[var(--border-soft)]"
                                        }`}
                                      />
                                      <span className="truncate">
                                        {meta.name}
                                        {meta.alias ? ` (${meta.alias})` : ""}
                                      </span>
                                      {isFrom && (
                                        <span className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                          Naik
                                        </span>
                                      )}
                                      {isTo && (
                                        <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                          Turun
                                        </span>
                                      )}
                                      {stop.isSwitchback && (
                                        <span className="hidden items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 sm:inline-flex">
                                          <Repeat className="h-2.5 w-2.5" />
                                          Balik arah 3 mnt
                                        </span>
                                      )}
                                    </div>

                                    <span className="shrink-0 font-mono text-[11px] font-bold">
                                      {stop.isSwitchback && stop.arrivalTime
                                        ? `${stop.arrivalTime} → ${stop.departureTime}`
                                        : stop.departureTime}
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
          Jadwal KA Bandara Soekarno-Hatta mengacu pada GAPEKA 2026 (KP-DJKA 116
          Tahun 2026, berlaku 1 Desember 2026) • Waktu Indonesia Barat (WIB)
        </footer>
      </main>
    </div>
  );
}