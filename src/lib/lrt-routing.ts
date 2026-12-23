import {
  LRT_HOLIDAY_TRIPS,
  LRT_STATION_MAP,
  LRT_WEEKDAY_TRIPS,
  type LrtDayType,
  type LrtLineCode,
  type LrtStationCode,
  type LrtStop,
  type LrtTrip,
} from "./lrt-schedules";

export const LRT_TRANSIT_STATION_CODE: LrtStationCode = "CWG";

export interface LrtRouteSegment {
  trip: LrtTrip;
  fromStop: LrtStop;
  toStop: LrtStop;
  durationMinutes: number;
  stopCount: number;
}

export interface LrtDirectOption {
  type: "DIRECT";
  segment: LrtRouteSegment;
  totalDurationMinutes: number;
  isEstimated: boolean;
}

export interface LrtTransitOption {
  type: "TRANSIT";
  transitStationCode: LrtStationCode;
  leg1: LrtRouteSegment;
  leg2: LrtRouteSegment;
  backupLeg2?: LrtRouteSegment;
  waitMinutes: number;
  totalDurationMinutes: number;
  isEstimated: boolean;
  waitNote?: string;
}

export interface LrtTransitGuide {
  transitStationCode: LrtStationCode;
  transitStationName: string;
  headline: string;
  steps: string[];
  tips: string[];
}

export interface LrtRoutePlan {
  originCode: LrtStationCode;
  destinationCode: LrtStationCode;
  dayType: LrtDayType;
  requiresTransit: boolean;
  transitStationCode: LrtStationCode | null;
  boardingHint: string;
  transitGuide: LrtTransitGuide | null;
  directOptions: LrtDirectOption[];
  transitOptions: LrtTransitOption[];
}

