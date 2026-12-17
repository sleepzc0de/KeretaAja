"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  STATION_MAP,
  getStationsByLine,
  isStationInLine,
  type KrlLine,
} from "@/lib/stations";
import type { RouteFallbackInfo, ScheduleDto } from "@/lib/route-planner";
import NetizenFeed from "./NetizenFeed";
import RouteComments from "./RouteComments";
import StationSelect from "./StationSelect";
import TransitGuide from "./TransitGuide";
import DonateButton from "./DonateButton";
import {
  Train,
  Sun,
  Moon,
  ChevronRight,
  X,
  Layers,
  MapPin,
  ArrowLeftRight,
  ArrowUpDown,
  Info,
  Clock,
  MessageSquare,
  SlidersHorizontal,
  RefreshCw,
} from "lucide-react";

type LineFilter = "ALL" | KrlLine;
type DirectionFilter =
  | ""
  | "KE_JAKARTA"
  | "KE_CIKARANG"
  | "KE_BOGOR"
  | "KE_RANGKASBITUNG";
type TimePreset = "1H" | "2H" | "ALL" | "CUSTOM";
type ModalTab = "TIMELINE" | "COMMENTS";
type MobileTab = "SCHEDULES" | "FEED";

const PAGE_SIZE = 25;

const LOOP_COLORS = [
  "var(--corridor-blue)",
  "var(--corridor-green)",
  "var(--corridor-orange)",
  "var(--corridor-purple)",
];

function getNowWib(): { hours: number; minutes: number; sortMinutes: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());

  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const hours = rawHour === 24 ? 0 : rawHour;
  const minutes = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const adjustedHour = hours < 3 ? hours + 24 : hours;
  return { hours, minutes, sortMinutes: adjustedHour * 60 + minutes };
}

