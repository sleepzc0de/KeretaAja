"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import type { StationDef } from "@/lib/stations";

interface StationSelectProps {
  stations: readonly StationDef[];
  value: string;
  onChange: (code: string) => void;
  allowEmpty?: boolean;
  clearable?: boolean;
  emptyLabel?: string;
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  grouped?: boolean;
  compact?: boolean;
  id?: string;
  ariaLabel?: string;
}

interface SelectOption {
  code: string;
  name: string;
  isEmpty?: boolean;
  group?: string;
}

interface OptionGroup {
  title: string;
  items: SelectOption[];
}

function getStationGroup(station: StationDef): string {
  if (station.corridor === "TRANSIT") return "Stasiun Transit";
  if (station.lines.includes("CIKARANG")) return "Lin Cikarang";
  if (station.lines.includes("RANGKASBITUNG")) return "Lin Rangkasbitung";
  return "Lin Bogor & Nambo";
}

function getMatchScore(station: StationDef, q: string): number {
  const code = station.code.toLowerCase();
  const name = station.name.toLowerCase();
  if (code === q) return 0;
  if (code.startsWith(q)) return 1;
  if (name.startsWith(q)) return 2;
  if (code.includes(q)) return 3;
  return 4;
}

export default function StationSelect({
  stations,
  value,
  onChange,
  allowEmpty = false,
  clearable = false,
  emptyLabel = "Semua Stasiun",
  label,
  placeholder = "Pilih stasiun...",
  searchPlaceholder = "Cari nama atau kode (mis. MRI, Bogor, RK)...",
  grouped = true,
  compact = false,
  id,
  ariaLabel,
}: StationSelectProps) {
  const autoId = useId();
  const inputId = id || autoId;
  const listboxId = `${inputId}-listbox`;

  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const selectedStation = useMemo(
    () => stations.find((s) => s.code === value) || null,
    [stations, value]
  );

  const { groups, flatOptions } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const resultGroups: OptionGroup[] = [];
    const resultFlat: SelectOption[] = [];

    const includeEmpty =
      allowEmpty && (!q || (q.length >= 2 && emptyLabel.toLowerCase().includes(q)));

    if (includeEmpty) {
      const emptyOpt: SelectOption = {
        code: "",
        name: emptyLabel,
        isEmpty: true,
      };
      resultFlat.push(emptyOpt);
      resultGroups.push({ title: "", items: [emptyOpt] });
    }

    if (q) {
      const matched = stations
        .filter((s) => {
          const code = s.code.toLowerCase();
          const name = s.name.toLowerCase();
          return (
            code.includes(q) ||
            name.includes(q) ||
            `${name} (${code})`.includes(q) ||
            `${code} - ${name}`.includes(q)
          );
        })
        .sort((a, b) => {
          const scoreDiff = getMatchScore(a, q) - getMatchScore(b, q);
          if (scoreDiff !== 0) return scoreDiff;
          return a.sortOrder - b.sortOrder;
        })
        .map<SelectOption>((s) => ({
          code: s.code,
          name: s.name,
          group: getStationGroup(s),
        }));

      resultFlat.push(...matched);
      if (matched.length > 0) {
        resultGroups.push({ title: "Hasil Pencarian", items: matched });
      }
    } else if (grouped) {
      const buckets: Record<string, SelectOption[]> = {
        "Stasiun Transit": [],
        "Lin Cikarang": [],
        "Lin Bogor & Nambo": [],
        "Lin Rangkasbitung": [],
      };

      for (const s of stations) {
        const groupTitle = getStationGroup(s);
        buckets[groupTitle].push({
          code: s.code,
          name: s.name,
          group: groupTitle,
        });
      }

      const groupOrder = [
        "Stasiun Transit",
        "Lin Cikarang",
        "Lin Bogor & Nambo",
        "Lin Rangkasbitung",
      ];

      for (const title of groupOrder) {
        if (buckets[title].length > 0) {
          resultGroups.push({ title, items: buckets[title] });
          resultFlat.push(...buckets[title]);
        }
      }
    } else {
      const all = stations.map<SelectOption>((s) => ({
        code: s.code,
        name: s.name,
      }));
      resultFlat.push(...all);
      if (all.length > 0) {
        resultGroups.push({ title: "", items: all });
      }
    }

    return { groups: resultGroups, flatOptions: resultFlat };
  }, [stations, query, allowEmpty, emptyLabel, grouped]);

  useEffect(() => {
    if (!open || !isMobile) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };

    document.addEventListener("keydown", handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open, isMobile]);

  useEffect(() => {
    if (!open || isMobile) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [open, isMobile]);

  useEffect(() => {
    if (!open) return;
    const selectedIdx = flatOptions.findIndex((o) => o.code === value);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);

    if (!isMobile) {
      const frame = requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isMobile]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open || isMobile) return;
    const el = optionRefs.current[activeIndex];
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open, isMobile]);

  const handleClose = () => {
    setOpen(false);
    setQuery("");
  };

  const handleSelect = (code: string) => {
    onChange(code);
    setOpen(false);
    setQuery("");
    if (!isMobile) {
      triggerRef.current?.focus();
    }
  };

  const handleToggle = () => {
    if (open) {
      handleClose();
    } else {
      setOpen(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      handleClose();
      triggerRef.current?.focus();
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flatOptions.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % flatOptions.length);
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flatOptions.length === 0) return;
      setActiveIndex(
        (prev) => (prev - 1 + flatOptions.length) % flatOptions.length
      );
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const target = flatOptions[activeIndex];
      if (target) {
        handleSelect(target.code);
      }
    }
  };

  const displayLabel = selectedStation
    ? `${selectedStation.name} (${selectedStation.code})`
    : allowEmpty && value === ""
      ? emptyLabel
      : placeholder;

  const isPlaceholder = !selectedStation && !(allowEmpty && value === "");
  const canClear = (allowEmpty || clearable) && value !== "";

  const renderSearchAndList = () => {
    let runningIndex = 0;

    return (
      <>
        <div
          className={isMobile ? "px-4 pb-3 border-b shrink-0" : "p-2 border-b"}
          style={{ borderColor: "var(--border-soft)" }}
        >
          <div
            className="flex items-center gap-2 rounded-xl border px-3 py-2.5 sm:px-2.5 sm:py-2"
            style={{
              backgroundColor: "var(--bg-main)",
              borderColor: "var(--border-soft)",
            }}
          >
            <Search
              className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0"
              style={{ color: "var(--text-secondary)" }}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className="flex-1 min-w-0 bg-transparent text-base sm:text-sm outline-none"
              style={{ color: "var(--text-primary)" }}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Hapus kata kunci pencarian"
                className="p-1.5 sm:p-0.5 rounded-md cursor-pointer shrink-0"
                style={{ color: "var(--text-secondary)" }}
              >
                <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div
          id={listboxId}
          role="listbox"
          className={
            isMobile
              ? "flex-1 overflow-y-auto px-3 py-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
              : "max-h-64 overflow-y-auto p-1.5"
          }
          style={isMobile ? { overscrollBehaviorY: "contain" } : undefined}
        >
          {flatOptions.length === 0 ? (
            <p
              className="text-center py-8 px-3 text-sm sm:text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Stasiun &ldquo;{query.trim()}&rdquo; tidak ditemukan.
            </p>
          ) : (
            groups.map((grp, groupIdx) => (
              <div
                key={grp.title || `group-${groupIdx}`}
                className={groupIdx > 0 ? "mt-2 sm:mt-1.5" : ""}
              >
                {grp.title && (
                  <div
                    className="px-2.5 pt-2 pb-1 text-[11px] sm:text-[10px] font-semibold uppercase tracking-wide"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {grp.title}
                  </div>
                )}

                {grp.items.map((opt) => {
                  const currentIdx = runningIndex++;
                  const isSelected = opt.code === value;
                  const isActive = !isMobile && currentIdx === activeIndex;

                  return (
                    <button
                      key={opt.isEmpty ? "__EMPTY__" : opt.code}
                      ref={(el) => {
                        optionRefs.current[currentIdx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => {
                        if (!isMobile) setActiveIndex(currentIdx);
                      }}
                      onClick={() => handleSelect(opt.code)}
                      className="w-full text-left px-3 py-3 min-h-[48px] sm:min-h-0 sm:px-2.5 sm:py-2 rounded-xl text-[15px] sm:text-sm flex items-center justify-between gap-2 transition active:scale-[0.99] cursor-pointer"
                      style={{
                        backgroundColor: isActive
                          ? "rgba(91, 143, 185, 0.14)"
                          : isSelected
                            ? "rgba(91, 143, 185, 0.10)"
                            : "transparent",
                        color: isSelected
                          ? "var(--accent-primary)"
                          : "var(--text-primary)",
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block truncate ${
                            isSelected ? "font-semibold" : "font-medium"
                          }`}
                        >
                          {opt.isEmpty ? (
                            opt.name
                          ) : (
                            <>
                              {opt.name}{" "}
                              <span
                                className="text-xs font-normal"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                ({opt.code})
                              </span>
                            </>
                          )}
                        </span>
                        {query.trim() && opt.group && (
                          <span
                            className="block text-[11px] sm:text-[10px]"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {opt.group}
                          </span>
                        )}
                      </div>

                      {isSelected && (
                        <Check
                          className="w-4 h-4 shrink-0"
                          style={{ color: "var(--accent-primary)" }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium mb-1"
          style={{ color: "var(--text-secondary)" }}
        >
          {label}
        </label>
      )}

      <div
        className="w-full rounded-xl border flex items-center transition"
        style={{
          backgroundColor: "var(--bg-main)",
          borderColor: open ? "var(--accent-primary)" : "var(--border-soft)",
        }}
      >
        <button
          ref={triggerRef}
          id={inputId}
          type="button"
          aria-label={ariaLabel || label || placeholder}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          className={`flex-1 min-w-0 flex items-center justify-between gap-2 text-left text-[15px] sm:text-sm outline-none active:scale-[0.99] cursor-pointer ${
            compact
              ? "pl-3 pr-2 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2"
              : "pl-3 pr-2 py-2.5 min-h-[46px] sm:min-h-0"
          }`}
          style={{
            color: isPlaceholder ? "var(--text-secondary)" : "var(--text-primary)",
          }}
        >
          <span className="truncate">{displayLabel}</span>
          {!canClear && (
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform ${
                open ? "rotate-180" : ""
              }`}
              style={{ color: "var(--text-secondary)" }}
            />
          )}
        </button>

        {canClear && (
          <div className="flex items-center shrink-0 pr-1.5 gap-0.5">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setQuery("");
              }}
              aria-label={`Hapus pilihan ${label || "stasiun"}`}
              title="Hapus pilihan"
              className="p-2 sm:p-1 rounded-lg hover:opacity-80 cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
            >
              <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={handleToggle}
              className="p-1.5 sm:p-1 rounded-lg cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
        )}
      </div>

      {/* Desktop: Popover Dropdown */}
      {open && !isMobile && (
        <div
          className="absolute left-0 min-w-full sm:min-w-[260px] right-0 mt-1.5 z-40 rounded-2xl border shadow-xl overflow-hidden"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-soft)",
          }}
        >
          {renderSearchAndList()}
        </div>
      )}

      {/* Mobile: Bottom Sheet via Portal */}
      {open &&
        isMobile &&
        mounted &&
        createPortal(
          <div
            onClick={handleClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={ariaLabel || label || placeholder}
              onClick={(e) => e.stopPropagation()}
              className="w-full h-[82dvh] max-h-[82dvh] rounded-t-3xl border-t flex flex-col overflow-hidden"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-soft)",
              }}
            >
              <div className="pt-2.5 pb-1 flex justify-center shrink-0">
                <span
                  className="w-10 h-1 rounded-full"
                  style={{ backgroundColor: "var(--border-soft)" }}
                />
              </div>

              <div className="px-4 pb-2.5 flex items-center justify-between gap-2 shrink-0">
                <h3 className="text-base font-bold">
                  {label || ariaLabel || "Pilih Stasiun"}
                </h3>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Tutup pilihan stasiun"
                  className="p-2 rounded-xl cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-main)",
                    color: "var(--text-primary)",
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {renderSearchAndList()}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}