export interface LrtRouteSearchOptions {
  dayType: LrtDayType;
  /** Filter keberangkatan minimal format "HH:MM" (misal jam saat ini "08:15") */
  afterTime?: string;
  /** Jeda minimal pindah peron di Cawang (default: 3 menit) */
  minTransferMinutes?: number;
  /** Batas jumlah hasil yang dikembalikan (default: 20) */
  limit?: number;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function getTripsByDayType(dayType: LrtDayType): readonly LrtTrip[] {
  return dayType === "WEEKDAY" ? LRT_WEEKDAY_TRIPS : LRT_HOLIDAY_TRIPS;
}

function getLineDisplayName(line: LrtLineCode): string {
  return line === "BEKASI" ? "Lin Bekasi" : "Lin Cibubur";
}

function getTerminalNameByLine(line: LrtLineCode): string {
  return line === "BEKASI" ? "Jati Mulya" : "Harjamukti";
}

/**
 * Mengecek apakah perjalanan dari origin -> destination wajib transit di Stasiun Cawang (CWG).
 */
export function checkNeedsLrtTransit(
  originCode: LrtStationCode,
  destinationCode: LrtStationCode
): boolean {
  if (originCode === destinationCode) return false;

  const originBranch = LRT_STATION_MAP[originCode].branch;
  const destBranch = LRT_STATION_MAP[destinationCode].branch;

  return (
    (originBranch === "BEKASI" && destBranch === "CIBUBUR") ||
    (originBranch === "CIBUBUR" && destBranch === "BEKASI")
  );
}

/**
 * Mencari semua segmen kereta langsung antara dua stasiun pada hari tertentu.
 */
function findDirectSegments(
  trips: readonly LrtTrip[],
  fromCode: LrtStationCode,
  toCode: LrtStationCode,
  minDepartureMinutes?: number
): LrtRouteSegment[] {
  const segments: LrtRouteSegment[] = [];

  for (const trip of trips) {
    const fromIdx = trip.stops.findIndex((s) => s.stationCode === fromCode);
    if (fromIdx === -1) continue;

    const toIdx = trip.stops.findIndex((s) => s.stationCode === toCode);
    if (toIdx === -1 || toIdx <= fromIdx) continue;

    const fromStop = trip.stops[fromIdx];
    const toStop = trip.stops[toIdx];
    const depMin = toMinutes(fromStop.departureTime);
    const arrMin = toMinutes(toStop.departureTime);

    if (minDepartureMinutes !== undefined && depMin < minDepartureMinutes) {
      continue;
    }

    segments.push({
      trip,
      fromStop,
      toStop,
      durationMinutes: Math.max(1, arrMin - depMin),
      stopCount: toIdx - fromIdx,
    });
  }

  return segments.sort(
    (a, b) =>
      toMinutes(a.fromStop.departureTime) - toMinutes(b.fromStop.departureTime)
  );
}

function buildBoardingHint(
  originCode: LrtStationCode,
  destinationCode: LrtStationCode,
  requiresTransit: boolean
): string {
  const origin = LRT_STATION_MAP[originCode];
  const dest = LRT_STATION_MAP[destinationCode];

  if (requiresTransit) {
    const leg1Line: LrtLineCode =
      origin.branch === "BEKASI" ? "BEKASI" : "CIBUBUR";
    const leg2Line: LrtLineCode =
      dest.branch === "BEKASI" ? "BEKASI" : "CIBUBUR";

    return `Stasiun ${dest.name} berada di ${getLineDisplayName(
      leg2Line
    )} (berbeda jalur dengan ${origin.name}). Anda harus transit di Stasiun Cawang (CWG) dari ${getLineDisplayName(
      leg1Line
    )} ke ${getLineDisplayName(leg2Line)}.`;
  }

  if (origin.branch === "SHARED" && dest.branch !== "SHARED") {
    const targetLine: LrtLineCode =
      dest.branch === "BEKASI" ? "BEKASI" : "CIBUBUR";
    return `Rute langsung tanpa transit. Pastikan Anda naik kereta ${getLineDisplayName(
      targetLine
    )} tujuan ${getTerminalNameByLine(targetLine)}.`;
  }

  if (origin.branch === "SHARED" && dest.branch === "SHARED") {
    return `Rute langsung di jalur bersama. Anda dapat naik kereta Lin Bekasi maupun Lin Cibubur yang searah menuju ${dest.name}.`;
  }

  return `Rute langsung tanpa transit menuju ${dest.name}.`;
}

function buildTransitGuide(
  originCode: LrtStationCode,
  destinationCode: LrtStationCode
): LrtTransitGuide {
  const origin = LRT_STATION_MAP[originCode];
  const dest = LRT_STATION_MAP[destinationCode];
  const transit = LRT_STATION_MAP[LRT_TRANSIT_STATION_CODE];

  const leg1Line: LrtLineCode =
    origin.branch === "BEKASI" ? "BEKASI" : "CIBUBUR";
  const leg2Line: LrtLineCode =
    dest.branch === "BEKASI" ? "BEKASI" : "CIBUBUR";

  return {
    transitStationCode: LRT_TRANSIT_STATION_CODE,
    transitStationName: transit.name,
    headline: `Wajib Transit di Stasiun ${transit.name} (${transit.code})`,
    steps: [
      `Naik kereta ${getLineDisplayName(
        leg1Line
      )} dari Stasiun ${origin.name} arah Dukuh Atas BNI.`,
      `Turun di Stasiun ${transit.name} (${transit.code}) dan ikuti petunjuk pindah peron ke arah ${getTerminalNameByLine(
        leg2Line
      )}.`,
      `Naik kereta ${getLineDisplayName(
        leg2Line
      )} tujuan ${getTerminalNameByLine(leg2Line)} dan turun di Stasiun ${
        dest.name
      }.`,
    ],
    tips: [
      "Tidak perlu tap out atau membeli tiket baru di Stasiun Cawang selama tetap berada di area peron/concourse.",
      "Siapkan jeda minimal 3 menit untuk berpindah peron melalui lantai concourse.",
      "Periksa layar PID/penunjuk arah di peron Cawang agar tidak salah naik cabang.",
    ],
  };
}

/**
 * Menghasilkan rencana perjalanan LRT Jabodebek (langsung atau rekomendasi transit di Cawang).
 */
export function getLrtRoutePlan(
  originCode: LrtStationCode,
  destinationCode: LrtStationCode,
  options: LrtRouteSearchOptions
): LrtRoutePlan {
  const { dayType, afterTime, minTransferMinutes = 3, limit = 20 } = options;

  if (originCode === destinationCode) {
    return {
      originCode,
      destinationCode,
      dayType,
      requiresTransit: false,
      transitStationCode: null,
      boardingHint: "Stasiun asal dan stasiun tujuan tidak boleh sama.",
      transitGuide: null,
      directOptions: [],
      transitOptions: [],
    };
  }

  const trips = getTripsByDayType(dayType);
  const minDepMin = afterTime ? toMinutes(afterTime) : undefined;
  const requiresTransit = checkNeedsLrtTransit(originCode, destinationCode);
  const boardingHint = buildBoardingHint(
    originCode,
    destinationCode,
    requiresTransit
  );

  // 1. RUTE LANGSUNG
  if (!requiresTransit) {
    const segments = findDirectSegments(
      trips,
      originCode,
      destinationCode,
      minDepMin
    ).slice(0, limit);

    const directOptions: LrtDirectOption[] = segments.map((segment) => ({
      type: "DIRECT",
      segment,
      totalDurationMinutes: segment.durationMinutes,
      isEstimated:
        segment.fromStop.isEstimated ||
        segment.toStop.isEstimated ||
        Boolean(segment.trip.isReconstructed),
    }));

    return {
      originCode,
      destinationCode,
      dayType,
      requiresTransit: false,
      transitStationCode: null,
      boardingHint,
      transitGuide: null,
      directOptions,
      transitOptions: [],
    };
  }

  // 2. RUTE TRANSIT VIA CAWANG (CWG)
  const leg1Candidates = findDirectSegments(
    trips,
    originCode,
    LRT_TRANSIT_STATION_CODE,
    minDepMin
  );
  const leg2Candidates = findDirectSegments(
    trips,
    LRT_TRANSIT_STATION_CODE,
    destinationCode
  );

  const transitOptions: LrtTransitOption[] = [];

  for (const leg1 of leg1Candidates) {
    const arriveCwgMin = toMinutes(leg1.toStop.departureTime);
    const earliestConnectMin = arriveCwgMin + minTransferMinutes;

    const matchingLeg2 = leg2Candidates.filter(
      (seg) => toMinutes(seg.fromStop.departureTime) >= earliestConnectMin
    );

    if (matchingLeg2.length === 0) continue;

    const bestLeg2 = matchingLeg2[0];
    const backupLeg2 = matchingLeg2[1];
    const waitMinutes =
      toMinutes(bestLeg2.fromStop.departureTime) - arriveCwgMin;
    const totalDurationMinutes =
      toMinutes(bestLeg2.toStop.departureTime) -
      toMinutes(leg1.fromStop.departureTime);

    let waitNote: string | undefined;
    if (waitMinutes <= 5) {
      waitNote =
        "Transit ketat (≤ 5 menit). Segera menuju peron seberang saat tiba di Cawang, atau gunakan kereta cadangan.";
    } else if (waitMinutes > 20) {
      waitNote =
        "Waktu tunggu di Cawang cukup lama (biasanya pada keberangkatan pertama pagi hari). Pertimbangkan keberangkatan berikutnya jika tidak terburu-buru.";
    }

    transitOptions.push({
      type: "TRANSIT",
      transitStationCode: LRT_TRANSIT_STATION_CODE,
      leg1,
      leg2: bestLeg2,
      backupLeg2,
      waitMinutes,
      totalDurationMinutes,
      isEstimated:
        leg1.fromStop.isEstimated ||
        leg1.toStop.isEstimated ||
        bestLeg2.fromStop.isEstimated ||
        bestLeg2.toStop.isEstimated ||
        Boolean(leg1.trip.isReconstructed || bestLeg2.trip.isReconstructed),
      waitNote,
    });

    if (transitOptions.length >= limit) break;
  }

  return {
    originCode,
    destinationCode,
    dayType,
    requiresTransit: true,
    transitStationCode: LRT_TRANSIT_STATION_CODE,
    boardingHint,
    transitGuide: buildTransitGuide(originCode, destinationCode),
    directOptions: [],
    transitOptions,
  };
}