"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, MapPin, Search, X } from "lucide-react";
import {
  KrlLine,
  STATION_MAP,
  StationCorridor,
  StationDef,
  getStationsByLine,
} from "@/lib/stations";

export interface StationSelectProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (code: string) => void;
  line?: "ALL" | KrlLine;
  stations?: readonly StationDef[];
  allowEmpty?: boolean;
  placeholder?: string;
  compact?: boolean;
  ariaLabel?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
}

const CORRIDOR_ORDER: readonly StationCorridor[] = [
  "TRANSIT",
  "CIKARANG",
  "BOGOR",
  "RANGKASBITUNG",
  "TANGERANG",
  "TANJUNG_PRIOK",
];

const CORRIDOR_META: Record<
  StationCorridor,
  { label: string; color: string }
> = {
  TRANSIT: { label: "Stasiun Transit", color: "var(--accent-primary)" },
  CIKARANG: { label: "Lin Cikarang", color: "var(--corridor-blue)" },
  BOGOR: { label: "Lin Bogor & Nambo", color: "var(--corridor-green)" },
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

export default function StationSelect({
  id,
  label,
  value,
  onChange,
  line = "ALL",
  stations: stationsProp,
  allowEmpty = false,
  placeholder = "Pilih stasiun",
  compact = false,
  ariaLabel,
  searchPlaceholder = "Cari nama atau kode stasiun...",
  disabled = false,
}: StationSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const stations = useMemo(
    () => (stationsProp ? [...stationsProp] : getStationsByLine(line)),
    [stationsProp, line]
  );

  const groupedStations = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? stations.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.code.toLowerCase().includes(q)
        )
      : stations;

    const groups = new Map<StationCorridor, StationDef[]>();
    for (const corridor of CORRIDOR_ORDER) {
      groups.set(corridor, []);
    }

    for (const station of filtered) {
      const bucket = groups.get(station.corridor);
      if (bucket) {
        bucket.push(station);
      }
    }

    return CORRIDOR_ORDER.map((corridor) => ({
      corridor,
      meta: CORRIDOR_META[corridor],
      items: groups.get(corridor) ?? [],
    })).filter((g) => g.items.length > 0);
  }, [stations, query]);

  // Tutup dropdown saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Fokus otomatis ke kolom cari saat dropdown dibuka
  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery("");
    }
  }, [open]);

  const selectedStation = stations.find((s) => s.code === value);
  const selectedName = value
    ? selectedStation?.name ?? STATION_MAP[value] ?? value
    : "";

  const handleSelect = (code: string) => {
    onChange(code);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        <button
          id={id}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen((prev) => !prev)}
          aria-label={ariaLabel || label || placeholder}
          aria-expanded={open}
          aria-haspopup="listbox"
          className={`flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] text-left text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
            compact ? "h-9 px-2.5" : "h-10 px-3"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
            {value ? (
              <span className="flex min-w-0 items-center gap-1.5 truncate">
                <span className="truncate">{selectedName}</span>
                <span className="shrink-0 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-secondary)]">
                  {value}
                </span>
              </span>
            ) : (
              <span className="truncate font-normal text-[var(--text-secondary)]">
                {placeholder}
              </span>
            )}
          </span>

          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {allowEmpty && value && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            className="absolute right-8 rounded-md p-1 text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Hapus pilihan stasiun"
            title="Reset pilihan"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 left-0 z-40 mt-1.5 min-w-[220px] overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] shadow-xl"
        >
          {/* Input pencarian stasiun */}
          <div className="border-b border-[var(--border-soft)] p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-main)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          {/* Daftar stasiun terkelompok per koridor */}
          <div className="max-h-64 overflow-y-auto p-1.5">
            {allowEmpty && !query.trim() && (
              <button
                type="button"
                onClick={() => handleSelect("")}
                className={`mb-1 flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                  value === ""
                    ? "bg-[var(--accent-primary)]/12 font-bold text-[var(--accent-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span>{placeholder}</span>
              </button>
            )}

            {groupedStations.length === 0 ? (
              <p className="py-5 text-center text-xs text-[var(--text-secondary)]">
                Stasiun tidak ditemukan.
              </p>
            ) : (
              groupedStations.map((group) => (
                <div key={group.corridor} className="mb-1.5 last:mb-0">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold tracking-wider text-[var(--text-secondary)] uppercase">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: group.meta.color }}
                    />
                    <span>{group.meta.label}</span>
                  </div>

                  <div className="space-y-0.5">
                    {group.items.map((station) => {
                      const isSelected = station.code === value;
                      return (
                        <button
                          key={station.code}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelect(station.code)}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                            isSelected
                              ? "bg-[var(--accent-primary)] font-semibold text-[var(--accent-fg)]"
                              : "text-[var(--text-primary)] hover:bg-[var(--bg-main)]"
                          }`}
                        >
                          <span className="truncate">{station.name}</span>
                          <span
                            className={`ml-2 shrink-0 font-mono text-[10px] font-bold ${
                              isSelected
                                ? "opacity-90"
                                : "text-[var(--text-secondary)]"
                            }`}
                          >
                            {station.code}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}