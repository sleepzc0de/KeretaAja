export interface StopDto {
  stationCode: string;
  stationName: string;
  departureTime: string;
  corridor: string;
}

export interface ScheduleDto {
  id: number;
  trainNumber: string;
  relation: string;
  line: "CIKARANG" | "BOGOR" | "RANGKASBITUNG";
  direction: "KE_JAKARTA" | "KE_CIKARANG" | "KE_BOGOR" | "KE_RANGKASBITUNG";
  viaRoute: string;
  skippedPasarSenen: boolean;
  trainSeries: string;
  carCount: number;
  ketCode: string | null;
  notes: string | null;
  summaryTime: string;
  arrivalTime: string;
  sortMinutes: number;
  commentCount: number;
  stops: StopDto[];
}

export interface JourneyLeg {
  schedule: ScheduleDto;
  fromCode: string;
  fromName: string;
  fromTime: string;
  fromSortMinutes: number;
  toCode: string;
  toName: string;
  toTime: string;
  toSortMinutes: number;
  stopCount: number;
  durationMinutes: number;
  segmentStops: StopDto[];
}

export interface TransferStep {
  stationCode: string;
  stationName: string;
  isOfficialHub: boolean;
  arrivalTime: string;
  nextDepartureTime: string;
  waitMinutes: number;
  isTightTransfer: boolean;
}

export interface RecommendedRoute {
  id: string;
  transferCount: number;
  departureTime: string;
  arrivalTime: string;
  departureSortMinutes: number;
  totalDurationMinutes: number;
  totalWaitMinutes: number;
  transferSummary: string;
  legs: JourneyLeg[];
  transfers: TransferStep[];
}

export type FallbackReason =
  | "SAME_STATION"
  | "FILTER_MISMATCH"
  | "OUTSIDE_TIME_WINDOW"
  | "TRANSIT_REQUIRED"
  | "NO_DATA";

export interface RouteFallbackInfo {
  reason: FallbackReason;
  fromCode: string;
  fromName: string;
  toCode: string;
  toName: string;
  routeWindow: "FILTERED" | "ALL_DAY";
  directSuggestions: ScheduleDto[];
  recommendedRoutes: RecommendedRoute[];
}

export interface TrainRecord {
  id: number;
  trainNumber: string;
  relation: string;
  line: string;
  direction: string;
  viaRoute: string;
  trainSeries: string;
  carCount: number;
  ketCode: string | null;
  notes: string | null;
  stops: Array<{
    stationCode: string;
    departureTime: string;
    sortMinutes: number;
    stopOrder: number;
    station: {
      code: string;
      name: string;
      corridor: string;
    };
  }>;
  _count?: {
    comments: number;
  };
}

export interface IndexedTrain {
  record: TrainRecord;
  stopIndex: Map<string, number>;
}

export interface StationIndex {
  indexedTrains: IndexedTrain[];
  stationNames: Map<string, string>;
  trainsAtStation: Map<
    string,
    Array<{ indexed: IndexedTrain; stopIdx: number; sortMinutes: number }>
  >;
}

interface DepartureRef {
  indexed: IndexedTrain;
  boardIdx: number;
  targetIdx: number;
  sortMinutes: number;
}

interface WaitWindow {
  minWait: number;
  maxWait: number;
}

const WAIT_TIERS: WaitWindow[] = [
  { minWait: 4, maxWait: 60 },
  { minWait: 2, maxWait: 120 },
];

const TIGHT_TRANSFER_THRESHOLD = 6;
const MAX_ROUTES_FILTERED = 6;
const MAX_ROUTES_ALL_DAY = 5;

export function isWithinTimeWindow(
  sortMinutes: number,
  startMin: number | null,
  endMin: number | null
): boolean {
  if (startMin !== null && endMin !== null) {
    return startMin <= endMin
      ? sortMinutes >= startMin && sortMinutes <= endMin
      : sortMinutes >= startMin || sortMinutes <= endMin;
  }
  if (startMin !== null) return sortMinutes >= startMin;
  if (endMin !== null) return sortMinutes <= endMin;
  return true;
}

