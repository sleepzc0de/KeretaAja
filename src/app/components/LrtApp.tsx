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
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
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
  Sun,
  Train,
  X,
  Zap,
} from "lucide-react";
import {
  ALL_LRT_ORDERS,
  BEKASI_TO_DKAL_ORDER,
  CIBUBUR_TO_DKAL_ORDER,
  LRT_HOLIDAY_TRIPS,
  LRT_STATION_MAP,
  LRT_STATIONS,
  LRT_WEEKDAY_TRIPS,
  LrtDayType,
  LrtDirection,
  LrtLineCode,
  LrtStationCode,
  LrtTrip,
  getLrtLoopColor,
} from "@/lib/lrt-schedules";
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

type LineFilter = "ALL" | LrtLineCode;
type DirectionFilter = "ALL" | LrtDirection;

interface MatchedLrtSchedule {
  trip: LrtTrip;
  fromIdx: number;
  toIdx: number;
  departureTime: string;
  arrivalTime: string;
  departureEstimated: boolean;
  arrivalEstimated: boolean;
  durationMinutes: number | null;
}

const SHARED_STATIONS_ORDER: readonly LrtStationCode[] = [
  "CWG",
  "CIL",
  "CKK",
  "PAN",
  "KUA",
  "RAS",
  "SET",
  "DKAL",
];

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
      tone: diff <= 15 ? "soon" : "later",
    };
  }
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return {
    label: m > 0 ? `${h}j ${m}m lagi` : `${h} jam lagi`,
    tone: "later",
  };
}

function getReachableDestinations(
  fromCode: LrtStationCode | "",
  dayType: LrtDayType
): Set<LrtStationCode> | null {
  if (!fromCode) return null;
  const orders =
    dayType === "HOLIDAY"
      ? [BEKASI_TO_DKAL_ORDER, CIBUBUR_TO_DKAL_ORDER]
      : ALL_LRT_ORDERS;

  const set = new Set<LrtStationCode>();
  for (const order of orders) {
    const idx = order.indexOf(fromCode);
    if (idx !== -1) {
      for (let i = idx + 1; i < order.length; i++) {
        set.add(order[i]);
      }
    }
  }
  return set;
}

interface LrtStationComboboxProps {
  id: string;
  label: string;
  value: LrtStationCode | "";
  onChange: (code: LrtStationCode | "") => void;
  allowedCodes?: Set<LrtStationCode> | null;
  excludeCode?: LrtStationCode | "";
  placeholder: string;
  optional?: boolean;
}

