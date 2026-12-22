"use client";

import { useMemo } from "react";
import { ArrowRight, CheckCircle2, Repeat, Train } from "lucide-react";
import { KrlLine, STATION_MAP } from "@/lib/stations";

export interface TransitGuideProps {
  from: string;
  to: string;
  onSelectTransitDestination?: (transitCode: string) => void;
}

interface RouteLeg {
  line: KrlLine;
  from: string;
  to: string;
}

interface RoutePlan {
  legs: RouteLeg[];
  transfers: string[];
  extraNote?: string;
}

const LINE_META: Record<KrlLine, { label: string; color: string }> = {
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

const REGULAR_LINE_STATIONS: Record<KrlLine, readonly string[]> = {
  CIKARANG: [
    "CKR",
    "TLM",
    "CIT",
    "TB",
    "BKST",
    "BKS",
    "KRI",
    "CUK",
    "KLDB",
    "BUA",
    "KLD",
    "JNG",
    "MTR",
    "MRI",
    "SUD",
    "SUDB",
    "KAT",
    "THB",
    "DU",
    "AK",
    "KPB",
    "RJW",
    "KMO",
    "PSE",
    "GST",
    "KMT",
    "POK",
  ],
  BOGOR: [
    "JAKK",
    "JAY",
    "MGB",
    "SW",
    "JUA",
    "GDD",
    "CKI",
    "MRI",
    "TEB",
    "CW",
    "DRN",
    "PSMB",
    "PSM",
    "TNT",
    "LNA",
    "UP",
    "UI",
    "POC",
    "DPB",
    "DP",
    "CTA",
    "BJD",
    "CLT",
    "BOO",
    "PDRG",
    "CBN",
    "NMO",
  ],
  RANGKASBITUNG: [
    "THB",
    "PLM",
    "KBY",
    "PDJ",
    "JMU",
    "SDM",
    "RU",
    "SRP",
    "CSK",
    "CC",
    "JTK",
    "PRP",
    "CJT",
    "DAR",
    "TEJ",
    "TGS",
    "CKY",
    "MJ",
    "CTR",
    "RK",
  ],
  TANGERANG: [
    "DU",
    "GRG",
    "PSG",
    "TKO",
    "BOI",
    "RW",
    "KDS",
    "PI",
    "BPR",
    "THI",
    "TNG",
  ],
  TANJUNG_PRIOK: ["JAKK", "KPB", "AC", "JIS", "TPK"],
};

const ALL_LINES: readonly KrlLine[] = [
  "CIKARANG",
  "BOGOR",
  "RANGKASBITUNG",
  "TANGERANG",
  "TANJUNG_PRIOK",
];

const HUB_PRIORITY = ["MRI", "THB", "DU", "KPB", "JAKK", "JNG"];
const BOGOR_BRANCH = new Set(["BJD", "CLT", "BOO"]);
const NAMBO_BRANCH = new Set(["PDRG", "CBN", "NMO"]);

function getSharedHub(lineA: KrlLine, lineB: KrlLine): string | null {
  const setB = new Set(REGULAR_LINE_STATIONS[lineB]);
  const shared = REGULAR_LINE_STATIONS[lineA].filter((code) => setB.has(code));
  if (shared.length === 0) return null;

  shared.sort((a, b) => {
    const idxA = HUB_PRIORITY.indexOf(a);
    const idxB = HUB_PRIORITY.indexOf(b);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

  return shared[0];
}

function getLinesForStation(code: string): KrlLine[] {
  return ALL_LINES.filter((line) => REGULAR_LINE_STATIONS[line].includes(code));
}

function computeTransitPlan(from: string, to: string): RoutePlan | null {
  if (!from || !to || from === to) return null;

  const startLines = getLinesForStation(from);
  const endLines = getLinesForStation(to);
  if (startLines.length === 0 || endLines.length === 0) return null;

  const jisNote =
    to === "JIS"
      ? "Catatan JIS: KA arah Tanjung Priok melintas langsung di Stasiun JIS. Hanya KA L2 arah Jakarta Kota (dari Tanjung Priok) yang berhenti di JIS."
      : undefined;

  if (
    (BOGOR_BRANCH.has(from) && NAMBO_BRANCH.has(to)) ||
    (NAMBO_BRANCH.has(from) && BOGOR_BRANCH.has(to))
  ) {
    return {
      legs: [
        { line: "BOGOR", from, to: "CTA" },
        { line: "BOGOR", from: "CTA", to },
      ],
      transfers: ["CTA"],
    };
  }

  const directLine = startLines.find((line) => endLines.includes(line));
  if (directLine) {
    return {
      legs: [{ line: directLine, from, to }],
      transfers: [],
      extraNote: jisNote,
    };
  }

  for (const l1 of startLines) {
    for (const l2 of endLines) {
      const hub = getSharedHub(l1, l2);
      if (hub && hub !== from && hub !== to) {
        return {
          legs: [
            { line: l1, from, to: hub },
            { line: l2, from: hub, to },
          ],
          transfers: [hub],
          extraNote: jisNote,
        };
      }
    }
  }

  for (const l1 of startLines) {
    for (const lMid of ALL_LINES) {
      if (lMid === l1) continue;
      const hub1 = getSharedHub(l1, lMid);
      if (!hub1 || hub1 === from) continue;

      for (const l2 of endLines) {
        if (l2 === lMid || l2 === l1) continue;
        const hub2 = getSharedHub(lMid, l2);
        if (!hub2 || hub2 === hub1 || hub2 === to) continue;

        return {
          legs: [
            { line: l1, from, to: hub1 },
            { line: lMid, from: hub1, to: hub2 },
            { line: l2, from: hub2, to },
          ],
          transfers: [hub1, hub2],
          extraNote: jisNote,
        };
      }
    }
  }

  return null;
}

function stationLabel(code: string): string {
  return STATION_MAP[code] ?? code;
}

export default function TransitGuide({
  from,
  to,
  onSelectTransitDestination,
}: TransitGuideProps) {
  const plan = useMemo(() => computeTransitPlan(from, to), [from, to]);

  if (!plan) return null;

  const isDirect = plan.transfers.length === 0;
  const firstTransfer = plan.transfers[0];

  return (
    <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isDirect ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          ) : (
            <Repeat className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
          )}
          <h3 className="text-xs font-bold text-[var(--text-primary)] sm:text-sm">
            {isDirect
              ? "Rute Langsung (Tanpa Transit)"
              : `Panduan Transit (${plan.transfers.length}x Pindah Kereta)`}
          </h3>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            isDirect
              ? "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]"
              : "bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]"
          }`}
        >
          {isDirect
            ? LINE_META[plan.legs[0].line].label
            : `Transit di ${plan.transfers.map(stationLabel).join(" → ")}`}
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {plan.legs.map((leg, idx) => {
          const meta = LINE_META[leg.line];
          return (
            <div
              key={`${leg.line}-${leg.from}-${leg.to}-${idx}`}
              className="flex items-center gap-2"
            >
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-main)] px-3 py-2 text-xs">
                <span
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                  style={{ backgroundColor: meta.color }}
                >
                  <Train className="h-3 w-3" />
                  {meta.label}
                </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {stationLabel(leg.from)}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                <span className="font-semibold text-[var(--text-primary)]">
                  {stationLabel(leg.to)}
                </span>
              </div>

              {idx < plan.legs.length - 1 && (
                <span className="hidden text-xs font-bold text-[var(--text-secondary)] sm:inline">
                  →
                </span>
              )}
            </div>
          );
        })}
      </div>

      {!isDirect && firstTransfer && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-soft)] pt-2.5">
          <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
            Kereta langsung tidak tersedia lintas koridor. Cek tahap pertama
            dari{" "}
            <strong className="text-[var(--text-primary)]">
              {stationLabel(from)}
            </strong>{" "}
            ke{" "}
            <strong className="text-[var(--text-primary)]">
              {stationLabel(firstTransfer)}
            </strong>
            .
          </p>

          {onSelectTransitDestination && (
            <button
              type="button"
              onClick={() => onSelectTransitDestination(firstTransfer)}
              className="shrink-0 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-fg)] transition hover:opacity-90 cursor-pointer"
            >
              Cek Jadwal ke {stationLabel(firstTransfer)} →
            </button>
          )}
        </div>
      )}

      {plan.extraNote && (
        <p className="mt-2 rounded-lg bg-[var(--status-warn-bg)] px-3 py-1.5 text-[11px] font-medium text-[var(--status-warn-text)]">
          {plan.extraNote}
        </p>
      )}
    </section>
  );
}