export function mapTrainToScheduleDto(
  train: TrainRecord,
  fromCode: string,
  toCode: string,
  commentCountOverride?: number
): ScheduleDto {
  const activeStop = fromCode
    ? train.stops.find((s) => s.stationCode === fromCode)
    : train.stops[0];
  const endStop = toCode
    ? train.stops.find((s) => s.stationCode === toCode)
    : train.stops[train.stops.length - 1];

  const skippedPasarSenen =
    train.line === "CIKARANG" &&
    train.viaRoute === "Via Pasar Senen" &&
    !train.stops.some((s) => s.stationCode === "PSE");

  const line: ScheduleDto["line"] =
    train.line === "BOGOR"
      ? "BOGOR"
      : train.line === "RANGKASBITUNG"
        ? "RANGKASBITUNG"
        : "CIKARANG";

  const direction: ScheduleDto["direction"] =
    train.direction === "KE_CIKARANG"
      ? "KE_CIKARANG"
      : train.direction === "KE_BOGOR"
        ? "KE_BOGOR"
        : train.direction === "KE_RANGKASBITUNG"
          ? "KE_RANGKASBITUNG"
          : "KE_JAKARTA";

  return {
    id: train.id,
    trainNumber: train.trainNumber,
    relation: train.relation,
    line,
    direction,
    viaRoute: train.viaRoute,
    skippedPasarSenen,
    trainSeries: train.trainSeries,
    carCount: train.carCount,
    ketCode: train.ketCode,
    notes: train.notes,
    summaryTime: activeStop?.departureTime || "-",
    arrivalTime: endStop?.departureTime || "-",
    sortMinutes: activeStop?.sortMinutes ?? 0,
    commentCount: commentCountOverride ?? train._count?.comments ?? 0,
    stops: train.stops.map((s) => ({
      stationCode: s.stationCode,
      stationName: s.station.name,
      departureTime: s.departureTime,
      corridor: s.station.corridor,
    })),
  };
}

export function applyCommentCountsToFallback(
  fallback: RouteFallbackInfo,
  commentCounts: Map<number, number>
): RouteFallbackInfo {
  return {
    ...fallback,
    directSuggestions: fallback.directSuggestions.map((item) => ({
      ...item,
      commentCount: commentCounts.get(item.id) ?? 0,
    })),
    recommendedRoutes: fallback.recommendedRoutes.map((route) => ({
      ...route,
      legs: route.legs.map((leg) => ({
        ...leg,
        schedule: {
          ...leg.schedule,
          commentCount: commentCounts.get(leg.schedule.id) ?? 0,
        },
      })),
    })),
  };
}

function lowerBound(arr: DepartureRef[], minSortMinutes: number): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid].sortMinutes < minSortMinutes) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

function buildLeg(
  indexed: IndexedTrain,
  boardIdx: number,
  alightIdx: number
): JourneyLeg {
  const boardStop = indexed.record.stops[boardIdx];
  const alightStop = indexed.record.stops[alightIdx];
  const schedule = mapTrainToScheduleDto(
    indexed.record,
    boardStop.stationCode,
    alightStop.stationCode,
    0
  );

  return {
    schedule,
    fromCode: boardStop.stationCode,
    fromName: boardStop.station.name,
    fromTime: boardStop.departureTime,
    fromSortMinutes: boardStop.sortMinutes,
    toCode: alightStop.stationCode,
    toName: alightStop.station.name,
    toTime: alightStop.departureTime,
    toSortMinutes: alightStop.sortMinutes,
    stopCount: alightIdx - boardIdx,
    durationMinutes: Math.max(0, alightStop.sortMinutes - boardStop.sortMinutes),
    segmentStops: schedule.stops.slice(boardIdx, alightIdx + 1),
  };
}

