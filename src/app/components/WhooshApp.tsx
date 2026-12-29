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
  WHOOSH_LOOP_COLORS,
  WHOOSH_STATION_MAP,
  WHOOSH_STATIONS,
  WHOOSH_TRIPS,
  WhooshDirection,
  WhooshStationCode,
  WhooshTrip,
} from "@/lib/whoosh-schedules";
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

type DirectionFilter = "ALL" | WhooshDirection;
type KarawangFilter = "ALL" | "STOP_KW" | "EXPRESS";

interface MatchedWhooshSchedule {
  trip: WhooshTrip;
  fromIdx: number;
  toIdx: number;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number | null;
}

function toWhooshFareCode(code: WhooshStationCode): string {
  if (code === "KW") return "KRW";
  if (code === "TGR") return "TGL";
  return code;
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

function formatCountdownBadge(
  departureTime: string,
  nowServiceMinutes: number | null
): { label: string; tone: "now" | "soon" | "later" | "passed" } | null {
  if (nowServiceMinutes === null) return null;
  const depMin = parseTimeToServiceMinutes(departureTime);
  if (depMin === null) return null;

  const diff = depMin - nowServiceMinutes;
  if (diff < -1) return { label: "Sudah lewat", tone: "passed" };
  if (diff <= 5) return { label: "Boarding segera", tone: "now" };
  if (diff < 60) {
    return {
      label: `${diff} mnt lagi`,
      tone: diff <= 25 ? "soon" : "later",
    };
  }
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return {
    label: m > 0 ? `${h}j ${m}m lagi` : `${h} jam lagi`,
    tone: "later",
  };
}

interface WhooshStationComboboxProps {
  id: string;
  label: string;
  value: WhooshStationCode | "";
  onChange: (code: WhooshStationCode | "") => void;
  excludeCode?: WhooshStationCode | "";
  placeholder: string;
  optional?: boolean;
}

function WhooshStationCombobox({
  id,
  label,
  value,
  onChange,
  excludeCode,
  placeholder,
  optional = false,
}: WhooshStationComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedMeta = value ? WHOOSH_STATION_MAP[value] : null;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WHOOSH_STATIONS.filter((st) => {
      if (excludeCode && st.code === excludeCode) return false;
      if (!q) return true;
      const searchable = [st.name, st.code, st.city, st.alias ?? ""]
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

  const selectOption = (code: WhooshStationCode | "") => {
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
    ? `${selectedMeta.name} (${selectedMeta.city}) — ${selectedMeta.code}`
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
              ? "border-red-500 ring-2 ring-red-500/20"
              : "border-[var(--border-soft)] hover:border-red-500/50"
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
                isOpen ? "rotate-180 text-red-500" : ""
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
                  ? "bg-red-500/12 font-bold text-red-700 dark:text-red-300"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>Semua stasiun tujuan</span>
              {value === "" && <Check className="h-3.5 w-3.5" />}
            </button>
          )}

          {filteredOptions.length === 0 ? (
            <div className="px-3 py-5 text-center text-xs text-[var(--text-secondary)]">
              Stasiun &ldquo;{query}&rdquo; tidak ditemukan di jalur Kereta
              Cepat WHOOSH.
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
                      ? "bg-red-500/15 text-red-700 dark:text-red-300"
                      : isHighlighted
                        ? "bg-[var(--bg-main)] text-[var(--text-primary)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-main)]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">{st.name}</p>
                    <p className="truncate text-[10px] text-[var(--text-secondary)]">
                      {st.alias ? `${st.city} • ${st.alias}` : st.city}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-secondary)]">
                      {st.code}
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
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

export default function WhooshApp() {
  const [fromStation, setFromStation] = useState<WhooshStationCode | "">("");
  const [toStation, setToStation] = useState<WhooshStationCode | "">("");
  const [directionFilter, setDirectionFilter] =
    useState<DirectionFilter>("ALL");
  const [karawangFilter, setKarawangFilter] = useState<KarawangFilter>("ALL");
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

  // Default waktu persiapan 30 menit (pintu boarding Whoosh ditutup sebelum jadwal berangkat)
  const { travelMinutes, setTravelMinutes, nowServiceMinutes } =
    useDeparturePrep(30);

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
    setWibClock(formatWibClock(new Date()));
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

  const handleFromStationChange = (code: WhooshStationCode | "") => {
    setFromStation(code);
    if (code && code === toStation) {
      setToStation("");
    }
    setDirectionFilter("ALL");
    setKarawangFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const handleCorridorClick = (code: WhooshStationCode) => {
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
    setKarawangFilter("ALL");
  };

  const handleSwapStations = () => {
    if (!fromStation || !toStation) return;
    const prevFrom = fromStation;
    setFromStation(toStation);
    setToStation(prevFrom);
    setDirectionFilter("ALL");
    setKarawangFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const applyPresetRoute = (
    from: WhooshStationCode,
    to: WhooshStationCode
  ) => {
    setFromStation(from);
    setToStation(to);
    setDirectionFilter("ALL");
    setKarawangFilter("ALL");
    setOpenCommentKey(null);
    setExpandedTripId(null);
  };

  const matchedSchedules = useMemo<MatchedWhooshSchedule[]>(() => {
    if (!fromStation) return [];

    const results: MatchedWhooshSchedule[] = [];

    for (const trip of WHOOSH_TRIPS) {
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

      const depMin = parseTimeToServiceMinutes(departureTime);
      const arrMin = parseTimeToServiceMinutes(arrivalTime);
      const durationMinutes =
        depMin !== null && arrMin !== null && arrMin >= depMin
          ? arrMin - depMin
          : null;

      results.push({
        trip,
        fromIdx,
        toIdx,
        departureTime,
        arrivalTime,
        durationMinutes,
      });
    }

    return results.sort((a, b) => {
      const minA = parseTimeToServiceMinutes(a.departureTime) ?? 9999;
      const minB = parseTimeToServiceMinutes(b.departureTime) ?? 9999;
      return minA - minB;
    });
  }, [fromStation, toStation]);

  const availableDirections = useMemo(() => {
    const dirs = new Set<WhooshDirection>();
    for (const item of matchedSchedules) {
      dirs.add(item.trip.direction);
    }
    return Array.from(dirs);
  }, [matchedSchedules]);

  const showKarawangToggle = useMemo(() => {
    if (fromStation === "KW" || toStation === "KW") return false;
    const hasStop = matchedSchedules.some((m) => m.trip.stopsAtKarawang);
    const hasSkip = matchedSchedules.some((m) => !m.trip.stopsAtKarawang);
    return hasStop && hasSkip;
  }, [matchedSchedules, fromStation, toStation]);

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return matchedSchedules.filter((item) => {
      if (
        directionFilter !== "ALL" &&
        item.trip.direction !== directionFilter
      ) {
        return false;
      }

      if (karawangFilter === "STOP_KW" && !item.trip.stopsAtKarawang) {
        return false;
      }
      if (karawangFilter === "EXPRESS" && item.trip.stopsAtKarawang) {
        return false;
      }

      if (q) {
        const haystack = [
          item.trip.trainNumber,
          item.trip.relation,
          item.trip.loopCode,
          item.trip.nextDuty,
          item.trip.trainSeries,
          item.trip.stopsAtKarawang ? "karawang kw" : "langsung tanpa karawang",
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
    karawangFilter,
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
    ? WHOOSH_STATIONS.findIndex((s) => s.code === fromStation)
    : -1;
  const toOrderIdx = toStation
    ? WHOOSH_STATIONS.findIndex((s) => s.code === toStation)
    : -1;

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-red-500 hover:text-[var(--text-primary)]"
              title="Kembali ke beranda"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Beranda</span>
            </Link>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-rose-700 text-white shadow-xs">
              <Zap className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight tracking-tight sm:text-base">
                Jadwal Kereta Cepat WHOOSH
              </h1>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                KCIC Jakarta – Bandung • Halim – Karawang – Padalarang –
                Tegalluar
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/krl"
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-red-500 hover:text-[var(--text-primary)] lg:inline-flex"
            >
              <Train className="h-3.5 w-3.5" />
              <span>KRL</span>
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
                <Clock className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                <span>{wibClock} WIB</span>
              </div>
            )}

            <DonateButton />

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-red-500 cursor-pointer"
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
        {/* Panel Pencarian Stasiun (Searchable) + Peta 4 Stasiun KCIC */}
        <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5">
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
            <WhooshStationCombobox
              id="whoosh-from-input"
              label="Stasiun Keberangkatan"
              value={fromStation}
              onChange={handleFromStationChange}
              placeholder="Ketik stasiun (cth: Halim, Padalarang, Tegalluar)..."
            />

            <button
              type="button"
              onClick={handleSwapStations}
              disabled={!fromStation || !toStation}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 text-xs font-semibold text-[var(--text-primary)] transition hover:border-red-500 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-45 md:w-11 md:px-0 cursor-pointer"
              title="Tukar stasiun asal & tujuan"
              aria-label="Tukar stasiun asal dan tujuan"
            >
              <ArrowRightLeft className="h-4 w-4" />
              <span className="md:hidden">Tukar Asal &amp; Tujuan</span>
            </button>

            <WhooshStationCombobox
              id="whoosh-to-input"
              label="Stasiun Tujuan"
              value={toStation}
              onChange={(code) => {
                setToStation(code);
                setDirectionFilter("ALL");
                setKarawangFilter("ALL");
                setOpenCommentKey(null);
              }}
              excludeCode={fromStation}
              optional
              placeholder="Ketik tujuan atau biarkan kosong (semua)..."
            />
          </div>

          {/* Peta Koridor 4 Stasiun Interaktif */}
          <div className="mt-4 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)]/75 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[var(--text-secondary)]">
                Jalur WHOOSH (klik stasiun untuk pilih{" "}
                {!fromStation ? "asal" : !toStation ? "tujuan" : "ubah tujuan"}
                ):
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-600 dark:text-red-400">
                <Zap className="h-3 w-3" />
                Semua KA berhenti di Padalarang • Karawang di jadwal tertentu
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-1.5">
              {WHOOSH_STATIONS.map((st, idx) => {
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
                    className="flex items-center gap-1.5 sm:flex-1"
                  >
                    <button
                      type="button"
                      onClick={() => handleCorridorClick(st.code)}
                      className={`flex w-full items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-left text-[11px] font-semibold transition cursor-pointer ${
                        isOrigin
                          ? "border-red-600 bg-red-600 text-white shadow-xs"
                          : isDest
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                            : isBetween
                              ? "border-red-500/40 bg-red-500/12 text-red-700 dark:text-red-300"
                              : "border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-red-500/60 hover:text-[var(--text-primary)]"
                      }`}
                      title={`${st.name} (${st.city})`}
                    >
                      <span className="truncate">
                        {st.name.replace("KCIC ", "")}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] font-bold opacity-85">
                        {st.code}
                      </span>
                    </button>

                    {idx < WHOOSH_STATIONS.length - 1 && (
                      <span
                        className={`hidden h-0.5 w-3 shrink-0 rounded-full sm:block ${
                          fromOrderIdx !== -1 &&
                          toOrderIdx !== -1 &&
                          idx >= Math.min(fromOrderIdx, toOrderIdx) &&
                          idx < Math.max(fromOrderIdx, toOrderIdx)
                            ? "bg-red-500"
                            : "bg-[var(--border-soft)]"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Filter Arah & Pemberhentian Karawang */}
          {fromStation &&
            (availableDirections.length > 1 || showKarawangToggle) && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {availableDirections.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Arah:
                    </span>
                    <button
                      type="button"
                      onClick={() => setDirectionFilter("ALL")}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        directionFilter === "ALL"
                          ? "bg-red-600 text-white"
                          : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      Semua Arah
                    </button>
                    <button
                      type="button"
                      onClick={() => setDirectionFilter("KE_HALIM")}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        directionFilter === "KE_HALIM"
                          ? "bg-red-600 text-white"
                          : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      Arah Halim (Jakarta)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDirectionFilter("KE_TEGALLUAR")}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        directionFilter === "KE_TEGALLUAR"
                          ? "bg-red-600 text-white"
                          : "border border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      Arah Tegalluar (Bandung)
                    </button>
                  </div>
                )}

                {showKarawangToggle && (
                  <div className="ml-auto inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] p-0.5 text-xs">
                    {(
                      [
                        { id: "ALL", label: "Semua" },
                        { id: "EXPRESS", label: "Tanpa Karawang" },
                        { id: "STOP_KW", label: "Berhenti Karawang" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setKarawangFilter(opt.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          karawangFilter === opt.id
                            ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

          {/* Bar Pencarian No. KA + Filter Jam */}
          {fromStation && (
            <div className="mt-3.5 flex flex-col gap-2.5 border-t border-[var(--border-soft)] pt-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 lg:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter No. KA (G1005), Loop (L1), Stabling..."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] py-2 pr-8 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-red-500 focus:outline-none"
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
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400">
                <MapPin className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-sm font-bold text-[var(--text-primary)] sm:text-base">
                Ketik atau Pilih Rute Populer Kereta Cepat WHOOSH
              </h2>
              <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-[var(--text-secondary)]">
                Tersedia 61 perjalanan harian (06.05 – 22.19 WIB) menggunakan
                rangkaian CRRC KCIC400AF (8 kereta) dengan waktu tempuh mulai
                33–47 menit Jakarta–Bandung.
              </p>

              <div className="mx-auto mt-6 grid max-w-3xl grid-cols-1 gap-2.5 text-left sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    from: "HLM" as WhooshStationCode,
                    to: "PDL" as WhooshStationCode,
                    title: "Halim → Padalarang",
                    meta: "33–40 mnt • Terhubung KA Feeder",
                  },
                  {
                    from: "PDL" as WhooshStationCode,
                    to: "HLM" as WhooshStationCode,
                    title: "Padalarang → Halim",
                    meta: "29–36 mnt • 31 perjalanan",
                  },
                  {
                    from: "HLM" as WhooshStationCode,
                    to: "TGR" as WhooshStationCode,
                    title: "Halim → Tegalluar",
                    meta: "47–54 mnt • 30 perjalanan",
                  },
                  {
                    from: "TGR" as WhooshStationCode,
                    to: "HLM" as WhooshStationCode,
                    title: "Tegalluar → Halim",
                    meta: "47–54 mnt • 06.05 – 21.05",
                  },
                  {
                    from: "HLM" as WhooshStationCode,
                    to: "KW" as WhooshStationCode,
                    title: "Halim → Karawang",
                    meta: "~17 mnt • 15 perjalanan",
                  },
                  {
                    from: "KW" as WhooshStationCode,
                    to: "PDL" as WhooshStationCode,
                    title: "Karawang → Padalarang",
                    meta: "~23 mnt • Menuju Bandung",
                  },
                ].map((preset) => (
                  <button
                    key={`${preset.from}-${preset.to}`}
                    type="button"
                    onClick={() => applyPresetRoute(preset.from, preset.to)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-3 transition hover:border-red-500 hover:bg-red-500/8 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--text-primary)] group-hover:text-red-600 dark:group-hover:text-red-400">
                        {preset.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {preset.meta}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform group-hover:translate-x-0.5 group-hover:text-red-500" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-xs">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              <p className="leading-relaxed text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">
                  Catatan Operasional WHOOSH:
                </strong>{" "}
                Semua perjalanan berhenti di{" "}
                <strong className="text-[var(--text-primary)]">
                  Padalarang (PDL)
                </strong>{" "}
                (terhubung KA Feeder ke pusat Kota Bandung), sedangkan{" "}
                <strong className="text-[var(--text-primary)]">
                  Karawang (KW)
                </strong>{" "}
                hanya dilayani oleh sebagian nomor KA. Pembagian loop{" "}
                <strong className="text-[var(--text-primary)]">L1–L5</strong>{" "}
                adalah estimasi rotasi trainset (waktu balik min. 15 menit).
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

            {/* Ringkasan Estimasi Tarif WHOOSH */}
            {toStation && toStation !== fromStation && (
              <TrainFareSummaryCard
                mode="WHOOSH"
                origin={toWhooshFareCode(fromStation)}
                destination={toWhooshFareCode(toStation)}
              />
            )}

            {/* Daftar Jadwal */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                    {WHOOSH_STATION_MAP[fromStation].name}
                    {toStation
                      ? ` → ${WHOOSH_STATION_MAP[toStation].name}`
                      : " — Semua Tujuan"}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Menampilkan <strong>{filteredSchedules.length}</strong>{" "}
                    perjalanan
                    {onlyUpcoming
                      ? " akan datang (WIB)"
                      : " (sehari penuh)"}{" "}
                    • CRRC KCIC400AF (8 kereta)
                    {!toStation && (
                      <>
                        {" "}
                        • Tarif di tiap kartu sesuai stasiun akhir (
                        <Link
                          href="/tarif"
                          className="font-semibold text-red-600 underline underline-offset-2 dark:text-red-400"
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
                  <Zap className="mx-auto h-8 w-8 text-[var(--text-secondary)] opacity-60" />
                  <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    Tidak ada jadwal WHOOSH ditemukan
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {onlyUpcoming
                      ? "Jam keberangkatan hari ini sudah lewat atau terfilter. Coba tampilkan semua jam."
                      : "Periksa kombinasi stasiun atau reset filter Karawang/arah."}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {onlyUpcoming && (
                      <button
                        type="button"
                        onClick={() => setOnlyUpcoming(false)}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-red-500 cursor-pointer"
                      >
                        Tampilkan Semua Jam
                      </button>
                    )}
                    {karawangFilter !== "ALL" && (
                      <button
                        type="button"
                        onClick={() => setKarawangFilter("ALL")}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-red-500 cursor-pointer"
                      >
                        Reset Filter Karawang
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
                            ? "border-red-500 shadow-sm ring-1 ring-red-500/30"
                            : "border-[var(--border-soft)] hover:border-red-500/50"
                        }`}
                      >
                        {/* Baris Atas: Lencana KA + Tombol Aksi */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              <Zap className="h-2.5 w-2.5" />
                              WHOOSH
                            </span>
                            <span className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-main)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--text-primary)]">
                              KA {trip.trainNumber}
                            </span>
                            <span
                              className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                              style={{
                                backgroundColor:
                                  WHOOSH_LOOP_COLORS[trip.loopCode],
                              }}
                              title="Estimasi Loop rotasi trainset harian"
                            >
                              {trip.loopCode}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                trip.stopsAtKarawang
                                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              }`}
                            >
                              {trip.stopsAtKarawang
                                ? "Berhenti Karawang"
                                : "Langsung (Tanpa KW)"}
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
                                        : "bg-red-500/12 text-red-700 dark:text-red-300"
                                }`}
                              >
                                {countdown.label}
                              </span>
                            )}
                            <TrainFareBadge
                              mode="WHOOSH"
                              origin={toWhooshFareCode(fromStation)}
                              destination={toWhooshFareCode(destStopCode)}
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
                                  ? "border-red-600 bg-red-600 text-white"
                                  : activeCommentsCount > 0
                                    ? "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20"
                                    : "border-[var(--border-soft)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-red-500/50 hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>Komen</span>
                              {activeCommentsCount > 0 && (
                                <span
                                  className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold ${
                                    isCommentsOpen
                                      ? "bg-white/25 text-white"
                                      : "bg-red-600 text-white"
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
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-main)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-red-500/50 hover:text-[var(--text-primary)] cursor-pointer"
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
                                {WHOOSH_STATION_MAP[fromStation].name.replace(
                                  "KCIC ",
                                  ""
                                )}{" "}
                                ({fromStation})
                              </p>
                            </div>

                            <div className="flex flex-1 flex-col items-center px-1">
                              {item.durationMinutes !== null && (
                                <span className="mb-1 rounded-full bg-red-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-red-700 dark:text-red-300">
                                  {formatDurationLabel(item.durationMinutes)}
                                </span>
                              )}
                              <div className="flex w-full items-center">
                                <span className="h-2 w-2 rounded-full bg-red-500" />
                                <span className="h-0.5 flex-1 bg-gradient-to-r from-red-500 to-emerald-500" />
                                <ArrowRight className="h-3.5 w-3.5 -ml-1 text-emerald-500" />
                              </div>
                              <span className="mt-1 text-center text-[10px] text-[var(--text-secondary)]">
                                {item.toIdx - item.fromIdx === 1
                                  ? "Non-stop"
                                  : `${item.toIdx - item.fromIdx - 1} stasiun antara`}
                              </span>
                            </div>

                            <div className="text-right">
                              <p className="font-mono text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                                {item.arrivalTime}
                              </p>
                              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                {WHOOSH_STATION_MAP[destStopCode].name.replace(
                                  "KCIC ",
                                  ""
                                )}{" "}
                                ({destStopCode})
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Relasi, Lanjutan KA & Sarana */}
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Repeat className="h-3.5 w-3.5 text-red-500" />
                            Lanjutan:{" "}
                            <strong className="font-semibold text-[var(--text-primary)]">
                              {trip.nextDuty}
                            </strong>
                          </span>
                          <span className="text-[11px]">
                            CRRC {trip.trainSeries} ({trip.carCount} Kereta)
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
                            line="WHOOSH"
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
                              {(trip.direction === "KE_HALIM"
                                ? (["TGR", "PDL", "KW", "HLM"] as const)
                                : (["HLM", "KW", "PDL", "TGR"] as const)
                              ).map((code) => {
                                const stopIndex = trip.stops.findIndex(
                                  (s) => s.stationCode === code
                                );
                                const stop =
                                  stopIndex >= 0 ? trip.stops[stopIndex] : null;
                                const isFrom = stopIndex === item.fromIdx;
                                const isTo = stopIndex === item.toIdx;
                                const isInJourney =
                                  stopIndex >= item.fromIdx &&
                                  stopIndex <= item.toIdx;
                                const meta = WHOOSH_STATION_MAP[code];

                                return (
                                  <li
                                    key={`${trip.id}-${code}`}
                                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                                      !stop
                                        ? "border-dashed border-[var(--border-soft)]/70 bg-[var(--bg-main)]/40 text-[var(--text-secondary)] opacity-65"
                                        : isFrom
                                          ? "border-red-500 bg-red-500/12 font-bold text-[var(--text-primary)]"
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
                                          !stop
                                            ? "border border-[var(--text-secondary)] bg-transparent"
                                            : isFrom
                                              ? "bg-red-500"
                                              : isTo
                                                ? "bg-emerald-500"
                                                : isInJourney
                                                  ? "bg-red-400/70"
                                                  : "bg-[var(--border-soft)]"
                                        }`}
                                      />
                                      <span className="truncate">
                                        {meta.name}
                                        {meta.alias ? ` (${meta.alias})` : ""}
                                      </span>
                                      {isFrom && (
                                        <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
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
                                      {stop
                                        ? stop.departureTime
                                        : "Melintas langsung"}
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
          Jadwal Kereta Cepat WHOOSH (KA G1004–G1064) bersumber dari GAPEKA via
          168Railway • Sarana CRRC KCIC400AF (8 kereta) • Waktu Indonesia Barat
          (WIB)
        </footer>
      </main>
    </div>
  );
}