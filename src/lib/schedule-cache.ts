import { prisma } from "@/lib/prisma";
import {
  buildRouteFallbackFromIndex,
  buildStationIndex,
  type RouteFallbackInfo,
  type StationIndex,
  type TrainRecord,
} from "@/lib/route-planner";

const SCHEDULE_TTL_MS = 5 * 60 * 1000; // 5 menit
const COMMENT_COUNT_TTL_MS = 15 * 1000; // 15 detik
const FALLBACK_TTL_MS = 5 * 60 * 1000; // 5 menit
const MAX_FALLBACK_ENTRIES = 250;

type CommentCountMap = Map<number, number>;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

interface ScheduleCacheStore {
  scheduleIndex: CacheEntry<StationIndex> | null;
  scheduleInflight: Promise<StationIndex> | null;
  commentCounts: CacheEntry<CommentCountMap> | null;
  commentCountsInflight: Promise<CommentCountMap> | null;
  fallbackCache: Map<string, CacheEntry<RouteFallbackInfo>>;
}

const globalForCache = globalThis as unknown as {
  __krlScheduleCache?: ScheduleCacheStore;
};

function getStore(): ScheduleCacheStore {
  if (!globalForCache.__krlScheduleCache) {
    globalForCache.__krlScheduleCache = {
      scheduleIndex: null,
      scheduleInflight: null,
      commentCounts: null,
      commentCountsInflight: null,
      fallbackCache: new Map(),
    };
  }
  return globalForCache.__krlScheduleCache;
}

async function fetchScheduleIndexFromDb(): Promise<StationIndex> {
  const trains: TrainRecord[] = await prisma.train.findMany({
    select: {
      id: true,
      trainNumber: true,
      relation: true,
      line: true,
      direction: true,
      viaRoute: true,
      trainSeries: true,
      carCount: true,
      ketCode: true,
      notes: true,
      stops: {
        orderBy: { stopOrder: "asc" },
        select: {
          stationCode: true,
          departureTime: true,
          sortMinutes: true,
          stopOrder: true,
          station: {
            select: {
              code: true,
              name: true,
              corridor: true,
            },
          },
        },
      },
    },
  });

  return buildStationIndex(trains);
}

async function fetchCommentCountsFromDb(): Promise<CommentCountMap> {
  const rows = await prisma.routeComment.groupBy({
    by: ["trainId"],
    _count: { _all: true },
  });

  const map: CommentCountMap = new Map();
  for (const row of rows) {
    map.set(row.trainId, row._count._all);
  }
  return map;
}

export async function getCachedScheduleIndex(): Promise<StationIndex> {
  const store = getStore();
  const now = Date.now();

  if (store.scheduleIndex && now < store.scheduleIndex.expiresAt) {
    return store.scheduleIndex.value;
  }

  if (!store.scheduleInflight) {
    store.scheduleInflight = fetchScheduleIndexFromDb()
      .then((index) => {
        store.scheduleIndex = {
          value: index,
          expiresAt: Date.now() + SCHEDULE_TTL_MS,
        };
        store.fallbackCache.clear();
        return index;
      })
      .finally(() => {
        store.scheduleInflight = null;
      });
  }

  if (store.scheduleIndex) {
    store.scheduleInflight.catch((err) => {
      console.error("Background schedule cache refresh gagal:", err);
    });
    return store.scheduleIndex.value;
  }

  return store.scheduleInflight;
}

export async function getCachedCommentCounts(): Promise<CommentCountMap> {
  const store = getStore();
  const now = Date.now();

  if (store.commentCounts && now < store.commentCounts.expiresAt) {
    return store.commentCounts.value;
  }

  if (!store.commentCountsInflight) {
    store.commentCountsInflight = fetchCommentCountsFromDb()
      .then((counts) => {
        store.commentCounts = {
          value: counts,
          expiresAt: Date.now() + COMMENT_COUNT_TTL_MS,
        };
        return counts;
      })
      .finally(() => {
        store.commentCountsInflight = null;
      });
  }

  if (store.commentCounts) {
    store.commentCountsInflight.catch((err) => {
      console.error("Background comment count refresh gagal:", err);
    });
    return store.commentCounts.value;
  }

  return store.commentCountsInflight;
}

export function incrementCachedCommentCount(trainId: number) {
  const store = getStore();
  if (!store.commentCounts) return;
  const current = store.commentCounts.value.get(trainId) ?? 0;
  store.commentCounts.value.set(trainId, current + 1);
}

export function getCachedRouteFallback(params: {
  index: StationIndex;
  fromCode: string;
  toCode: string;
  startMin: number | null;
  endMin: number | null;
  allDay: boolean;
  cacheKey: string;
}): RouteFallbackInfo {
  const { index, fromCode, toCode, startMin, endMin, allDay, cacheKey } = params;

  const canCache =
    index.stationNames.has(fromCode) && index.stationNames.has(toCode);

  if (!canCache) {
    return buildRouteFallbackFromIndex({
      index,
      fromCode,
      toCode,
      startMin,
      endMin,
      allDay,
    });
  }

  const store = getStore();
  const now = Date.now();
  const existing = store.fallbackCache.get(cacheKey);
  if (existing && now < existing.expiresAt) {
    return existing.value;
  }

  const computed = buildRouteFallbackFromIndex({
    index,
    fromCode,
    toCode,
    startMin,
    endMin,
    allDay,
  });

  if (store.fallbackCache.size >= MAX_FALLBACK_ENTRIES) {
    const oldestKey = store.fallbackCache.keys().next().value;
    if (oldestKey !== undefined) {
      store.fallbackCache.delete(oldestKey);
    }
  }

  store.fallbackCache.set(cacheKey, {
    value: computed,
    expiresAt: now + FALLBACK_TTL_MS,
  });

  return computed;
}

export function clearScheduleCaches() {
  const store = getStore();
  store.scheduleIndex = null;
  store.commentCounts = null;
  store.fallbackCache.clear();
}