function buildTransferStep(
  fromLeg: JourneyLeg,
  toLeg: JourneyLeg
): TransferStep {
  const boardStop = toLeg.segmentStops[0];
  const waitMinutes = Math.max(
    0,
    toLeg.fromSortMinutes - fromLeg.toSortMinutes
  );

  return {
    stationCode: fromLeg.toCode,
    stationName: fromLeg.toName,
    isOfficialHub: boardStop?.corridor === "TRANSIT",
    arrivalTime: fromLeg.toTime,
    nextDepartureTime: toLeg.fromTime,
    waitMinutes,
    isTightTransfer: waitMinutes < TIGHT_TRANSFER_THRESHOLD,
  };
}

function passesForbiddenStation(
  indexed: IndexedTrain,
  startIdxExclusive: number,
  endIdxInclusive: number,
  forbidden: Set<string>
): boolean {
  for (let i = startIdxExclusive + 1; i <= endIdxInclusive; i++) {
    if (forbidden.has(indexed.record.stops[i].stationCode)) {
      return true;
    }
  }
  return false;
}

function countOfficialHubs(transfers: TransferStep[]): number {
  return transfers.reduce((acc, t) => acc + (t.isOfficialHub ? 1 : 0), 0);
}

function isBetterCandidate(a: RecommendedRoute, b: RecommendedRoute): boolean {
  if (a.totalDurationMinutes !== b.totalDurationMinutes) {
    return a.totalDurationMinutes < b.totalDurationMinutes;
  }
  const hubDiff = countOfficialHubs(a.transfers) - countOfficialHubs(b.transfers);
  if (hubDiff !== 0) {
    return hubDiff > 0;
  }
  return a.totalWaitMinutes < b.totalWaitMinutes;
}

export function buildStationIndex(trains: TrainRecord[]): StationIndex {
  const indexedTrains: IndexedTrain[] = [];
  const stationNames = new Map<string, string>();
  const trainsAtStation = new Map<
    string,
    Array<{ indexed: IndexedTrain; stopIdx: number; sortMinutes: number }>
  >();

  for (const record of trains) {
    const stopIndex = new Map<string, number>();
    record.stops.forEach((s, idx) => {
      stopIndex.set(s.stationCode, idx);
      if (!stationNames.has(s.stationCode)) {
        stationNames.set(s.stationCode, s.station.name);
      }
    });

    const indexed: IndexedTrain = { record, stopIndex };
    indexedTrains.push(indexed);

    record.stops.forEach((s, idx) => {
      let bucket = trainsAtStation.get(s.stationCode);
      if (!bucket) {
        bucket = [];
        trainsAtStation.set(s.stationCode, bucket);
      }
      bucket.push({ indexed, stopIdx: idx, sortMinutes: s.sortMinutes });
    });
  }

  for (const bucket of trainsAtStation.values()) {
    bucket.sort((a, b) => a.sortMinutes - b.sortMinutes);
  }

  return { indexedTrains, stationNames, trainsAtStation };
}

function buildDirectToTargetMap(
  indexedTrains: IndexedTrain[],
  toCode: string,
  fromCode: string
): Map<string, DepartureRef[]> {
  const directToTarget = new Map<string, DepartureRef[]>();

  for (const indexed of indexedTrains) {
    const toIdx = indexed.stopIndex.get(toCode);
    if (toIdx === undefined || toIdx <= 0) continue;

    for (let i = 0; i < toIdx; i++) {
      const code = indexed.record.stops[i].stationCode;
      if (code === fromCode || code === toCode) continue;

      let bucket = directToTarget.get(code);
      if (!bucket) {
        bucket = [];
        directToTarget.set(code, bucket);
      }
      bucket.push({
        indexed,
        boardIdx: i,
        targetIdx: toIdx,
        sortMinutes: indexed.record.stops[i].sortMinutes,
      });
    }
  }

  for (const bucket of directToTarget.values()) {
    bucket.sort((a, b) => a.sortMinutes - b.sortMinutes);
  }

  return directToTarget;
}