function formatMinutesAsHHMM(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function getTimeRangeFromNow(offsetMinutes: number): {
  from: string;
  to: string;
  nowSortMinutes: number;
} {
  const now = getNowWib();
  const nowTotal = now.hours * 60 + now.minutes;
  return {
    from: formatMinutesAsHHMM(nowTotal),
    to: formatMinutesAsHHMM(nowTotal + offsetMinutes),
    nowSortMinutes: now.sortMinutes,
  };
}

function getCountdownLabel(
  departureSortMinutes: number,
  nowSortMinutes: number | null
): string | null {
  if (nowSortMinutes === null) return null;
  const diff = departureSortMinutes - nowSortMinutes;
  if (diff < 0 || diff > 60) return null;
  if (diff === 0) return "Berangkat skrg";
  return `${diff} mnt lagi`;
}

function getLoopColor(ketCode: string | null) {
  if (!ketCode) return "var(--accent-primary)";
  const num = parseInt(ketCode.replace(/\D/g, ""), 10);
  if (Number.isNaN(num)) return "var(--accent-primary)";
  return LOOP_COLORS[(num - 1) % LOOP_COLORS.length];
}

function getCorridorColor(item: Pick<ScheduleDto, "line" | "viaRoute">) {
  if (item.line === "RANGKASBITUNG") return "var(--corridor-rangkas)";
  if (item.line === "BOGOR") {
    return item.viaRoute === "Cabang Nambo"
      ? "var(--corridor-purple)"
      : "var(--corridor-orange)";
  }
  if (item.viaRoute === "Via Pasar Senen") return "var(--corridor-green)";
  if (item.viaRoute === "Jalur Utama (Lokal)") return "var(--corridor-orange)";
  return "var(--corridor-blue)";
}

function getDirectionLabel(direction: ScheduleDto["direction"]) {
  if (direction === "KE_BOGOR") return "Arah Depok / Bogor / Nambo";
  if (direction === "KE_CIKARANG") return "Arah Bekasi / Cikarang";
  if (direction === "KE_RANGKASBITUNG") return "Arah Serpong / Rangkasbitung";
  return "Arah Jakarta / Tanah Abang";
}

export default function KrlApp() {
  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>("SCHEDULES");
  const [feedMounted, setFeedMounted] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [lineFilter, setLineFilter] = useState<LineFilter>("ALL");
  const [fromStation, setFromStation] = useState("");
  const [toStation, setToStation] = useState("");
  const [direction, setDirection] = useState<DirectionFilter>("");

  const [timeReady, setTimeReady] = useState(false);
  const [timeFrom, setTimeFrom] = useState("");
  const [timeTo, setTimeTo] = useState("");
  const [timePreset, setTimePreset] = useState<TimePreset>("1H");
  const [nowSortMinutes, setNowSortMinutes] = useState<number | null>(null);

  const [schedules, setSchedules] = useState<ScheduleDto[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [fallback, setFallback] = useState<RouteFallbackInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedTrain, setSelectedTrain] = useState<ScheduleDto | null>(null);
  const [modalTab, setModalTab] = useState<ModalTab>("TIMELINE");

  const themeInitRef = useRef(false);

  const visibleStations = useMemo(() => getStationsByLine(lineFilter), [lineFilter]);

  const directionOptions = useMemo<{ value: DirectionFilter; label: string }[]>(() => {
    if (lineFilter === "CIKARANG") {
      return [
        { value: "", label: "Semua Arah" },
        { value: "KE_JAKARTA", label: "Arah Jakarta" },
        { value: "KE_CIKARANG", label: "Arah Cikarang" },
      ];
    }
    if (lineFilter === "BOGOR") {
      return [
        { value: "", label: "Semua Arah" },
        { value: "KE_JAKARTA", label: "Arah Jakarta" },
        { value: "KE_BOGOR", label: "Arah Bogor / Nambo" },
      ];
    }
    if (lineFilter === "RANGKASBITUNG") {
      return [
        { value: "", label: "Semua Arah" },
        { value: "KE_JAKARTA", label: "Arah Tanah Abang" },
        { value: "KE_RANGKASBITUNG", label: "Arah Rangkasbitung" },
      ];
    }
    return [
      { value: "", label: "Semua Arah" },
      { value: "KE_JAKARTA", label: "Arah Jakarta / THB" },
      { value: "KE_CIKARANG", label: "Arah Cikarang" },
      { value: "KE_BOGOR", label: "Arah Bogor" },
      { value: "KE_RANGKASBITUNG", label: "Arah Rangkasbitung" },
    ];
  }, [lineFilter]);

  useEffect(() => {
    if (themeInitRef.current) return;
    themeInitRef.current = true;
    try {
      const saved = localStorage.getItem("krl-theme");
      if (saved === "dark") {
        setDarkMode(true);
      }
    } catch {
      // Abaikan jika penyimpanan lokal dibatasi browser
    }
    setThemeLoaded(true);
  }, []);

  useEffect(() => {
    if (!themeLoaded) return;
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem("krl-theme", darkMode ? "dark" : "light");
    } catch {
      // Abaikan
    }
  }, [darkMode, themeLoaded]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => {
      setIsDesktop(mq.matches);
      if (mq.matches) {
        setFeedMounted(true);
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const range = getTimeRangeFromNow(60);
    setTimeFrom(range.from);
    setTimeTo(range.to);
    setNowSortMinutes(range.nowSortMinutes);
    setTimePreset("1H");
    setTimeReady(true);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        setNowSortMinutes(getNowWib().sortMinutes);
      }
    }, 30_000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!selectedTrain) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedTrain(null);
      }
    };

    document.addEventListener("keydown", handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleEsc);
    };
  }, [selectedTrain]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [lineFilter, fromStation, toStation, direction, timeFrom, timeTo, timePreset]);

  useEffect(() => {
    if (!timeReady) return;

    if (!fromStation) {
      setSchedules([]);
      setFallback(null);
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const delay = timePreset === "CUSTOM" ? 150 : 0;

    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams();
        if (lineFilter !== "ALL") params.set("line", lineFilter);
        params.set("from", fromStation);
        if (toStation) params.set("to", toStation);
        if (direction) params.set("direction", direction);

        if (timePreset === "ALL") {
          params.set("allDay", "true");
        } else {
          if (timeFrom) params.set("timeFrom", timeFrom);
          if (timeTo) params.set("timeTo", timeTo);
        }

        const res = await fetch(`/api/schedules?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error("Gagal mengambil data jadwal dari server.");
        }
        const json = await res.json();
        if (!controller.signal.aborted) {
          setSchedules(json.data || []);
          setFallback(json.fallback || null);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setSchedules([]);
          setFallback(null);
          setErrorMsg("Tidak dapat memuat jadwal. Periksa koneksi database PostgreSQL.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [timeReady, lineFilter, fromStation, toStation, direction, timeFrom, timeTo, timePreset]);

  const handleLineChange = (nextLine: LineFilter) => {
    setLineFilter(nextLine);
    setDirection("");
    if (nextLine !== "ALL") {
      if (fromStation && !isStationInLine(fromStation, nextLine)) {
        setFromStation("");
      }
      if (toStation && !isStationInLine(toStation, nextLine)) {
        setToStation("");
      }
    }
  };

  const handleResetFilters = () => {
    setLineFilter("ALL");
    setDirection("");
  };

  const handleSwapStations = () => {
    const prevFrom = fromStation;
    setFromStation(toStation);
    setToStation(prevFrom);
    setDirection("");
  };

  const handleTimePreset = (preset: "1H" | "2H" | "ALL") => {
    setTimePreset(preset);
    if (preset === "1H") {
      const range = getTimeRangeFromNow(60);
      setTimeFrom(range.from);
      setTimeTo(range.to);
      setNowSortMinutes(range.nowSortMinutes);
    } else if (preset === "2H") {
      const range = getTimeRangeFromNow(120);
      setTimeFrom(range.from);
      setTimeTo(range.to);
      setNowSortMinutes(range.nowSortMinutes);
    }
  };

  const handleMobileTabChange = (tab: MobileTab) => {
    setMobileTab(tab);
    if (tab === "FEED") {
      setFeedMounted(true);
    }
    window.scrollTo({ top: 0 });
  };

  const handleOpenTrain = (item: ScheduleDto) => {
    setSelectedTrain(item);
    setModalTab("TIMELINE");
  };

  const handleCommentCountChange = useCallback((trainId: number, newCount: number) => {
    setSchedules((prev) =>
      prev.map((item) =>
        item.id === trainId ? { ...item, commentCount: newCount } : item
      )
    );
    setFallback((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        directSuggestions: prev.directSuggestions.map((item) =>
          item.id === trainId ? { ...item, commentCount: newCount } : item
        ),
        recommendedRoutes: prev.recommendedRoutes.map((route) => ({
          ...route,
          legs: route.legs.map((leg) =>
            leg.schedule.id === trainId
              ? {
                  ...leg,
                  schedule: { ...leg.schedule, commentCount: newCount },
                }
              : leg
          ),
        })),
      };
    });
    setSelectedTrain((prev) =>
      prev && prev.id === trainId ? { ...prev, commentCount: newCount } : prev
    );
  }, []);

  const formatRelation = (rel: string) => {
    const parts = rel.split("-").map((p) => p.trim());
    if (parts.length === 2) {
      return `${STATION_MAP[parts[0]] || parts[0]} → ${STATION_MAP[parts[1]] || parts[1]}`;
    }
    return rel;
  };

  const activeTimeLabel =
    timePreset === "ALL"
      ? "Semua Jam"
      : timeFrom && timeTo
        ? `${timeFrom} – ${timeTo} WIB`
        : timeFrom
          ? `Mulai ${timeFrom} WIB`
          : timeTo
            ? `S.d. ${timeTo} WIB`
            : "Semua Jam";

  const hasExtraFilterActive = direction !== "" || timePreset === "CUSTOM";
  const displayedSchedules = useMemo(
    () => schedules.slice(0, visibleCount),
    [schedules, visibleCount]
  );
  const remainingCount = Math.max(0, schedules.length - displayedSchedules.length);

  return (
    <div className="min-h-screen pb-24 lg:pb-12 flex flex-col">
      {/* Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-soft)",
        }}
      >
        <div className="max-w-5xl mx-auto px-3.5 sm:px-4 py-2.5 sm:py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="p-2 rounded-xl shrink-0"
              style={{
                backgroundColor: "rgba(91, 143, 185, 0.14)",
                color: "var(--accent-primary)",
              }}
            >
              <Train className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-sm sm:text-base leading-tight truncate">
                Jadwal KRL Commuter
              </h1>
              <p className="text-[11px] sm:text-xs truncate" style={{ color: "var(--text-secondary)" }}>
                Lin Cikarang, Bogor & Rangkasbitung • GAPEKA 2026
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
  <DonateButton />
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle Tema"
            className="p-2.5 sm:p-2 rounded-xl border active:scale-[0.95] cursor-pointer shrink-0"
            style={{
              backgroundColor: "var(--bg-main)",
              borderColor: "var(--border-soft)",
              color: "var(--text-primary)",
            }}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3.5 sm:px-4 pt-4 sm:pt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Kolom Kiri: Filter & Summary Jadwal */}
        <div
          className={`lg:col-span-7 space-y-4 ${
            mobileTab === "SCHEDULES" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Kartu Pencarian */}
          <div
            className="rounded-2xl p-3.5 sm:p-4 border space-y-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-soft)",
            }}
          >
            {/* Pilih Lin */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
              {(
                [
                  { value: "ALL", label: "Semua Lin" },
                  { value: "CIKARANG", label: "Cikarang" },
                  { value: "BOGOR", label: "Bogor" },
                  { value: "RANGKASBITUNG", label: "Rangkasbitung" },
                ] as const
              ).map((tab) => {
                const active = lineFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => handleLineChange(tab.value)}
                    className="text-xs font-semibold py-2.5 min-h-[40px] sm:min-h-0 sm:py-2 px-2 rounded-xl border transition active:scale-[0.98] cursor-pointer"
                    style={{
                      backgroundColor: active ? "var(--accent-primary)" : "var(--bg-main)",
                      color: active ? "var(--accent-fg)" : "var(--text-secondary)",
                      borderColor: active ? "var(--accent-primary)" : "var(--border-soft)",
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Pilih Stasiun: Ringkas 1 tombol Swap vertikal di HP, inline di Desktop */}
            <div className="grid grid-cols-[1fr_auto] gap-2 items-center sm:hidden">
              <div className="space-y-2 min-w-0">
                <StationSelect
                  stations={visibleStations}
                  value={fromStation}
                  onChange={setFromStation}
                  clearable
                  ariaLabel="Stasiun Keberangkatan"
                  placeholder="Pilih stasiun asal..."
                  searchPlaceholder="Cari stasiun asal (mis. MRI, RK)..."
                />
                <StationSelect
                  stations={visibleStations}
                  value={toStation}
                  onChange={setToStation}
                  allowEmpty
                  emptyLabel="Semua Tujuan (Opsional)"
                  ariaLabel="Stasiun Tujuan"
                  placeholder="Pilih tujuan..."
                  searchPlaceholder="Cari stasiun tujuan (mis. CKR, THB)..."
                />
              </div>

              <button
                type="button"
                onClick={handleSwapStations}
                title="Tukar stasiun asal dan tujuan"
                aria-label="Tukar stasiun asal dan tujuan"
                className="w-11 h-11 rounded-xl border active:scale-[0.95] cursor-pointer flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--bg-main)",
                  borderColor: "var(--border-soft)",
                  color: "var(--accent-primary)",
                }}
              >
                <ArrowUpDown className="w-4 h-4" />
              </button>
            </div>

            <div className="hidden sm:grid sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-end">
              <StationSelect
                label="Stasiun Keberangkatan"
                stations={visibleStations}
                value={fromStation}
                onChange={setFromStation}
                clearable
                placeholder="Pilih stasiun keberangkatan..."
                searchPlaceholder="Cari stasiun asal (mis. MRI, RK)..."
              />

              <button
                type="button"
                onClick={handleSwapStations}
                title="Tukar stasiun asal dan tujuan"
                aria-label="Tukar stasiun asal dan tujuan"
                className="p-2.5 rounded-xl border cursor-pointer flex items-center justify-center self-end"
                style={{
                  backgroundColor: "var(--bg-main)",
                  borderColor: "var(--border-soft)",
                  color: "var(--accent-primary)",
                }}
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>

              <StationSelect
                label="Stasiun Tujuan (Opsional)"
                stations={visibleStations}
                value={toStation}
                onChange={setToStation}
                allowEmpty
                emptyLabel="Semua Tujuan"
                searchPlaceholder="Cari stasiun tujuan (mis. CKR, THB)..."
              />
            </div>

            {/* Baris Preset Jam Cepat + Tombol Toggle Filter Lanjutan di HP */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {(
                [
                  { value: "1H", label: "+1 Jam" },
                  { value: "2H", label: "+2 Jam" },
                  { value: "ALL", label: "Semua Jam" },
                ] as const
              ).map((preset) => {
                const active = timePreset === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => handleTimePreset(preset.value)}
                    className="whitespace-nowrap text-xs font-medium px-3 py-2 min-h-[38px] sm:min-h-0 sm:px-2.5 sm:py-1.5 rounded-xl border transition active:scale-[0.98] cursor-pointer shrink-0"
                    style={{
                      backgroundColor: active
                        ? "rgba(91, 143, 185, 0.14)"
                        : "var(--bg-main)",
                      color: active ? "var(--accent-primary)" : "var(--text-secondary)",
                      borderColor: active
                        ? "var(--accent-primary)"
                        : "var(--border-soft)",
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowAdvancedFilters((prev) => !prev)}
                aria-expanded={showAdvancedFilters}
                className="sm:hidden ml-auto whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 min-h-[38px] rounded-xl border active:scale-[0.98] cursor-pointer shrink-0"
                style={{
                  backgroundColor:
                    showAdvancedFilters || hasExtraFilterActive
                      ? "rgba(91, 143, 185, 0.14)"
                      : "var(--bg-main)",
                  color:
                    showAdvancedFilters || hasExtraFilterActive
                      ? "var(--accent-primary)"
                      : "var(--text-secondary)",
                  borderColor:
                    showAdvancedFilters || hasExtraFilterActive
                      ? "var(--accent-primary)"
                      : "var(--border-soft)",
                }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Arah & Jam
              </button>
            </div>

            {/* Filter Arah, Input Jam Manual & Legenda (Terlipat di HP, Terbuka di Desktop) */}
            <div
              className={`${
                showAdvancedFilters ? "block" : "hidden"
              } sm:block pt-3 border-t space-y-3`}
              style={{ borderColor: "var(--border-soft)" }}
            >
              {/* Filter Arah */}
              <div
                className={`grid gap-2 ${
                  directionOptions.length >= 4
                    ? "grid-cols-2 sm:grid-cols-3"
                    : "grid-cols-3"
                }`}
              >
                {directionOptions.map((opt) => {
                  const active = direction === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDirection(opt.value)}
                      className="text-xs font-medium py-2 min-h-[40px] sm:min-h-0 px-2 rounded-xl border transition active:scale-[0.98] cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? "rgba(91, 143, 185, 0.14)"
                          : "var(--bg-main)",
                        color: active ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderColor: active ? "var(--accent-primary)" : "var(--border-soft)",
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Input Jam Manual */}
              <div className="space-y-1.5">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <Clock className="w-3.5 h-3.5" />
                  Atur Rentang Jam Manual (WIB)
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      className="block text-[11px] mb-1"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Dari Jam
                    </label>
                    <input
                      type="time"
                      value={timeFrom}
                      onChange={(e) => {
                        setTimeFrom(e.target.value);
                        setTimePreset("CUSTOM");
                      }}
                      className="w-full rounded-xl px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-sm border outline-none tabular-nums"
                      style={{
                        backgroundColor: "var(--bg-main)",
                        borderColor: "var(--border-soft)",
                        color:
                          timePreset === "ALL"
                            ? "var(--text-secondary)"
                            : "var(--text-primary)",
                        opacity: timePreset === "ALL" ? 0.6 : 1,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      className="block text-[11px] mb-1"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Sampai Jam
                    </label>
                    <input
                      type="time"
                      value={timeTo}
                      onChange={(e) => {
                        setTimeTo(e.target.value);
                        setTimePreset("CUSTOM");
                      }}
                      className="w-full rounded-xl px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-sm border outline-none tabular-nums"
                      style={{
                        backgroundColor: "var(--bg-main)",
                        borderColor: "var(--border-soft)",
                        color:
                          timePreset === "ALL"
                            ? "var(--text-secondary)"
                            : "var(--text-primary)",
                        opacity: timePreset === "ALL" ? 0.6 : 1,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Peta Skematik Koridor Minimalis */}
              <div className="pt-0.5">
                <div
                  className="h-1.5 w-full rounded-full overflow-hidden flex"
                  style={{ backgroundColor: "var(--base-map)" }}
                >
                  <div className="h-full w-1/5" style={{ backgroundColor: "var(--corridor-blue)" }} />
                  <div className="h-full w-1/5" style={{ backgroundColor: "var(--corridor-green)" }} />
                  <div className="h-full w-1/5" style={{ backgroundColor: "var(--corridor-orange)" }} />
                  <div className="h-full w-1/5" style={{ backgroundColor: "var(--corridor-purple)" }} />
                  <div className="h-full w-1/5" style={{ backgroundColor: "var(--corridor-rangkas)" }} />
                </div>
                <div
                  className="flex flex-wrap justify-between gap-2 text-[11px] mt-1.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--corridor-blue)" }} />
                    CKR (Manggarai)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--corridor-green)" }} />
                    CKR (Senen)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--corridor-orange)" }} />
                    Lin Bogor / Lokal
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--corridor-purple)" }} />
                    Cabang Nambo
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--corridor-rangkas)" }} />
                    Lin Rangkasbitung
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Daftar Summary Jadwal / Panduan Transit */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold leading-tight">
                  {!fromStation
                    ? "Jadwal KRL"
                    : schedules.length > 0
                      ? `Jadwal Tersedia (${schedules.length})`
                      : fallback?.reason === "TRANSIT_REQUIRED"
                        ? `Panduan Rute Transit (${fallback.recommendedRoutes.length})`
                        : "Jadwal Tersedia (0)"}
                </h2>
                {fromStation && (
                  <p
                    className="text-[11px] tabular-nums"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {activeTimeLabel}
                  </p>
                )}
              </div>

              {fromStation && (timePreset === "1H" || timePreset === "2H") && (
                <button
                  type="button"
                  onClick={() => handleTimePreset(timePreset)}
                  aria-label="Segarkan jam sekarang"
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1.5 min-h-[34px] rounded-lg border active:scale-[0.97] cursor-pointer shrink-0"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-soft)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
                  Update Jam
                </button>
              )}
            </div>

            {!fromStation ? (
              <div
                className="rounded-2xl p-6 sm:p-8 text-center border space-y-2"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-soft)",
                  color: "var(--text-secondary)",
                }}
              >
                <div
                  className="w-10 h-10 rounded-full mx-auto flex items-center justify-center"
                  style={{
                    backgroundColor: "rgba(91, 143, 185, 0.12)",
                    color: "var(--accent-primary)",
                  }}
                >
                  <MapPin className="w-5 h-5" />
                </div>
                <p
                  className="font-semibold text-sm"
                  style={{ color: "var(--text-primary)" }}
                >
                  Pilih stasiun keberangkatan terlebih dahulu
                </p>
                <p className="text-xs leading-relaxed">
                  Tentukan stasiun asal di atas (mis. Manggarai, Bekasi, Bogor, atau
                  Rangkasbitung) untuk menampilkan jadwal KRL yang tersedia.
                </p>
              </div>
            ) : loading ? (
              <div className="space-y-2.5" aria-busy="true" aria-label="Memuat jadwal">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="rounded-2xl p-4 border flex items-center justify-between animate-pulse"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-soft)",
                    }}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="w-1.5 h-10 rounded-full bg-black/10 dark:bg-white/10" />
                      <div className="space-y-2">
                        <div className="h-3.5 w-36 rounded bg-black/10 dark:bg-white/10" />
                        <div className="h-3 w-24 rounded bg-black/10 dark:bg-white/10" />
                      </div>
                    </div>
                    <div className="space-y-2 text-right">
                      <div className="h-4 w-12 rounded bg-black/10 dark:bg-white/10 ml-auto" />
                      <div className="h-2.5 w-16 rounded bg-black/10 dark:bg-white/10 ml-auto" />
                    </div>
                  </div>
                ))}
              </div>
            ) : errorMsg ? (
              <div
                className="rounded-2xl p-6 text-center border text-sm"
                style={{
                  backgroundColor: "var(--status-alert-bg)",
                  borderColor: "var(--status-alert-text)",
                  color: "var(--status-alert-text)",
                }}
              >
                {errorMsg}
              </div>
            ) : schedules.length === 0 ? (
              fallback ? (
                <TransitGuide
                  fallback={fallback}
                  activeTimeLabel={activeTimeLabel}
                  isAllHours={timePreset === "ALL"}
                  onShowAllHours={() => handleTimePreset("ALL")}
                  onResetFilters={handleResetFilters}
                  onOpenTrain={handleOpenTrain}
                />
              ) : (
                <div
                  className="rounded-2xl p-6 sm:p-8 text-center border space-y-3 text-sm"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-soft)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <p>
                    Tidak ada jadwal kereta pada rentang <strong>{activeTimeLabel}</strong>{" "}
                    untuk filter stasiun dan arah tersebut.
                  </p>
                  {timePreset !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => handleTimePreset("ALL")}
                      className="text-xs font-semibold px-4 py-2.5 min-h-[42px] sm:min-h-0 rounded-xl border active:scale-[0.98] cursor-pointer"
                      style={{
                        backgroundColor: "var(--accent-primary)",
                        color: "var(--accent-fg)",
                        borderColor: "var(--accent-primary)",
                      }}
                    >
                      Tampilkan Semua Jam
                    </button>
                  )}
                </div>
              )
            ) : (
              <>
                {displayedSchedules.map((item) => {
                  const countdown = getCountdownLabel(
                    item.sortMinutes,
                    nowSortMinutes
                  );

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenTrain(item)}
                      className="w-full text-left rounded-2xl p-3.5 sm:p-4 min-h-[72px] border flex items-center justify-between gap-2 active:scale-[0.99] transition cursor-pointer"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-soft)",
                      }}
                    >
                      <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                        <span
                          className="w-1.5 h-11 rounded-full shrink-0"
                          style={{
                            backgroundColor: getCorridorColor(item),
                          }}
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">
                            {formatRelation(item.relation)}
                          </p>
                          <div
                            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mt-0.5"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            <span>{item.viaRoute}</span>
                            {countdown && (
                              <span
                                className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md tabular-nums"
                                style={{
                                  backgroundColor: "rgba(91, 143, 185, 0.14)",
                                  color: "var(--accent-primary)",
                                }}
                              >
                                {countdown}
                              </span>
                            )}
                            {item.commentCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-[11px]">
                                <MessageSquare className="w-3 h-3" /> {item.commentCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <div className="text-right">
                          <p
                            className="font-bold text-base tabular-nums leading-tight"
                            style={{ color: "var(--accent-primary)" }}
                          >
                            {item.summaryTime}
                          </p>
                          <p
                            className="text-[11px] tabular-nums mt-0.5"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            Tiba {item.arrivalTime}
                          </p>
                        </div>
                        <ChevronRight
                          className="w-4 h-4"
                          style={{ color: "var(--text-secondary)" }}
                        />
                      </div>
                    </button>
                  );
                })}

                {remainingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="w-full py-3 min-h-[46px] rounded-2xl border text-xs font-semibold active:scale-[0.99] cursor-pointer"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-soft)",
                      color: "var(--accent-primary)",
                    }}
                  >
                    Tampilkan {Math.min(PAGE_SIZE, remainingCount)} jadwal lagi (sisa{" "}
                    {remainingCount})
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Laporan Netizen Anonim (lazy-mount di HP saat tab Pantauan dibuka) */}
        <div
          className={`lg:col-span-5 ${
            mobileTab === "FEED" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="lg:sticky lg:top-20">
            {feedMounted && (
              <NetizenFeed
                selectedStation={fromStation || toStation}
                enabled={isDesktop || mobileTab === "FEED"}
              />
            )}
          </div>
        </div>
      </main>

      {/* Footer Info Resmi GAPEKA 2026 */}
      <footer
        className="max-w-5xl w-full mx-auto px-4 mt-8 pt-4 border-t text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
        style={{
          borderColor: "var(--border-soft)",
          color: "var(--text-secondary)",
        }}
      >
        <span>
          Sumber jadwal: GAPEKA 2026 (KP-DJKA 116 Tahun 2026, berlaku 1 Desember 2026).
        </span>
        <span>Kolom waktu stasiun tujuan menunjukkan jam tiba.</span>
      </footer>

      {/* Bottom Navigation Bar khusus Mobile */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-soft)",
        }}
      >
        <div className="grid grid-cols-2 h-16">
          <button
            type="button"
            onClick={() => handleMobileTabChange("SCHEDULES")}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold active:scale-[0.97] cursor-pointer"
            style={{
              color:
                mobileTab === "SCHEDULES"
                  ? "var(--accent-primary)"
                  : "var(--text-secondary)",
            }}
          >
            <Train className="w-5 h-5" />
            <span>Jadwal</span>
          </button>

          <button
            type="button"
            onClick={() => handleMobileTabChange("FEED")}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold active:scale-[0.97] cursor-pointer"
            style={{
              color:
                mobileTab === "FEED"
                  ? "var(--accent-primary)"
                  : "var(--text-secondary)",
            }}
          >
            <MessageSquare className="w-5 h-5" />
            <span>Pantauan</span>
          </button>
        </div>
      </nav>

      {/* Modal Detail Lengkap & Komentar Rute */}
      {selectedTrain && (
        <div
          onClick={() => setSelectedTrain(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Detail KA ${selectedTrain.trainNumber}`}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border max-h-[90dvh] sm:max-h-[85dvh] flex flex-col overflow-hidden"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-soft)",
            }}
          >
            <div className="pt-2.5 flex justify-center sm:hidden shrink-0">
              <span
                className="w-10 h-1 rounded-full"
                style={{ backgroundColor: "var(--border-soft)" }}
              />
            </div>

            <div
              className="p-4 sm:p-5 border-b flex items-start justify-between gap-3 shrink-0"
              style={{ borderColor: "var(--border-soft)" }}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1.5">
                  <span
                    className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor: "rgba(91, 143, 185, 0.15)",
                      color: "var(--accent-primary)",
                    }}
                  >
                    KA {selectedTrain.trainNumber}
                  </span>
                  <span
                    className="text-xs font-medium px-2.5 py-0.5 rounded-full inline-flex items-center gap-1"
                    style={{
                      backgroundColor: "var(--status-safe-bg)",
                      color: "var(--status-safe-text)",
                    }}
                  >
                    <Layers className="w-3 h-3" />
                    {selectedTrain.carCount} Gerbong ({selectedTrain.trainSeries})
                  </span>
                  {selectedTrain.ketCode && (
                    <span
                      className="text-xs font-semibold px-2.5 py-0.5 rounded-full border"
                      style={{
                        borderColor: getLoopColor(selectedTrain.ketCode),
                        color: getLoopColor(selectedTrain.ketCode),
                      }}
                    >
                      Loop {selectedTrain.ketCode}
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-base leading-snug">
                  {formatRelation(selectedTrain.relation)}
                </h3>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Lin{" "}
                  {selectedTrain.line === "BOGOR"
                    ? "Bogor"
                    : selectedTrain.line === "RANGKASBITUNG"
                      ? "Rangkasbitung"
                      : "Cikarang"}{" "}
                  • {selectedTrain.viaRoute} •{" "}
                  {getDirectionLabel(selectedTrain.direction)}
                </p>

                {selectedTrain.notes && (
                  <div
                    className="mt-2.5 px-3 py-1.5 rounded-xl text-xs inline-flex items-center gap-1.5"
                    style={{
                      backgroundColor: "var(--status-warn-bg)",
                      color: "var(--status-warn-text)",
                    }}
                  >
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>{selectedTrain.notes}</span>
                  </div>
                )}

                {selectedTrain.skippedPasarSenen && (
                  <p
                    className="text-[11px] mt-2"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    * Melewati langsung (tidak berhenti) di Stasiun Pasar Senen (PSE).
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedTrain(null)}
                aria-label="Tutup Detail"
                className="p-2.5 sm:p-1.5 rounded-xl active:scale-[0.95] cursor-pointer shrink-0"
                style={{
                  backgroundColor: "var(--bg-main)",
                  color: "var(--text-primary)",
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tab Modal: Timeline / Komentar */}
            <div
              className="px-4 sm:px-5 py-2.5 border-b grid grid-cols-2 gap-2 shrink-0"
              style={{ borderColor: "var(--border-soft)" }}
            >
              <button
                type="button"
                onClick={() => setModalTab("TIMELINE")}
                className="text-xs font-semibold py-2.5 min-h-[40px] sm:min-h-0 sm:py-2 rounded-xl border transition active:scale-[0.98] cursor-pointer"
                style={{
                  backgroundColor:
                    modalTab === "TIMELINE"
                      ? "var(--accent-primary)"
                      : "var(--bg-main)",
                  color:
                    modalTab === "TIMELINE"
                      ? "var(--accent-fg)"
                      : "var(--text-secondary)",
                  borderColor:
                    modalTab === "TIMELINE"
                      ? "var(--accent-primary)"
                      : "var(--border-soft)",
                }}
              >
                Timeline Stasiun
              </button>

              <button
                type="button"
                onClick={() => setModalTab("COMMENTS")}
                className="text-xs font-semibold py-2.5 min-h-[40px] sm:min-h-0 sm:py-2 rounded-xl border transition active:scale-[0.98] cursor-pointer inline-flex items-center justify-center gap-1.5"
                style={{
                  backgroundColor:
                    modalTab === "COMMENTS"
                      ? "var(--accent-primary)"
                      : "var(--bg-main)",
                  color:
                    modalTab === "COMMENTS"
                      ? "var(--accent-fg)"
                      : "var(--text-secondary)",
                  borderColor:
                    modalTab === "COMMENTS"
                      ? "var(--accent-primary)"
                      : "var(--border-soft)",
                }}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Komentar ({selectedTrain.commentCount})
              </button>
            </div>

            {/* Konten Tab */}
            <div
              className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto flex-1"
              style={{ overscrollBehaviorY: "contain" }}
            >
              {modalTab === "TIMELINE" ? (
                <div className="space-y-3">
                  {selectedTrain.stops.map((stop, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === selectedTrain.stops.length - 1;
                    const isHighlighted =
                      stop.stationCode === fromStation || stop.stationCode === toStation;

                    return (
                      <div key={stop.stationCode} className="flex items-center gap-3.5">
                        <div className="w-14 shrink-0">
                          <span className="block text-xs font-semibold tabular-nums">
                            {stop.departureTime}
                          </span>
                          {isLast && (
                            <span
                              className="block text-[10px]"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              Tiba
                            </span>
                          )}
                        </div>

                        <div className="relative flex flex-col items-center">
                          <span
                            className="w-3 h-3 rounded-full border-2 z-10"
                            style={{
                              backgroundColor:
                                isFirst || isLast || isHighlighted
                                  ? getCorridorColor(selectedTrain)
                                  : "var(--bg-surface)",
                              borderColor: getCorridorColor(selectedTrain),
                            }}
                          />
                          {!isLast && (
                            <span
                              className="w-0.5 h-6 -mb-5"
                              style={{ backgroundColor: "var(--base-map)" }}
                            />
                          )}
                        </div>

                        <div className="flex-1 flex items-center justify-between">
                          <span
                            className={`text-sm ${
                              isFirst || isLast || isHighlighted
                                ? "font-bold"
                                : "font-medium"
                            }`}
                          >
                            {stop.stationName}{" "}
                            <span
                              className="text-xs font-normal"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              ({stop.stationCode})
                            </span>
                          </span>
                          {isHighlighted && (
                            <MapPin
                              className="w-3.5 h-3.5"
                              style={{ color: "var(--accent-primary)" }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <RouteComments
                  key={selectedTrain.id}
                  trainId={selectedTrain.id}
                  trainNumber={selectedTrain.trainNumber}
                  onCommentCountChange={handleCommentCountChange}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}