function LrtStationCombobox({
  id,
  label,
  value,
  onChange,
  allowedCodes,
  excludeCode,
  placeholder,
  optional = false,
}: LrtStationComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedMeta = value ? LRT_STATION_MAP[value] : null;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LRT_STATIONS.filter((st) => {
      if (excludeCode && st.code === excludeCode) return false;
      if (allowedCodes && !allowedCodes.has(st.code)) return false;
      if (!q) return true;
      const branchLabel =
        st.branch === "BEKASI"
          ? "lin bekasi"
          : st.branch === "CIBUBUR"
            ? "lin cibubur"
            : "jalur bersama";
      const searchable = [st.name, st.code, st.alias ?? "", branchLabel]
        .join(" ")
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [query, excludeCode, allowedCodes]);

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

  const selectOption = (code: LrtStationCode | "") => {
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
    ? `${selectedMeta.name} — ${selectedMeta.code}`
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
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[var(--border-soft)] hover:border-amber-500/50"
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
                isOpen ? "rotate-180 text-amber-500" : ""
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
                  ? "bg-amber-500/15 font-bold text-amber-700 dark:text-amber-300"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>Semua tujuan (ke stasiun akhir)</span>
              {value === "" && <Check className="h-3.5 w-3.5" />}
            </button>
          )}

          {filteredOptions.length === 0 ? (
            <div className="px-3 py-5 text-center text-xs text-[var(--text-secondary)]">
              Stasiun &ldquo;{query}&rdquo; tidak tersedia langsung pada mode
              dan stasiun asal ini.
            </div>
          ) : (
            filteredOptions.map((st, idx) => {
              const isSelected = st.code === value;
              const isHighlighted = idx === activeIndex;
              const badgeColor =
                st.branch === "BEKASI"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : st.branch === "CIBUBUR"
                    ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300";
              const branchShort =
                st.branch === "BEKASI"
                  ? "Bekasi"
                  : st.branch === "CIBUBUR"
                    ? "Cibubur"
                    : "Bersama";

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
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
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
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${badgeColor}`}
                      >
                        {branchShort}
                      </span>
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
                      <Check className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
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

const WEEKDAY_PRESETS = [
  {
    from: "JTM" as LrtStationCode,
    to: "DKAL" as LrtStationCode,
    title: "Jati Mulya → Dukuh Atas",
    meta: "~49 mnt • Lin Bekasi",
  },
  {
    from: "DKAL" as LrtStationCode,
    to: "JTM" as LrtStationCode,
    title: "Dukuh Atas → Jati Mulya",
    meta: "~49 mnt • Lin Bekasi",
  },
  {
    from: "HAR" as LrtStationCode,
    to: "DKAL" as LrtStationCode,
    title: "Harjamukti → Dukuh Atas",
    meta: "~47 mnt • Lin Cibubur",
  },
  {
    from: "DKAL" as LrtStationCode,
    to: "HAR" as LrtStationCode,
    title: "Dukuh Atas → Harjamukti",
    meta: "~48 mnt • Lin Cibubur",
  },
  {
    from: "DKAL" as LrtStationCode,
    to: "HAL" as LrtStationCode,
    title: "Dukuh Atas → Halim (WHOOSH)",
    meta: "~27 mnt • Integrasi KCIC",
  },
  {
    from: "HAL" as LrtStationCode,
    to: "DKAL" as LrtStationCode,
    title: "Halim (WHOOSH) → Dukuh Atas",
    meta: "~27 mnt • Integrasi KCIC",
  },
] as const;

const HOLIDAY_PRESETS = [
  {
    from: "JTM" as LrtStationCode,
    to: "DKAL" as LrtStationCode,
    title: "Jati Mulya → Dukuh Atas",
    meta: "~52 mnt • Lin Bekasi (69 KA)",
  },
  {
    from: "HAR" as LrtStationCode,
    to: "DKAL" as LrtStationCode,
    title: "Harjamukti → Dukuh Atas",
    meta: "~49 mnt • Lin Cibubur (67 KA)",
  },
  {
    from: "CWG" as LrtStationCode,
    to: "DKAL" as LrtStationCode,
    title: "Cawang → Dukuh Atas",
    meta: "~23–24 mnt • 136 KA (2 Lin)",
  },
  {
    from: "HAL" as LrtStationCode,
    to: "DKAL" as LrtStationCode,
    title: "Halim (WHOOSH) → Dukuh Atas",
    meta: "~29 mnt • Integrasi KCIC",
  },
  {
    from: "BEK" as LrtStationCode,
    to: "DKAL" as LrtStationCode,
    title: "Bekasi Barat → Dukuh Atas",
    meta: "~47 mnt • Lin Bekasi",
  },
  {
    from: "KAM" as LrtStationCode,
    to: "DKAL" as LrtStationCode,
    title: "Kp. Rambutan → Dukuh Atas",
    meta: "~36–37 mnt • Lin Cibubur",
  },
] as const;

export default function LrtApp() {
  const [dayType, setDayType] = useState<LrtDayType>("WEEKDAY");
  const [todayLabel, setTodayLabel] = useState<string>("");

  const [fromStation, setFromStation] = useState<LrtStationCode | "">("");
  const [toStation, setToStation] = useState<LrtStationCode | "">("");
  const [lineFilter, setLineFilter] = useState<LineFilter>("ALL");
  const [directionFilter, setDirectionFilter] =
    useState<DirectionFilter>("ALL");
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
    const weekdayEn = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      weekday: "short",
    }).format(now);
    const weekdayId = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
    }).format(now);
    setTodayLabel(weekdayId);
    if (weekdayEn === "Sat" || weekdayEn === "Sun") {
      setDayType("HOLIDAY");
    }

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

  const activeTripsPool =
    dayType === "HOLIDAY" ? LRT_HOLIDAY_TRIPS : LRT_WEEKDAY_TRIPS;

  const reachableDestinations = useMemo(
    () => getReachableDestinations(fromStation, dayType),
    [fromStation, dayType]
  );

  const handleDayTypeChange = (nextDayType: LrtDayType) => {
    if (nextDayType === dayType) return;
    setDayType(nextDayType);
    setLineFilter("ALL");
    setDirectionFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);

    if (nextDayType === "HOLIDAY") {
      if (fromStation === "DKAL") {
        setFromStation("");
        setToStation("");
        return;
      }
      const nextReachable = getReachableDestinations(fromStation, "HOLIDAY");
      if (toStation && (!nextReachable || !nextReachable.has(toStation))) {
        setToStation("");
      }
    }
  };

  const handleFromStationChange = (code: LrtStationCode | "") => {
    if (dayType === "HOLIDAY" && code === "DKAL") return;
    setFromStation(code);
    const nextReachable = getReachableDestinations(code, dayType);
    if (toStation && (!nextReachable || !nextReachable.has(toStation))) {
      setToStation("");
    }
    setLineFilter("ALL");
    setDirectionFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const handleSwapStations = () => {
    if (dayType === "HOLIDAY" || !fromStation || !toStation) return;
    setFromStation(toStation);
    setToStation(fromStation);
    setLineFilter("ALL");
    setDirectionFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const handleCorridorClick = (code: LrtStationCode) => {
    if (!fromStation) {
      if (dayType === "HOLIDAY" && code === "DKAL") return;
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
    if (reachableDestinations?.has(code)) {
      setToStation(code);
      setDirectionFilter("ALL");
      setOpenCommentKey(null);
      return;
    }
    if (dayType === "HOLIDAY" && code === "DKAL") return;
    handleFromStationChange(code);
  };

  const applyPresetRoute = (from: LrtStationCode, to: LrtStationCode) => {
    setFromStation(from);
    setToStation(to);
    setLineFilter("ALL");
    setDirectionFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const matchedSchedules = useMemo<MatchedLrtSchedule[]>(() => {
    if (!fromStation) return [];

    const results: MatchedLrtSchedule[] = [];

    for (const trip of activeTripsPool) {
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
      const depMin = parseTimeToServiceMinutes(fromStop.departureTime);
      const arrMin = parseTimeToServiceMinutes(toStop.departureTime);
      const durationMinutes =
        depMin !== null && arrMin !== null && arrMin >= depMin
          ? arrMin - depMin
          : null;

      results.push({
        trip,
        fromIdx,
        toIdx,
        departureTime: fromStop.departureTime,
        arrivalTime: toStop.departureTime,
        departureEstimated: fromStop.isEstimated,
        arrivalEstimated: toStop.isEstimated,
        durationMinutes,
      });
    }

    return results.sort((a, b) => {
      const minA = parseTimeToServiceMinutes(a.departureTime) ?? 9999;
      const minB = parseTimeToServiceMinutes(b.departureTime) ?? 9999;
      return minA - minB;
    });
  }, [fromStation, toStation, activeTripsPool]);

  const availableLines = useMemo(() => {
    const lines = new Set<LrtLineCode>();
    for (const item of matchedSchedules) {
      lines.add(item.trip.line);
    }
    return Array.from(lines);
  }, [matchedSchedules]);

  const availableDirections = useMemo(() => {
    const dirs = new Set<LrtDirection>();
    for (const item of matchedSchedules) {
      dirs.add(item.trip.direction);
    }
    return Array.from(dirs);
  }, [matchedSchedules]);

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return matchedSchedules.filter((item) => {
      if (lineFilter !== "ALL" && item.trip.line !== lineFilter) {
        return false;
      }

      if (
        directionFilter !== "ALL" &&
        item.trip.direction !== directionFilter
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          item.trip.trainNumber,
          item.trip.relation,
          item.trip.loopCode,
          item.trip.connectionInfo,
          item.trip.line === "BEKASI" ? "lin bekasi" : "lin cibubur",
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
    lineFilter,
    directionFilter,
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

  const activePresets =
    dayType === "HOLIDAY" ? HOLIDAY_PRESETS : WEEKDAY_PRESETS;

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-amber-500 hover:text-[var(--text-primary)]"
              title="Kembali ke beranda"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Beranda</span>
            </Link>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs">
              <Train className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight tracking-tight sm:text-base">
                Jadwal LRT Jabodebek
              </h1>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                Lin Bekasi &amp; Lin Cibubur •{" "}
                {dayType === "HOLIDAY"
                  ? "Hari Libur (Arah DKAL)"
                  : "Hari Biasa (PP 2 Arah)"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/krl"
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-amber-500 hover:text-[var(--text-primary)] lg:inline-flex"
            >
              <Train className="h-3.5 w-3.5" />
              <span>KRL</span>
            </Link>

            <Link
              href="/whoosh"
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-red-500 hover:text-[var(--text-primary)] sm:inline-flex"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>WHOOSH</span>
            </Link>

            <Link
              href="/bandara"
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-sky-500 hover:text-[var(--text-primary)] lg:inline-flex"
            >
              <Plane className="h-3.5 w-3.5" />
              <span>KA Bandara</span>
            </Link>

            {wibClock && (
              <div className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)] md:inline-flex">
                <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>{wibClock} WIB</span>
              </div>
            )}

            <DonateButton />

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-amber-500 cursor-pointer"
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
        {/* Panel Pencarian Stasiun + Toggle Hari Biasa / Libur */}
        <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5">
          <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex self-start rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-1">
              <button
                type="button"
                onClick={() => handleDayTypeChange("WEEKDAY")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  dayType === "WEEKDAY"
                    ? "bg-amber-600 text-white shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Hari Biasa</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    dayType === "WEEKDAY"
                      ? "bg-white/20 text-white"
                      : "bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {LRT_WEEKDAY_TRIPS.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleDayTypeChange("HOLIDAY")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  dayType === "HOLIDAY"
                    ? "bg-violet-600 text-white shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Hari Libur</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    dayType === "HOLIDAY"
                      ? "bg-white/20 text-white"
                      : "bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {LRT_HOLIDAY_TRIPS.length}
                </span>
              </button>
            </div>

            {todayLabel && (
              <span className="text-[11px] text-[var(--text-secondary)]">
                Hari ini: <strong className="text-[var(--text-primary)]">{todayLabel}</strong> (WIB) • Pilih manual untuk libur nasional
              </span>
            )}
          </div>

          <div
            className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] ${
              dayType === "HOLIDAY"
                ? "border-violet-500/25 bg-violet-500/10"
                : "border-amber-500/25 bg-amber-500/10"
            }`}
          >
            {dayType === "HOLIDAY" ? (
              <span className="font-semibold text-violet-800 dark:text-violet-200">
                Mode Libur: <strong>{LRT_HOLIDAY_TRIPS.length} KA</strong> arah{" "}
                <strong>Dukuh Atas BNI (DKAL)</strong> (05.25 – 23.05 WIB) • Jam
                berangkat asal resmi, jam CWG/datang estimasi &amp; No. KA
                rekonstruksi
              </span>
            ) : (
              <span className="font-semibold text-amber-800 dark:text-amber-200">
                Mode Hari Biasa:{" "}
                <strong>{LRT_WEEKDAY_TRIPS.length} KA PP</strong> (05.12 – 23.50
                WIB) • Patokan resmi JTM, HAR, CWG &amp; DKAL
              </span>
            )}
            <span className="text-[10px] text-[var(--text-secondary)]">
              Sarana iE203 (6 kereta)
            </span>
          </div>

          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
            <LrtStationCombobox
              id="lrt-from-input"
              label="Stasiun Keberangkatan"
              value={fromStation}
              onChange={handleFromStationChange}
              excludeCode={dayType === "HOLIDAY" ? "DKAL" : undefined}
              placeholder={
                dayType === "HOLIDAY"
                  ? "Ketik stasiun (cth: Jati Mulya, Harjamukti, Halim, Cawang)..."
                  : "Ketik stasiun (cth: Dukuh Atas, Jati Mulya, Harjamukti, Halim)..."
              }
            />

            <button
              type="button"
              onClick={handleSwapStations}
              disabled={dayType === "HOLIDAY" || !fromStation || !toStation}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-amber-500 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-45 md:w-11 cursor-pointer"
              title={
                dayType === "HOLIDAY"
                  ? "Tukar arah belum tersedia pada jadwal Hari Libur (saat ini hanya arah DKAL)"
                  : "Tukar stasiun asal dan tujuan"
              }
              aria-label="Tukar stasiun asal dan tujuan"
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span className="md:hidden">Tukar Arah</span>
            </button>

            <LrtStationCombobox
              id="lrt-to-input"
              label={
                dayType === "HOLIDAY"
                  ? "Stasiun Tujuan (Arah Dukuh Atas)"
                  : "Stasiun Tujuan"
              }
              value={toStation}
              onChange={(code) => {
                setToStation(code);
                setDirectionFilter("ALL");
                setOpenCommentKey(null);
              }}
              allowedCodes={reachableDestinations}
              excludeCode={fromStation}
              optional
              placeholder={
                dayType === "HOLIDAY"
                  ? "Ketik tujuan (default: Dukuh Atas BNI / DKAL)..."
                  : "Ketik tujuan (kosongkan untuk semua arah)..."
              }
            />
          </div>

          {/* Peta Koridor 2 Cabang (Lin Bekasi, Lin Cibubur & Jalur Bersama) */}
          <div className="mt-4 space-y-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)]/75 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[var(--text-secondary)]">
                Peta 18 Stasiun LRT (klik stasiun untuk pilih asal/tujuan):
              </span>
              <span className="text-[10px] text-[var(--text-secondary)]">
                {dayType === "HOLIDAY" ? (
                  <>
                    Jam asal resmi: <strong>JTM</strong>, <strong>HAR</strong>
                  </>
                ) : (
                  <>
                    Patokan resmi: <strong>JTM</strong>, <strong>HAR</strong>,{" "}
                    <strong>CWG</strong>, <strong>DKAL</strong>
                  </>
                )}
              </span>
            </div>

            {/* Cabang Lin Bekasi */}
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Lin Bekasi (JTM {dayType === "HOLIDAY" ? "→" : "⇄"} HAL)
              </p>
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {(["JTM", "BEK", "CK2", "CK1", "JBA", "HAL"] as const).map(
                  (code) => {
                    const st = LRT_STATION_MAP[code];
                    const isOrigin = code === fromStation;
                    const isDest = code === toStation;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleCorridorClick(code)}
                        className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          isOrigin
                            ? "border-amber-600 bg-amber-600 text-white shadow-xs"
                            : isDest
                              ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                              : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-emerald-500 hover:text-[var(--text-primary)]"
                        }`}
                        title={`${st.name}${st.alias ? ` (${st.alias})` : ""}`}
                      >
                        <span className="font-mono text-[10px] font-bold">
                          {code}
                        </span>{" "}
                        <span className="hidden sm:inline">{st.name}</span>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Cabang Lin Cibubur */}
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                Lin Cibubur (HAR {dayType === "HOLIDAY" ? "→" : "⇄"} TMI)
              </p>
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {(["HAR", "CRC", "KAM", "TMI"] as const).map((code) => {
                  const st = LRT_STATION_MAP[code];
                  const isOrigin = code === fromStation;
                  const isDest = code === toStation;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleCorridorClick(code)}
                      className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        isOrigin
                          ? "border-amber-600 bg-amber-600 text-white shadow-xs"
                          : isDest
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                            : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-sky-500 hover:text-[var(--text-primary)]"
                      }`}
                      title={`${st.name}${st.alias ? ` (${st.alias})` : ""}`}
                    >
                      <span className="font-mono text-[10px] font-bold">
                        {code}
                      </span>{" "}
                      <span className="hidden sm:inline">{st.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Jalur Bersama */}
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Jalur Bersama (CWG {dayType === "HOLIDAY" ? "→" : "⇄"} DKAL)
              </p>
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {SHARED_STATIONS_ORDER.map((code) => {
                  const st = LRT_STATION_MAP[code];
                  const isOrigin = code === fromStation;
                  const isDest = code === toStation;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleCorridorClick(code)}
                      className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        isOrigin
                          ? "border-amber-600 bg-amber-600 text-white shadow-xs"
                          : isDest
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                            : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-amber-500 hover:text-[var(--text-primary)]"
                      }`}
                      title={`${st.name}${st.alias ? ` (${st.alias})` : ""}`}
                    >
                      <span className="font-mono text-[10px] font-bold">
                        {code}
                      </span>{" "}
                      <span className="hidden sm:inline">{st.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Filter Arah + Lin Bekasi/Cibubur + Search + Jam */}
          {fromStation && (
            <div className="mt-3.5 flex flex-col gap-2.5 border-t border-[var(--border-soft)] pt-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {availableDirections.length > 1 && (
                  <div className="inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-0.5 text-xs">
                    {(
                      [
                        { id: "ALL", label: "2 Arah" },
                        { id: "TO_DKAL", label: "Ke Dukuh Atas" },
                        { id: "FROM_DKAL", label: "Ke JTM / HAR" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDirectionFilter(opt.id)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                          directionFilter === opt.id
                            ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {availableLines.length > 1 && (
                  <div className="inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-0.5 text-xs">
                    {(
                      [
                        { id: "ALL", label: "Semua Lin" },
                        { id: "BEKASI", label: "Lin Bekasi" },
                        { id: "CIBUBUR", label: "Lin Cibubur" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLineFilter(opt.id)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                          lineFilter === opt.id
                            ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="relative flex-1 sm:min-w-[210px]">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      dayType === "HOLIDAY"
                        ? "Filter No. KA (3001, 4001), Loop (L1)..."
                        : "Filter No. KA (LRT60.4), Loop (L1)..."
                    }
                    className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] py-2 pr-8 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-amber-500 focus:outline-none"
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
              </div>

              <div className="inline-flex shrink-0 self-start rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-0.5 text-xs lg:self-auto">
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
          )}
        </section>

        {/* Tampilan Awal sebelum Stasiun Dipilih */}
        {!fromStation ? (
          <section className="space-y-4">
            <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)] px-5 py-8 text-center sm:py-10">
              <div
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
                  dayType === "HOLIDAY"
                    ? "bg-violet-500/15 text-violet-600 dark:text-violet-400"
                    : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                }`}
              >
                <MapPin className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-sm font-bold text-[var(--text-primary)] sm:text-base">
                {dayType === "HOLIDAY"
                  ? "Rute Populer LRT Jabodebek (Hari Libur — Arah Dukuh Atas)"
                  : "Ketik atau Pilih Rute Populer LRT Jabodebek"}
              </h2>
              <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-[var(--text-secondary)]">
                {dayType === "HOLIDAY"
                  ? `Menampilkan ${LRT_HOLIDAY_TRIPS.length} jadwal keberangkatan Hari Libur arah Dukuh Atas BNI pukul 05.25 – 23.05 WIB (Lin Bekasi 69 KA & Lin Cibubur 67 KA).`
                  : `Menampilkan ${LRT_WEEKDAY_TRIPS.length} jadwal perjalanan pulang-pergi Hari Biasa untuk Lin Bekasi (Jati Mulya ⇄ Dukuh Atas) dan Lin Cibubur (Harjamukti ⇄ Dukuh Atas) pukul 05.12 – 23.50 WIB.`}
              </p>

              <div className="mx-auto mt-6 grid max-w-3xl grid-cols-1 gap-2.5 text-left sm:grid-cols-2 lg:grid-cols-3">
                {activePresets.map((preset) => (
                  <button
                    key={`${dayType}-${preset.from}-${preset.to}`}
                    type="button"
                    onClick={() => applyPresetRoute(preset.from, preset.to)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-3 transition hover:border-amber-500 hover:bg-amber-500/8 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--text-primary)] group-hover:text-amber-600 dark:group-hover:text-amber-400">
                        {preset.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {preset.meta}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform group-hover:translate-x-0.5 group-hover:text-amber-500" />
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
                dayType === "HOLIDAY"
                  ? "border-violet-500/25 bg-violet-500/10"
                  : "border-amber-500/25 bg-amber-500/10"
              }`}
            >
              <Info
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  dayType === "HOLIDAY"
                    ? "text-violet-600 dark:text-violet-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              />
              {dayType === "HOLIDAY" ? (
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">
                    Catatan Jadwal Hari Libur:
                  </strong>{" "}
                  Jadwal libur tidak tersedia di 168Railway.{" "}
                  <strong className="text-[var(--text-primary)]">
                    Jam berangkat di stasiun asal (JTM / HAR)
                  </strong>{" "}
                  bersumber dari{" "}
                  <span className="font-mono text-[11px]">
                    lrtjabodebek.kai.id
                  </span>{" "}
                  (diakses 26 Nov 2026). Kode No. KA{" "}
                  <strong className="text-[var(--text-primary)]">
                    3xxx (Bekasi) / 4xxx (Cibubur)
                  </strong>{" "}
                  dan loop{" "}
                  <strong className="text-[var(--text-primary)]">
                    L1–L18
                  </strong>{" "}
                  adalah rekonstruksi, sedangkan jam CWG, stasiun antara, dan
                  jam datang adalah estimasi (<code>~</code>). Arah sebaliknya
                  (DKAL → JTM/HAR) belum tersedia pada mode Hari Libur.
                </p>
              ) : (
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">
                    Info Nomor KA &amp; Jam Stasiun:
                  </strong>{" "}
                  Kode{" "}
                  <strong className="text-[var(--text-primary)]">
                    LRT60–73
                  </strong>{" "}
                  adalah dinasan Lin Bekasi, sedangkan{" "}
                  <strong className="text-[var(--text-primary)]">
                    LRT40–53
                  </strong>{" "}
                  adalah Lin Cibubur (keduanya bertemu di{" "}
                  <strong className="text-[var(--text-primary)]">
                    Cawang / CWG
                  </strong>
                  ). Jam pada JTM, HAR, CWG, dan DKAL adalah jam resmi GAPEKA;
                  stasiun antara ditampilkan sebagai estimasi interpolasi (
                  <code>~</code>).
                </p>
              )}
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
                    {toStation
                      ? `${LRT_STATION_MAP[fromStation].name} → ${LRT_STATION_MAP[toStation].name}`
                      : `Keberangkatan dari ${LRT_STATION_MAP[fromStation].name}`}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Menampilkan <strong>{filteredSchedules.length}</strong>{" "}
                    perjalanan
                    {onlyUpcoming
                      ? " akan datang (WIB)"
                      : dayType === "HOLIDAY"
                        ? " (Hari Libur)"
                        : " (Hari Biasa)"}{" "}
                    • Sarana iE203 (6 SF)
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
                    Tidak ada jadwal LRT Jabodebek ditemukan
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {onlyUpcoming
                      ? "Jam keberangkatan hari ini sudah lewat atau terfilter. Coba tampilkan semua jam."
                      : "Periksa kombinasi stasiun asal/tujuan atau reset filter lin/arah."}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {onlyUpcoming && (
                      <button
                        type="button"
                        onClick={() => setOnlyUpcoming(false)}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-amber-500 cursor-pointer"
                      >
                        Tampilkan Semua Jam
                      </button>
                    )}
                    {(lineFilter !== "ALL" || directionFilter !== "ALL") && (
                      <button
                        type="button"
                        onClick={() => {
                          setLineFilter("ALL");
                          setDirectionFilter("ALL");
                        }}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-amber-500 cursor-pointer"
                      >
                        Reset Filter Lin &amp; Arah
                      </button>
                    )}
                    {dayType === "HOLIDAY" && (
                      <button
                        type="button"
                        onClick={() => handleDayTypeChange("WEEKDAY")}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-amber-500 cursor-pointer"
                      >
                        Lihat Hari Biasa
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
                    const isBekasi = trip.line === "BEKASI";

                    return (
                      <article
                        key={rowKey}
                        className={`rounded-2xl border bg-[var(--bg-surface)] p-4 transition ${
                          isBest
                            ? "border-amber-500 shadow-sm ring-1 ring-amber-500/30"
                            : "border-[var(--border-soft)] hover:border-amber-500/50"
                        }`}
                      >
                        {/* Baris Atas: Lencana Lin + No. KA + Loop + Tombol Aksi */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold text-white ${
                                isBekasi ? "bg-emerald-600" : "bg-sky-600"
                              }`}
                            >
                              <Train className="h-2.5 w-2.5" />
                              {isBekasi ? "Lin Bekasi" : "Lin Cibubur"}
                            </span>
                            <span
                              className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--text-primary)]"
                              title={
                                trip.isReconstructed
                                  ? "No. KA rekonstruksi (jadwal Hari Libur)"
                                  : undefined
                              }
                            >
                              {trip.trainNumber}
                            </span>
                            <span
                              className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                              style={{
                                backgroundColor: getLrtLoopColor(trip.loopCode),
                              }}
                              title={
                                trip.isReconstructed
                                  ? "Nomor Loop rekonstruksi harian (L1–L18)"
                                  : "Nomor Loop rotasi trainset harian"
                              }
                            >
                              {trip.loopCode}
                            </span>
                            {trip.dayType === "HOLIDAY" && (
                              <span
                                className="rounded-md bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300"
                                title="Jadwal Hari Libur — No. KA & loop rekonstruksi"
                              >
                                Libur
                              </span>
                            )}
                            {(item.departureEstimated ||
                              item.arrivalEstimated) && (
                              <span
                                className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                                title={
                                  trip.dayType === "HOLIDAY"
                                    ? "Jam berangkat asal resmi; jam CWG, stasiun antara & datang estimasi"
                                    : "Stasiun antara diestimasi dari jam resmi Asal, Cawang (CWG), dan Tujuan Akhir"
                                }
                              >
                                ~Estimasi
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
                                        : "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                                }`}
                              >
                                {countdown.label}
                              </span>
                            )}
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
                                  ? "border-amber-600 bg-amber-600 text-white"
                                  : activeCommentsCount > 0
                                    ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
                                    : "border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-amber-500/50 hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>Komen</span>
                              {activeCommentsCount > 0 && (
                                <span
                                  className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold ${
                                    isCommentsOpen
                                      ? "bg-white/25 text-white"
                                      : "bg-amber-600 text-white"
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
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-amber-500/50 hover:text-[var(--text-primary)] cursor-pointer"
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
                                {item.departureEstimated ? "~" : ""}
                                {item.departureTime}
                              </p>
                              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                {LRT_STATION_MAP[fromStation].name} (
                                {fromStation})
                              </p>
                            </div>

                            <div className="flex flex-1 flex-col items-center px-1">
                              {item.durationMinutes !== null && (
                                <span className="mb-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                  {formatDurationLabel(item.durationMinutes)}
                                </span>
                              )}
                              <div className="flex w-full items-center">
                                <span className="h-2 w-2 rounded-full bg-amber-500" />
                                <span className="h-0.5 flex-1 bg-gradient-to-r from-amber-500 to-emerald-500" />
                                <ArrowRight className="h-3.5 w-3.5 -ml-1 text-emerald-500" />
                              </div>
                              <span className="mt-1 text-center text-[10px] text-[var(--text-secondary)]">
                                Cawang:{" "}
                                <strong>
                                  {trip.dayType === "HOLIDAY" ? "~" : ""}
                                  {trip.cawangTime}
                                </strong>{" "}
                                • {item.toIdx - item.fromIdx} stasiun
                              </span>
                            </div>

                            <div className="text-right">
                              <p className="font-mono text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                                {item.arrivalEstimated ? "~" : ""}
                                {item.arrivalTime}
                              </p>
                              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                {LRT_STATION_MAP[destStopCode].name} (
                                {destStopCode})
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Info Dinasan KA & Sarana */}
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Repeat className="h-3.5 w-3.5 text-amber-500" />
                            {trip.direction === "TO_DKAL"
                              ? "Lanjutan:"
                              : "Asal Dinasan:"}{" "}
                            <strong className="font-semibold text-[var(--text-primary)]">
                              {trip.connectionInfo}
                            </strong>
                          </span>
                          <span className="text-[11px]">
                            {trip.relation} • {trip.trainSeries} ({trip.carCount}{" "}
                            SF)
                          </span>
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
                            line="LRT"
                            stationCode={fromStation}
                            initialQuota={commentQuota}
                            onSyncMeta={handleSyncCommentMeta}
                          />
                        )}

                        {/* Timeline Stasiun Singgah */}
                        {isStopsExpanded && (
                          <div className="mt-3.5 border-t border-[var(--border-soft)] pt-3.5">
                            <p className="mb-2.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                              Detail Pemberhentian {trip.trainNumber} (
                              {trip.relation}):
                            </p>
                            <ol className="space-y-1.5">
                              {trip.stops.map((stop, sIdx) => {
                                const isFrom = sIdx === item.fromIdx;
                                const isTo = sIdx === item.toIdx;
                                const isInJourney =
                                  sIdx >= item.fromIdx && sIdx <= item.toIdx;
                                const meta = LRT_STATION_MAP[stop.stationCode];

                                return (
                                  <li
                                    key={`${trip.id}-${stop.stationCode}`}
                                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                                      isFrom
                                        ? "border-amber-500 bg-amber-500/12 font-bold text-[var(--text-primary)]"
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
                                            ? "bg-amber-500"
                                            : isTo
                                              ? "bg-emerald-500"
                                              : isInJourney
                                                ? "bg-amber-400/70"
                                                : "bg-[var(--border-soft)]"
                                        }`}
                                      />
                                      <span className="truncate">
                                        {meta.name}
                                        {meta.alias ? ` (${meta.alias})` : ""}
                                      </span>
                                      {isFrom && (
                                        <span className="rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                          Naik
                                        </span>
                                      )}
                                      {isTo && (
                                        <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                          Turun
                                        </span>
                                      )}
                                      {stop.stationCode === "CWG" && (
                                        <span className="hidden rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300 sm:inline-block">
                                          Transit 2 Lin
                                        </span>
                                      )}
                                    </div>

                                    <span
                                      className={`shrink-0 font-mono text-[11px] font-bold ${
                                        stop.isEstimated
                                          ? "text-[var(--text-secondary)]"
                                          : ""
                                      }`}
                                    >
                                      {stop.isEstimated ? "~" : ""}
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
          Hari Biasa ({LRT_WEEKDAY_TRIPS.length} KA PP): GAPEKA via 168Railway •
          Hari Libur ({LRT_HOLIDAY_TRIPS.length} KA arah DKAL): jam berangkat{" "}
          lrtjabodebek.kai.id (No. KA, loop &amp; jam datang estimasi /
          rekonstruksi) • Sarana iE203 (6 kereta) • WIB
        </footer>
      </main>
    </div>
  );
}