function findOneTransitRoutes(
  fromCode: string,
  toCode: string,
  startMin: number | null,
  endMin: number | null,
  applyTimeWindow: boolean,
  trainsAtStation: StationIndex["trainsAtStation"],
  directToTarget: Map<string, DepartureRef[]>,
  waitWindow: WaitWindow
): RecommendedRoute[] {
  const originEntries = trainsAtStation.get(fromCode) || [];
  const results: RecommendedRoute[] = [];
  const forbiddenLeg2 = new Set([fromCode]);

  for (const origin of originEntries) {
    if (
      applyTimeWindow &&
      !isWithinTimeWindow(origin.sortMinutes, startMin, endMin)
    ) {
      continue;
    }

    const leg1Stops = origin.indexed.record.stops;
    const directToIdx = origin.indexed.stopIndex.get(toCode);
    if (directToIdx !== undefined && directToIdx > origin.stopIdx) {
      continue;
    }

    let bestForLeg1: RecommendedRoute | null = null;

    for (let tIdx = origin.stopIdx + 1; tIdx < leg1Stops.length; tIdx++) {
      const tCode = leg1Stops[tIdx].stationCode;
      if (tCode === fromCode || tCode === toCode) continue;

      const leg2Candidates = directToTarget.get(tCode);
      if (!leg2Candidates || leg2Candidates.length === 0) continue;

      const leg1ArrMin = leg1Stops[tIdx].sortMinutes;
      const minDep = leg1ArrMin + waitWindow.minWait;
      const maxDep = leg1ArrMin + waitWindow.maxWait;

      for (
        let k = lowerBound(leg2Candidates, minDep);
        k < leg2Candidates.length;
        k++
      ) {
        const leg2Ref = leg2Candidates[k];
        if (leg2Ref.sortMinutes > maxDep) break;
        if (leg2Ref.indexed.record.id === origin.indexed.record.id) continue;
        if (
          passesForbiddenStation(
            leg2Ref.indexed,
            leg2Ref.boardIdx,
            leg2Ref.targetIdx,
            forbiddenLeg2
          )
        ) {
          continue;
        }

        const leg1 = buildLeg(origin.indexed, origin.stopIdx, tIdx);
        const leg2 = buildLeg(leg2Ref.indexed, leg2Ref.boardIdx, leg2Ref.targetIdx);
        const transfer = buildTransferStep(leg1, leg2);

        const candidate: RecommendedRoute = {
          id: `${leg1.schedule.id}-${tCode}-${leg2.schedule.id}`,
          transferCount: 1,
          departureTime: leg1.fromTime,
          arrivalTime: leg2.toTime,
          departureSortMinutes: leg1.fromSortMinutes,
          totalDurationMinutes: leg2.toSortMinutes - leg1.fromSortMinutes,
          totalWaitMinutes: transfer.waitMinutes,
          transferSummary: `Via ${transfer.stationName} (${transfer.stationCode})`,
          legs: [leg1, leg2],
          transfers: [transfer],
        };

        if (!bestForLeg1 || isBetterCandidate(candidate, bestForLeg1)) {
          bestForLeg1 = candidate;
        }
        break;
      }
    }

    if (bestForLeg1) {
      results.push(bestForLeg1);
    }
  }

  return results;
}

function findTwoTransitRoutes(
  fromCode: string,
  toCode: string,
  startMin: number | null,
  endMin: number | null,
  applyTimeWindow: boolean,
  trainsAtStation: StationIndex["trainsAtStation"],
  directToTarget: Map<string, DepartureRef[]>,
  waitWindow: WaitWindow
): RecommendedRoute[] {
  const originEntries = trainsAtStation.get(fromCode) || [];
  const results: RecommendedRoute[] = [];

  for (const origin of originEntries) {
    if (
      applyTimeWindow &&
      !isWithinTimeWindow(origin.sortMinutes, startMin, endMin)
    ) {
      continue;
    }

    const leg1Stops = origin.indexed.record.stops;
    let bestForLeg1: RecommendedRoute | null = null;

    for (let t1Idx = origin.stopIdx + 1; t1Idx < leg1Stops.length; t1Idx++) {
      const t1Code = leg1Stops[t1Idx].stationCode;
      if (t1Code === fromCode || t1Code === toCode) continue;

      const t1Entries = trainsAtStation.get(t1Code);
      if (!t1Entries || t1Entries.length === 0) continue;

      const leg1ArrMin = leg1Stops[t1Idx].sortMinutes;
      const minDep2 = leg1ArrMin + waitWindow.minWait;
      const maxDep2 = leg1ArrMin + waitWindow.maxWait;

      let lo = 0;
      let hi = t1Entries.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (t1Entries[mid].sortMinutes < minDep2) lo = mid + 1;
        else hi = mid;
      }

      let matchedLeg2Count = 0;
      const forbiddenLeg2 = new Set([fromCode, toCode]);

      for (let k = lo; k < t1Entries.length; k++) {
        const leg2Entry = t1Entries[k];
        if (leg2Entry.sortMinutes > maxDep2) break;
        if (leg2Entry.indexed.record.id === origin.indexed.record.id) continue;

        const leg2Stops = leg2Entry.indexed.record.stops;
        const forbiddenLeg3 = new Set([fromCode, t1Code]);
        let foundConnectionOnThisLeg2 = false;

        for (
          let t2Idx = leg2Entry.stopIdx + 1;
          t2Idx < leg2Stops.length;
          t2Idx++
        ) {
          const t2Code = leg2Stops[t2Idx].stationCode;
          if (forbiddenLeg2.has(t2Code)) break;
          if (t2Code === t1Code) continue;

          const leg3Candidates = directToTarget.get(t2Code);
          if (!leg3Candidates || leg3Candidates.length === 0) continue;

          const leg2ArrMin = leg2Stops[t2Idx].sortMinutes;
          const minDep3 = leg2ArrMin + waitWindow.minWait;
          const maxDep3 = leg2ArrMin + waitWindow.maxWait;

          for (
            let m = lowerBound(leg3Candidates, minDep3);
            m < leg3Candidates.length;
            m++
          ) {
            const leg3Ref = leg3Candidates[m];
            if (leg3Ref.sortMinutes > maxDep3) break;
            if (
              leg3Ref.indexed.record.id === origin.indexed.record.id ||
              leg3Ref.indexed.record.id === leg2Entry.indexed.record.id
            ) {
              continue;
            }
            if (
              passesForbiddenStation(
                leg3Ref.indexed,
                leg3Ref.boardIdx,
                leg3Ref.targetIdx,
                forbiddenLeg3
              )
            ) {
              continue;
            }

            const leg1 = buildLeg(origin.indexed, origin.stopIdx, t1Idx);
            const leg2 = buildLeg(leg2Entry.indexed, leg2Entry.stopIdx, t2Idx);
            const leg3 = buildLeg(
              leg3Ref.indexed,
              leg3Ref.boardIdx,
              leg3Ref.targetIdx
            );
            const transfer1 = buildTransferStep(leg1, leg2);
            const transfer2 = buildTransferStep(leg2, leg3);

            const candidate: RecommendedRoute = {
              id: `${leg1.schedule.id}-${t1Code}-${leg2.schedule.id}-${t2Code}-${leg3.schedule.id}`,
              transferCount: 2,
              departureTime: leg1.fromTime,
              arrivalTime: leg3.toTime,
              departureSortMinutes: leg1.fromSortMinutes,
              totalDurationMinutes: leg3.toSortMinutes - leg1.fromSortMinutes,
              totalWaitMinutes: transfer1.waitMinutes + transfer2.waitMinutes,
              transferSummary: `Via ${transfer1.stationName} (${transfer1.stationCode}) → ${transfer2.stationName} (${transfer2.stationCode})`,
              legs: [leg1, leg2, leg3],
              transfers: [transfer1, transfer2],
            };

            foundConnectionOnThisLeg2 = true;
            if (!bestForLeg1 || isBetterCandidate(candidate, bestForLeg1)) {
              bestForLeg1 = candidate;
            }
            break;
          }
        }

        if (foundConnectionOnThisLeg2) {
          matchedLeg2Count++;
          if (matchedLeg2Count >= 6) break;
        }
      }
    }

    if (bestForLeg1) {
      results.push(bestForLeg1);
    }
  }

  return results;
}

function selectRoutesForDisplay(
  routes: RecommendedRoute[],
  routeWindow: "FILTERED" | "ALL_DAY",
  startMin: number | null
): RecommendedRoute[] {
  const uniqueMap = new Map<string, RecommendedRoute>();
  for (const r of routes) {
    if (!uniqueMap.has(r.id)) {
      uniqueMap.set(r.id, r);
    }
  }
  const unique = Array.from(uniqueMap.values());

  if (routeWindow === "FILTERED") {
    return unique
      .sort((a, b) => {
        if (a.departureSortMinutes !== b.departureSortMinutes) {
          return a.departureSortMinutes - b.departureSortMinutes;
        }
        return a.totalDurationMinutes - b.totalDurationMinutes;
      })
      .slice(0, MAX_ROUTES_FILTERED);
  }

  let chosen: RecommendedRoute[] = [];
  if (startMin !== null) {
    const upcoming = unique
      .filter((r) => r.departureSortMinutes >= startMin)
      .sort((a, b) => a.departureSortMinutes - b.departureSortMinutes);
    chosen = upcoming.slice(0, MAX_ROUTES_ALL_DAY);

    if (chosen.length < MAX_ROUTES_ALL_DAY) {
      const usedIds = new Set(chosen.map((r) => r.id));
      const rest = unique
        .filter((r) => !usedIds.has(r.id))
        .sort((a, b) => {
          if (a.totalDurationMinutes !== b.totalDurationMinutes) {
            return a.totalDurationMinutes - b.totalDurationMinutes;
          }
          return a.departureSortMinutes - b.departureSortMinutes;
        });
      chosen.push(...rest.slice(0, MAX_ROUTES_ALL_DAY - chosen.length));
    }
  } else {
    chosen = unique
      .sort((a, b) => {
        if (a.totalDurationMinutes !== b.totalDurationMinutes) {
          return a.totalDurationMinutes - b.totalDurationMinutes;
        }
        return a.departureSortMinutes - b.departureSortMinutes;
      })
      .slice(0, MAX_ROUTES_ALL_DAY);
  }

  return chosen.sort((a, b) => a.departureSortMinutes - b.departureSortMinutes);
}

function selectNearestDirectSuggestions(
  allDirect: ScheduleDto[],
  startMin: number | null
): ScheduleDto[] {
  const sorted = [...allDirect].sort((a, b) => a.sortMinutes - b.sortMinutes);
  if (startMin === null) return sorted.slice(0, 5);

  const upcoming = sorted.filter((s) => s.sortMinutes >= startMin);
  if (upcoming.length > 0) return upcoming.slice(0, 5);

  return sorted.slice(-5);
}

export function buildRouteFallbackFromIndex(params: {
  index: StationIndex;
  fromCode: string;
  toCode: string;
  startMin: number | null;
  endMin: number | null;
  allDay: boolean;
}): RouteFallbackInfo {
  const { index, fromCode, toCode, startMin, endMin, allDay } = params;
  const { indexedTrains, stationNames, trainsAtStation } = index;

  const fromName = stationNames.get(fromCode) || fromCode;
  const toName = stationNames.get(toCode) || toCode;

  if (fromCode === toCode) {
    return {
      reason: "SAME_STATION",
      fromCode,
      fromName,
      toCode,
      toName,
      routeWindow: allDay ? "ALL_DAY" : "FILTERED",
      directSuggestions: [],
      recommendedRoutes: [],
    };
  }

  const allDirectMatches: ScheduleDto[] = [];
  const originEntries = trainsAtStation.get(fromCode) || [];
  for (const origin of originEntries) {
    const toIdx = origin.indexed.stopIndex.get(toCode);
    if (toIdx !== undefined && toIdx > origin.stopIdx) {
      allDirectMatches.push(
        mapTrainToScheduleDto(origin.indexed.record, fromCode, toCode, 0)
      );
    }
  }

  const hasTimeFilter = !allDay && (startMin !== null || endMin !== null);

  if (allDirectMatches.length > 0) {
    const directInWindow = allDirectMatches
      .filter((item) =>
        hasTimeFilter
          ? isWithinTimeWindow(item.sortMinutes, startMin, endMin)
          : true
      )
      .sort((a, b) => a.sortMinutes - b.sortMinutes);

    if (directInWindow.length > 0) {
      return {
        reason: "FILTER_MISMATCH",
        fromCode,
        fromName,
        toCode,
        toName,
        routeWindow: hasTimeFilter ? "FILTERED" : "ALL_DAY",
        directSuggestions: directInWindow.slice(0, 5),
        recommendedRoutes: [],
      };
    }

    const directToTarget = buildDirectToTargetMap(indexedTrains, toCode, fromCode);
    let filteredTransit: RecommendedRoute[] = [];
    for (const tier of WAIT_TIERS) {
      filteredTransit = findOneTransitRoutes(
        fromCode,
        toCode,
        startMin,
        endMin,
        true,
        trainsAtStation,
        directToTarget,
        tier
      );
      if (filteredTransit.length > 0) break;
    }

    return {
      reason: "OUTSIDE_TIME_WINDOW",
      fromCode,
      fromName,
      toCode,
      toName,
      routeWindow: "FILTERED",
      directSuggestions: selectNearestDirectSuggestions(
        allDirectMatches,
        startMin
      ),
      recommendedRoutes: selectRoutesForDisplay(
        filteredTransit,
        "FILTERED",
        startMin
      ),
    };
  }

  const directToTarget = buildDirectToTargetMap(indexedTrains, toCode, fromCode);

  const searchModes: Array<{ applyWindow: boolean; label: "FILTERED" | "ALL_DAY" }> =
    hasTimeFilter
      ? [
          { applyWindow: true, label: "FILTERED" },
          { applyWindow: false, label: "ALL_DAY" },
        ]
      : [{ applyWindow: false, label: "ALL_DAY" }];

  for (const mode of searchModes) {
    for (const tier of WAIT_TIERS) {
      const found = findOneTransitRoutes(
        fromCode,
        toCode,
        startMin,
        endMin,
        mode.applyWindow,
        trainsAtStation,
        directToTarget,
        tier
      );
      if (found.length > 0) {
        return {
          reason: "TRANSIT_REQUIRED",
          fromCode,
          fromName,
          toCode,
          toName,
          routeWindow: mode.label,
          directSuggestions: [],
          recommendedRoutes: selectRoutesForDisplay(found, mode.label, startMin),
        };
      }
    }
  }

  for (const mode of searchModes) {
    for (const tier of WAIT_TIERS) {
      const found = findTwoTransitRoutes(
        fromCode,
        toCode,
        startMin,
        endMin,
        mode.applyWindow,
        trainsAtStation,
        directToTarget,
        tier
      );
      if (found.length > 0) {
        return {
          reason: "TRANSIT_REQUIRED",
          fromCode,
          fromName,
          toCode,
          toName,
          routeWindow: mode.label,
          directSuggestions: [],
          recommendedRoutes: selectRoutesForDisplay(found, mode.label, startMin),
        };
      }
    }
  }

  return {
    reason: "NO_DATA",
    fromCode,
    fromName,
    toCode,
    toName,
    routeWindow: hasTimeFilter ? "FILTERED" : "ALL_DAY",
    directSuggestions: [],
    recommendedRoutes: [],
  };
}

export function buildRouteFallback(params: {
  allTrains: TrainRecord[];
  fromCode: string;
  toCode: string;
  startMin: number | null;
  endMin: number | null;
  allDay: boolean;
}): RouteFallbackInfo {
  const index = buildStationIndex(params.allTrains);
  return buildRouteFallbackFromIndex({
    index,
    fromCode: params.fromCode,
    toCode: params.toCode,
    startMin: params.startMin,
    endMin: params.endMin,
    allDay: params.allDay,
  });
}